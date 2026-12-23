import { getProfile } from '@/lib/queries/profile'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import TitleSetter from '@/components/layout/TitleSetter'
import VoyageurDetail from './VoyageurDetail'
import { parisToday } from '@/lib/stripe/deposit-window'
import { flaggedVoyageurs } from '@/lib/securite/lookup'
import { isPositive } from '@/lib/securite/identifiers'
import { getCachedTemplatesCatalog } from '@/lib/queries/cache'
import { MOMENTS, stayKey, type MomentSetting } from '@/lib/messages/sequence'
import type { MessageCusto } from '@/lib/messages/compose'
import { TEXTE_COLS, type TexteHote } from '@/lib/messages/textes'
import type { FillLogement } from '@/lib/messages/auto-fill'
import { momentOf, type ARegler } from '@/lib/voyageurs/carnet'
import type { Suivi } from '@/lib/voyageurs/fiche'

export default async function VoyageurPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await getProfile()
  if (!profile) return null

  const supabase = await createClient()

  // Phase A : toutes les queries indépendantes en parallèle
  const [voyageurRes, sejoursRes, authUser, profileDataRes, logementsRes, companionsRes, declarationsRes, suiviRes, accesRes, reglagesRes, custoRes, catalogue, textesRes] = await Promise.all([
    supabase
      .from('voyageurs')
      .select('id, prenom, nom, email, telephone, nationalite, source, tags, notes, note_privee, id_type, id_url, id_verifie, bloque, bloque_motif, created_at, checkin_token, checkin_sent_at, checkin_completed_at, checkin_signature, checkin_expected_count')
      .eq('id', id)
      .eq('user_id', profile.userId)
      .single(),
    supabase
      .from('sejours')
      .select('id, voyageur_id, logement, date_arrivee, date_depart, montant, contrat_statut, contrat_date_signature, contrat_lien, contrat_plateforme, commission_montant, annule_at')
      .eq('voyageur_id', id)
      .eq('user_id', profile.userId)
      .order('date_arrivee', { ascending: false }),
    getAuthIdentity(),
    // CGV (migration 181) : repli sans elles si elle n'est pas encore appliquée
    (async () => {
      const full = await supabase.from('profiles').select('iban, bic, adresse, stripe_account_id, stripe_onboarding_complete, cgv').eq('id', profile.userId).single()
      if (!full.error) return full
      return supabase.from('profiles').select('iban, bic, adresse, stripe_account_id, stripe_onboarding_complete').eq('id', profile.userId).single()
    })(),
    // Réglages du contrat (migration 118) : repli sans eux si elle n'est pas appliquée
    (async () => {
      const base = 'id, nom, adresse, telephone, description, description_pt, description_en, capacite_max, heure_arrivee, heure_depart, reglement_interieur, conditions_annulation, conditions_annulation_pt, conditions_annulation_en, reglement_interieur_pt, reglement_interieur_en, animaux_acceptes, fumeur_accepte, methodes_paiement, pays, numero_al, proprietaire_nom, proprietaire_email, proprietaire_telephone, frais_menage, caution, type_logement, surface_m2, nb_chambres, nb_lits, nb_sdb, equipements, classement_etoiles, numero_enregistrement'
      const full = await supabase.from('logements').select(`${base}, contrat_options, clauses_particulieres, clauses_particulieres_pt, clauses_particulieres_en`).eq('user_id', profile.userId).order('created_at', { ascending: false })
      if (!full.error) return full
      return supabase.from('logements').select(base).eq('user_id', profile.userId).order('created_at', { ascending: false })
    })(),
    // Groupe déclaré via le check-in en ligne (accompagnants)
    supabase
      .from('checkin_companions')
      .select('id, prenom, nom, date_naissance, nationalite, id_numero, signed_at')
      .eq('voyageur_id', id)
      .eq('user_id', profile.userId)
      .order('created_at'),
    // Statut des déclarations légales (SIBA, fiche police…) par séjour,
    // pour ne pas ré-afficher l'alerte "à déclarer" une fois faite.
    supabase
      .from('guest_declarations')
      .select('sejour_id, statut')
      .eq('voyageur_id', id)
      .eq('user_id', profile.userId),
    // À part : tant que la migration 233 manque, la fiche s'affiche quand même
    supabase.from('voyageurs').select('suivi, a_regler').eq('id', id).eq('user_id', profile.userId).maybeSingle(),
    // Messages d'arrivée et de départ, remplis comme dans « Mes messages »
    supabase.from('logements').select('nom, adresse, code_acces, wifi_nom, wifi_mdp, heure_arrivee, heure_depart, infos_pratiques').eq('user_id', profile.userId),
    supabase.from('message_moments').select('moment, enabled, template_id').eq('user_id', profile.userId),
    supabase.from('user_template_customizations').select('template_id, content, content_en, content_pt').eq('user_id', profile.userId),
    getCachedTemplatesCatalog(),
    supabase.from('message_textes').select(TEXTE_COLS).eq('user_id', profile.userId).limit(100),
  ])

  const voyageur = voyageurRes.data
  if (!voyageur) notFound()

  const sejours = sejoursRes.data
  const user = authUser
  const profileData = profileDataRes.data
  const logements = logementsRes.data
  const declarationStatutBySejour: Record<string, string> = {}
  for (const d of declarationsRes.data ?? []) {
    if (d.sejour_id) declarationStatutBySejour[d.sejour_id] = d.statut
  }

  // Phase B : reported query dépend de voyageur.email / voyageur.telephone
  // Signalements négatifs validés de la communauté (téléphone sous toutes ses formes)
  const jour = parisToday()
  const suivi = ((suiviRes.data as { suivi?: Suivi } | null)?.suivi ?? {}) as Suivi
  const sansContact = (suiviRes.data as { a_regler?: ARegler } | null)?.a_regler?.contact ?? null
  const courant = momentOf((sejours ?? []).filter(x => !x.annule_at), jour).sejour
  const esc = (x: string) => x.trim().replace(/[%_\\,]/g, m => `\\${m}`)
  const [flagged, doublesRes, envoisRes] = await Promise.all([
    flaggedVoyageurs([voyageur], t => !isPositive(t)),
    // Une autre fiche au même nom : peut-être la même personne
    supabase.from('voyageurs').select('id, prenom, nom, created_at, sejours(date_arrivee, annule_at)')
      .eq('user_id', profile.userId).neq('id', id).ilike('prenom', esc(voyageur.prenom ?? '')).ilike('nom', esc(voyageur.nom ?? '')).limit(3),
    courant
      ? supabase.from('message_sends').select('moment').eq('user_id', profile.userId).eq('reservation_key', stayKey(courant.logement?.trim() || 'Logement', courant.date_arrivee))
      : Promise.resolve({ data: [] as { moment: string }[] }),
  ])
  const isFlagged = flagged.has(voyageur.id)
  const reglages = (reglagesRes.data ?? []) as MomentSetting[]
  const utiles = new Set([...MOMENTS.flatMap(m => m.titles)]), choisis = new Set(reglages.map(r => r.template_id))
  const modeles = catalogue.filter(t => utiles.has(t.title) || choisis.has(t.id)).map(t => ({ id: t.id, title: t.title, content: t.content, corps_en: t.corps_en ?? null }))
  const idsModeles = new Set(modeles.map(m => m.id))
  const messages = {
    templates: modeles, settings: reglages, hostFullName: profile.full_name ?? null,
    textes: (textesRes.data ?? []) as unknown as TexteHote[],
    customizations: ((custoRes.data ?? []) as MessageCusto[]).filter(c => idsModeles.has(c.template_id)),
  }
  const double = ((doublesRes.data ?? []) as Array<{ id: string; prenom: string; nom: string; sejours: Array<{ date_arrivee: string; annule_at: string | null }> | null }>)
    .filter(d => !suivi.distincts?.includes(d.id))
    .map(d => ({ id: d.id, nom: `${d.prenom} ${d.nom}`, dernier: (d.sejours ?? []).filter(x => !x.annule_at).map(x => x.date_arrivee).sort().pop() ?? null }))[0] ?? null

  // Profil bailleur (depuis les métadonnées utilisateur Supabase Auth)
  const meta = user?.user_metadata ?? {}
  const fullNameParts = ((meta.full_name ?? '') as string).trim().split(' ')

  const bailleur = {
    prenom:      ((meta.prenom ?? meta.first_name ?? fullNameParts[0] ?? '') as string),
    nom:         ((meta.nom ?? meta.last_name ?? (fullNameParts.length > 1 ? fullNameParts.slice(1).join(' ') : '')) as string),
    email:       user?.email ?? '',
    iban:        profileData?.iban ?? null,
    bic:         profileData?.bic ?? null,
    adresse:     profileData?.adresse ?? null,
    stripeReady: !!(profileData?.stripe_account_id && profileData?.stripe_onboarding_complete),
    cgv:         ((profileData as { cgv?: string | null } | null)?.cgv ?? null),
  }

  return (
    <>
      <TitleSetter title={`${voyageur.prenom ?? ''} ${voyageur.nom ?? ''}`.trim() || 'Voyageur'} />
      <VoyageurDetail
        voyageur={voyageur}
        sejours={sejours ?? []}
        isFlagged={isFlagged}
        bailleur={bailleur}
        logements={(logements ?? []) as any[]}
        plan={profile.plan ?? 'decouverte'}
        checkinCompanions={companionsRes.data ?? []}
        declarationStatutBySejour={declarationStatutBySejour}
        today={jour}
        suivi={suivi}
        contactPasse={sansContact}
        messages={messages}
        acces={(accesRes.data ?? []) as FillLogement[]}
        envoyes={(envoisRes.data ?? []).map(e => e.moment as string)}
        double={double}
      />
    </>
  )
}
