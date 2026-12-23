import { getProfile } from '@/lib/queries/profile'
import { hasStandardAccess } from '@/lib/plans/access'
import { createClient } from '@/lib/supabase/server'
import ContratsView from './ContratsView'
import { allRows } from '@/lib/supabase/all-rows'
import { getActiveProperty } from '@/lib/queries/active-property'
import { inScope, scopeOf } from '@/lib/logements/scope'
import LogementChip from '@/components/logements/LogementChip'
import { parisToday } from '@/lib/stripe/deposit-window'
import type { ContractRow, ContractCandidate, ContratsTab } from './types'
import { getEncaissementsSummary } from '@/lib/stripe/connect-queries'
import { deriveImpayes } from '@/lib/stripe/impayes'
import EncaissementsView from '@/app/dashboard/encaissements/EncaissementsView'
import GuideLinks from '@/components/guide/GuideLinks'

// Page « Contrats & paiements » (sept. 2026) : auparavant un onglet caché
// dans Mes voyageurs. Les contrats + caution sont la valeur n°1 de l'app
// pour les réservations directes : ils ont leur entrée dans le menu, avec en
// tête ce qui attend une action (signature, paiement, caution à libérer).
// Onglets (05/10/2026, demande de Jason : « avoir une visibilité sur le tout »)
// : Contrats, Paiements (ex-« Paiements en ligne » de Mes finances) et
// Cautions (libérer ou retenir sans passer par chaque fiche voyageur).
export default async function ContratsPage({ searchParams }: { searchParams: Promise<{ onglet?: string }> }) {
  const [profile, supabase, sp] = await Promise.all([getProfile(), createClient(), searchParams])
  if (!profile) return null
  const tab: ContratsTab = sp.onglet === 'paiements' || sp.onglet === 'cautions' ? sp.onglet : 'contrats'

  // Toutes les lectures en même temps (10/11/2026) : avant, 4 à 5 allers-retours
  // l'un après l'autre (12,8 s en médiane sur 14 jours). La fiche voyageur de
  // chaque contrat vient avec le contrat (séjour lié, clé étrangère).
  const today = parisToday()
  const [{ rows: data }, { data: voyageurOptions }, { data: logementOptions }, { data: payProfile }, { data: upcoming }, active] = await Promise.all([
    allRows(async (from, to) => await supabase
      .from('contracts')
      .select('id, statut, signature_date, created_at, locataire_prenom, locataire_nom, locataire_email, logement_nom, logement_adresse, date_arrivee, date_depart, montant_loyer, montant_caution, stripe_payment_enabled, stripe_payment_status, stripe_deposit_status, sejour_id, token, modalites_paiement, acompte_percent, logement_id, sejour:sejours(voyageur_id)')
      .eq('user_id', profile.userId)
      .order('created_at', { ascending: false }).order('id').range(from, to)),
    // Pour « Nouvelle réservation directe » (séjour pas encore saisi) :
    // voyageurs existants + logements, même modale que la fiche logement.
    supabase.from('voyageurs').select('id, prenom, nom, email, telephone').eq('user_id', profile.userId).order('updated_at', { ascending: false }).limit(300),
    supabase.from('logements').select('id, nom').eq('user_id', profile.userId).order('nom'),
    // Encaissement : Stripe connecté (paiement par lien + caution) ou IBAN (virement)
    supabase.from('profiles').select('stripe_account_id, stripe_onboarding_complete, iban').eq('id', profile.userId).maybeSingle(),
    // « Nouveau contrat » : séjours à venir (ou en cours) sans contrat actif.
    // Un contrat est toujours rattaché à un séjour : on propose directement la
    // liste plutôt que d'expliquer où aller (le lien ouvre l'assistant de
    // contrat sur la fiche voyageur via ?contract=<séjour>).
    supabase
      .from('sejours')
      .select('id, voyageur_id, logement, date_arrivee, date_depart, voyageurs(prenom, nom)')
      .eq('user_id', profile.userId)
      .is('annule_at', null)
      .gte('date_depart', today)
      .order('date_arrivee')
      .limit(300),
    getActiveProperty(),
  ])
  // Logement choisi dans le menu (null = tous)
  const scope = scopeOf(active)

  type Joined = Omit<ContractRow, 'voyageur_id'> & { sejour?: { voyageur_id: string | null } | Array<{ voyageur_id: string | null }> | null }
  const joined = (data ?? []) as unknown as Joined[]
  const voyageurBySejour = new Map<string, string>()
  const tousContrats = joined.map(({ sejour, ...c }) => {
    const sj = Array.isArray(sejour) ? sejour[0] : sejour
    if (c.sejour_id && sj?.voyageur_id) voyageurBySejour.set(c.sejour_id, sj.voyageur_id)
    return c as Omit<ContractRow, 'voyageur_id'>
  })

  const rows = tousContrats.filter(c => inScope(scope, { logement_id: (c as { logement_id?: string | null }).logement_id, nom: c.logement_nom }))
  const withContract = new Set(tousContrats.filter(c => c.statut !== 'annule' && c.sejour_id).map(c => c.sejour_id as string))
  const candidates: ContractCandidate[] = (upcoming ?? [])
    .filter(sj => sj.voyageur_id && !withContract.has(sj.id) && inScope(scope, { nom: sj.logement }))
    .slice(0, 60)
    .map(sj => {
      const v = Array.isArray(sj.voyageurs) ? sj.voyageurs[0] : sj.voyageurs
      return {
        sejourId: sj.id,
        voyageurId: sj.voyageur_id as string,
        guest: v ? `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() || 'Voyageur' : 'Voyageur',
        logement: sj.logement,
        dateArrivee: sj.date_arrivee,
        dateDepart: sj.date_depart,
      }
    })

  const contracts: ContractRow[] = rows.map(c => ({
    ...c,
    voyageur_id: c.sejour_id ? voyageurBySejour.get(c.sejour_id) ?? null : null,
  }))

  // Onglet Paiements : solde et virements lus chez Stripe, seulement quand
  // l'onglet est ouvert (appel externe)
  let paiements: React.ReactNode = null
  if (tab === 'paiements') {
    const summary = await getEncaissementsSummary(payProfile?.stripe_account_id ?? null)
    const actifs = rows.filter(c => c.statut !== 'annule').map(c => ({
      ...c, acompte_percent: (c as { acompte_percent?: number | null }).acompte_percent ?? 100,
    }))
    paiements = <EncaissementsView summary={summary} impayes={deriveImpayes(actifs as Parameters<typeof deriveImpayes>[0])} planLabel={profile.plan} embedded />
  }

  return <><ContratsView scopeNom={scope?.nom ?? null} scopeChip={<LogementChip />} tab={tab} paiements={paiements} contracts={contracts} candidates={candidates} voyageurs={voyageurOptions ?? []} logements={(logementOptions ?? []).filter(l => l.nom) as Array<{ id: string; nom: string }>} appUrl={process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'} today={today} isFree={!hasStandardAccess(profile.plan, profile.role)} stripeReady={!!(payProfile?.stripe_account_id && payProfile?.stripe_onboarding_complete)} hasIban={!!payProfile?.iban} /><GuideLinks page="contrats" /></>
}
