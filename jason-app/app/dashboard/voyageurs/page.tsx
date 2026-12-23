import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import VoyageursView, { type DeclTodo } from './VoyageursView'
import { allRows } from '@/lib/supabase/all-rows'
import { getActiveProperty } from '@/lib/queries/active-property'
import { scopeOf, voyageursInScope } from '@/lib/logements/scope'
import LogementChip from '@/components/logements/LogementChip'
import type { ARegler, Voyageur } from '@/lib/voyageurs/carnet'
import { parisToday } from '@/lib/stripe/deposit-window'
import OnboardingTour, { VOYAGEURS_STEPS } from '../OnboardingTour'
import { flaggedVoyageurs } from '@/lib/securite/lookup'
import { isPositive } from '@/lib/securite/identifiers'
import GuideLinks from '@/components/guide/GuideLinks'

// Cette page et ses server actions (addVoyageur, checkVoyageurSignale…)
// n'avaient aucun maxDuration explicite, donc soumis à la limite Vercel par
// défaut (10s sur Hobby) — un simple insert d'une ligne est normalement
// instantané, mais un cold start (fonction ou pool de connexions Supabase
// réveillés après inactivité) peut suffire à la dépasser, provoquant un
// vrai 504 côté client alors que l'écriture elle-même n'a rien de lent.
export const maxDuration = 60

export default async function VoyageursPage() {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  if (!profile) return null

  // Logement choisi dans le menu (null = tous)
  const scope = scopeOf(await getActiveProperty())
  const declQuery = supabase
    .from('guest_declarations')
    .select('id, voyageur_nom, logement_nom, date_arrivee', { count: 'exact' })
    .eq('user_id', profile.userId)
    .eq('statut', 'a_faire')

  // Les contrats ont leur page dédiée (/dashboard/contrats).
  const [voyageursRes, declRes, reglerRes] = await Promise.all([
    allRows(async (from, to) => await supabase
      .from('voyageurs')
      .select('id, prenom, nom, email, telephone, notes, tags, source, bloque, checkin_expected_count, checkin_sent_at, checkin_completed_at, checkin_companions(id), nationalite, updated_at, sejours(id, logement, date_arrivee, date_depart, montant)')
      .eq('user_id', profile.userId)
      // Filtre la relation IMBRIQUÉE : les séjours annulés sortent des
      // compteurs de la liste (nb séjours, CA cumulé, filtre « À venir »)
      .is('sejours.annule_at', null)
      .order('updated_at', { ascending: false }).order('id').range(from, to)),
    // Déclarations obligatoires en attente (« À régler » : leur nombre et les premiers noms)
    (scope ? declQuery.ilike('logement_nom', scope.nom.replace(/[%_\\,]/g, '\\$&')) : declQuery)
      .order('deadline_at')
      .limit(20),
    // À part : tant que la migration 233 manque, la page s'affiche quand même
    allRows(async (from, to) => await supabase.from('voyageurs').select('id, a_regler').eq('user_id', profile.userId).neq('a_regler', '{}').order('id').range(from, to)),
  ])
  const { rows: voyageurs, error } = voyageursRes

  // Table manquante → affiche quand même la vue (état vide avec message clair)
  if (error && error.code !== '42P01') console.error('[voyageurs]', error.message)

  const list = voyageursInScope(scope, ((voyageurs ?? []) as unknown as Array<Voyageur & { checkin_sent_at: string | null; checkin_completed_at: string | null; checkin_companions: { id: string }[] | null }>)
    .map(({ checkin_sent_at, checkin_completed_at, checkin_companions, ...v }): Voyageur => ({ ...v, sejours: v.sejours ?? [], lien: { envoye: !!checkin_sent_at, rempli: checkin_completed_at, accompagnants: checkin_companions?.length ?? 0 } })))

  // Badge « Signalé » : signalements négatifs validés de TOUTE la communauté,
  // téléphone comparé sous toutes ses formes (06…, +33…). Avant sept. 2026 :
  // numéro comparé tel quel et témoignages positifs comptés comme signalements.
  const flagged = await flaggedVoyageurs(list, t => !isPositive(t))
  const regler = new Map(((reglerRes.rows ?? []) as Array<{ id: string; a_regler: ARegler }>).map(r => [r.id, r.a_regler]))
  list.forEach(v => { v.aRegler = regler.get(v.id) ?? {}; v.motifs = flagged.get(v.id) ?? [] })
  const declarations = { count: declRes.count ?? 0, items: (declRes.data ?? []) as DeclTodo[] }

  return (
    <>
      <OnboardingTour
        userId={profile.userId}
        steps={VOYAGEURS_STEPS}
        storageScope="voyageurs"
        initiallyDone={profile.onboarding_completed_steps.includes('tour:voyageurs')}
      />
      <VoyageursView voyageurs={list} scopeNom={scope?.nom ?? null} scopeChip={<LogementChip onGreen />} tableReady={!error} declarations={declarations} today={parisToday()} />
      <GuideLinks page="voyageurs" />
    </>
  )
}
