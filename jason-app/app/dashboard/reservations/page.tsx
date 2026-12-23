import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import ReservationsView from './ReservationsView'
import OnboardingTour, { RESERVATIONS_STEPS } from '../OnboardingTour'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { icalOccupationsForMenage } from '@/lib/menage/ical-occupations'
import { allRows } from '@/lib/supabase/all-rows'
import { getActiveProperty } from '@/lib/queries/active-property'
import { eventIsFor, feedsInScope, inScope, scopeOf } from '@/lib/logements/scope'
import LogementChip from '@/components/logements/LogementChip'
import type { Reservation, LogementLite } from './types'
import { parisToday } from '@/lib/stripe/deposit-window'
import { computeMenageSlots, mergeAutoAndManual, type LogementSettings, type Occupation, type MenageSlot } from '@/lib/menage/compute'

export const metadata = { title: 'Mes réservations' }
export const revalidate = 30

/**
 * Page "Mes réservations" (Étape 7bis du refactor dashboard).
 * Detachee du /calendrier — page dediee au pilotage des reservations
 * avec stats, filtres, tri, vues cartes/tableau et drawer de detail.
 *
 * Fusionne contracts + sejours en un modele unique de Reservation. Les
 * contracts prevalent : si un sejour est deja rattache a un contrat via
 * sejour_id, on garde uniquement le contract (evite les doublons).
 */
export default async function ReservationsPage() {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  const supabase = await createClient()
  const userId = profile.userId

  // Fields aligned with real DB schema. Notes :
  // - contracts n'a PAS : source, nb_voyageurs, logement_id
  // - sejours n'a PAS : logement_id, nb_voyageurs — logement est en texte libre
  // - voyageurs.source contient la plateforme (Airbnb/Booking/Direct/...)
  //   → source de verite fiable pour badger la source de la resa.
  // Fenêtre (24/11/2026, audit des lenteurs) : séjours et contrats des 24
  // derniers mois et à venir (avant : tout l'historique, coupé à 1 000 lignes) ;
  // ménages saisis à la main des 30 derniers jours et à venir.
  const since2y = new Date(Date.now() - 730 * 86_400_000).toISOString().slice(0, 10)
  const since30d = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10)
  const [
    { rows: contracts },
    { rows: sejoursRaw },
    { data: logementsRaw },
    { data: events },
    { data: voyageurOptions },
    { data: icalFeeds },
    { rows: icalEvents },
    active,
  ] = await Promise.all([
    // Page par page (allRows) : une conciergerie dépasse 1 000 lignes
    allRows(async (from, to) => await supabase
      .from('contracts')
      .select('id, logement_id, logement_nom, date_arrivee, date_depart, statut, checklist_status, sejour_id, montant_loyer, locataire_prenom, locataire_nom, locataire_email, locataire_telephone, stripe_payment_status, stripe_payment_enabled')
      .eq('user_id', userId)
      .neq('statut', 'annule')
      .not('date_arrivee', 'is', null)
      .gte('date_depart', since2y)
      .order('id').range(from, to)),
    allRows(async (from, to) => await supabase
      .from('sejours')
      .select('id, voyageur_id, logement, date_arrivee, date_depart, montant, contrat_statut, contrat_plateforme, voyageurs(prenom, nom, email, telephone, source)')
      .eq('user_id', userId)
      .is('annule_at', null)
      .not('date_arrivee', 'is', null)
      .gte('date_depart', since2y)
      .order('id').range(from, to)),
    // Logements avec settings menage (heure defaut, duree, notes) — necessaires
    // pour computeMenageSlots + le modal Planning menage.
    supabase
      .from('logements')
      .select('id, nom, adresse, menage_duree_min, menage_heure_defaut, menage_notes, contact_menage_nom, contact_menage_tel, frais_menage, ical_airbnb, ical_booking, ical_vrbo, ical_autre')
      .eq('user_id', userId)
      .order('nom'),
    // Events "menage" manuels (via +Evenement dans le calendrier).
    supabase
      .from('calendar_events')
      .select('id, title, date, end_date, start_time, end_time, description, category, logement_id')
      .eq('user_id', userId)
      .eq('category', 'menage')
      .gte('date', since30d),
    // Voyageurs existants pour « Nouvelle réservation » et « Ajouter le
    // voyageur » d'une réservation synchronisée (même modale que Contrats).
    supabase
      .from('voyageurs')
      .select('id, prenom, nom, email, telephone')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(300),
    // Réservations Airbnb / Booking / Vrbo importées par la synchro du
    // calendrier (sept. 2026 : absentes de cette page jusqu'ici, alors que
    // l'accueil et le calendrier les affichaient). 12 derniers mois + à venir.
    supabase.from('ical_feeds').select('id, url, name').eq('user_id', userId),
    allRows(async (from, to) => await supabase
      .from('ical_events')
      .select('id, feed_id, title, description, start_date, end_date')
      .eq('user_id', userId)
      .gte('end_date', new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10))
      .order('id').range(from, to)),
    getActiveProperty(),
  ])

  // Logement choisi dans le menu (null = tous)
  const scope = scopeOf(active)
  const noms = active.allProperties.map(p => p.nom)
  const contractsIn = (contracts ?? []).filter(c => inScope(scope, { logement_id: c.logement_id, nom: c.logement_nom }))
  const sejoursIn = ((sejoursRaw ?? []) as any[]).filter(s => inScope(scope, { nom: s.logement }))
  const eventsIn = (events ?? []).filter(e => !scope || eventIsFor(e, scope, noms))
  const feedsIn = feedsInScope(scope, logementsRaw ?? [], icalFeeds ?? [])
  const feedIds = new Set(feedsIn.map(f => f.id))
  const icalIn = (icalEvents ?? []).filter(e => !scope || feedIds.has(e.feed_id))

  // Contracts qui pointent sur un sejour → on skip le sejour pour ne pas dupliquer
  const sejourIdsWithContract = new Set(
    (contracts ?? [])
      .map(c => (c as any).sejour_id as string | null)
      .filter((v): v is string => !!v),
  )

  const reservations: Reservation[] = []

  // Contracts d'abord (plus riche : contrat signe, paiement, etc.)
  // NB : la source d'un contrat manuel = 'direct' (pas de champ dedie).
  // Fiche voyageur d'un contrat : via son séjour lié
  const voyageurBySejour = new Map((sejoursRaw ?? []).map((s: any) => [s.id as string, (s.voyageur_id ?? null) as string | null]))
  contractsIn.forEach(c => {
    const nom = [c.locataire_prenom, c.locataire_nom].filter(Boolean).join(' ').trim() || 'Voyageur'
    reservations.push({
      id: `contract-${c.id}`,
      source: 'contract',
      sourceId: c.id,
      voyageur_id: (c as any).sejour_id ? voyageurBySejour.get((c as any).sejour_id) ?? null : null,
      voyageur_name: nom,
      voyageur_email: c.locataire_email ?? null,
      voyageur_phone: c.locataire_telephone ?? null,
      logement_id: null,
      logement_name: c.logement_nom ?? 'Logement',
      date_arrivee: c.date_arrivee,
      date_depart: c.date_depart,
      montant: c.montant_loyer ?? null,
      nb_voyageurs: null,
      platform: 'direct',
      contract_status: c.statut ?? null,
      payment_status: c.stripe_payment_enabled ? (c.stripe_payment_status ?? null) : null,
      checklist_status: (c.checklist_status as Record<string, boolean>) ?? null,
    })
  })

  // Puis les sejours (uniquement ceux sans contract lie)
  sejoursIn
    .filter((s: any) => !sejourIdsWithContract.has(s.id))
    .forEach((s: any) => {
      const v = s.voyageurs as { prenom?: string; nom?: string; email?: string; telephone?: string; source?: string } | null
      const nom = v ? `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() || 'Voyageur' : 'Voyageur'
      // Detection source : priorite au champ voyageurs.source (source de
      // verite renseignee par les syncs iCal Airbnb/Booking), fallback
      // sur sejours.contrat_plateforme.
      const rawSource = v?.source ?? s.contrat_plateforme ?? null
      reservations.push({
        id: `sejour-${s.id}`,
        source: 'sejour',
        sourceId: s.id,
        voyageur_id: s.voyageur_id ?? null,
        voyageur_name: nom,
        voyageur_email: v?.email ?? null,
        voyageur_phone: v?.telephone ?? null,
        logement_id: null,
        logement_name: s.logement ?? 'Logement',
        date_arrivee: s.date_arrivee,
        date_depart: s.date_depart,
        montant: s.montant ?? null,
        nb_voyageurs: null,
        platform: normalizePlatform(rawSource),
        contract_status: s.contrat_statut ?? null,
        payment_status: null,
        checklist_status: null,
      })
    })

  // Réservations importées : ignorées si une résa saisie (contrat ou séjour)
  // couvre déjà le même logement à la même date d'arrivée (miroir iCal).
  const covered = new Set(reservations.map(r => `${r.date_arrivee}|${r.logement_name.trim().toLowerCase()}`))
  for (const r of icalReservationsForDisplay(logementsRaw ?? [], feedsIn, icalIn)) {
    const logementName = r.logementName ?? 'Logement'
    if (covered.has(`${r.dateArrivee}|${logementName.trim().toLowerCase()}`)) continue
    reservations.push({
      id: `ical-${r.id}`,
      source: 'ical',
      sourceId: r.id,
      voyageur_id: null,
      voyageur_name: r.label,
      voyageur_email: null,
      voyageur_phone: null,
      logement_id: null,
      logement_name: logementName,
      date_arrivee: r.dateArrivee,
      date_depart: r.dateDepart,
      montant: null,
      nb_voyageurs: null,
      platform: r.platform ?? 'direct',
      contract_status: null,
      payment_status: null,
      checklist_status: null,
    })
  }

  const logements: LogementLite[] = (logementsRaw ?? []).map((l: any) => ({
    id: l.id, nom: l.nom ?? 'Logement',
  }))

  // ─── Planning menage — meme calcul que /calendrier ──────────────────
  // Fusionne contracts + sejours (sans doublons via sejourIdsWithContract)
  // en Occupation[], puis computeMenageSlots + mergeAutoAndManual pour
  // integrer les menages manuels du calendrier.
  const logementSettings: LogementSettings[] = (logementsRaw ?? []).map((l: any) => ({
    id: l.id,
    nom: l.nom ?? 'Logement',
    menageDureeMin: l.menage_duree_min ?? 180,
    menageHeureDefaut: l.menage_heure_defaut ?? '11:00',
    menageNotes: l.menage_notes ?? null,
    adresse: l.adresse ?? null,
    contactMenageNom: l.contact_menage_nom ?? null,
    contactMenageTel: l.contact_menage_tel ?? null,
    fraisMenage: l.frais_menage ?? null,
  }))

  const occupations: Occupation[] = []
  for (const c of contractsIn) {
    if (!c.date_arrivee || !c.date_depart) continue
    occupations.push({
      sourceId: `contract-${c.id}`,
      source: 'contract',
      logementName: c.logement_nom ?? '',
      dateArrivee: c.date_arrivee,
      dateDepart: c.date_depart,
      voyageurLabel: [c.locataire_prenom, c.locataire_nom].filter(Boolean).join(' ').trim() || null,
    })
  }
  for (const s of sejoursIn) {
    if (!s.date_arrivee || !s.date_depart) continue
    if (sejourIdsWithContract.has(s.id)) continue
    const v = s.voyageurs as { prenom?: string; nom?: string } | null
    const voyageurLabel = v
      ? `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() || null
      : null
    occupations.push({
      sourceId: `sejour-${s.id}`,
      source: 'sejour',
      logementName: s.logement ?? '',
      dateArrivee: s.date_arrivee,
      dateDepart: s.date_depart,
      voyageurLabel,
    })
  }

  // Ménages après les départs Airbnb/Booking aussi (même règle que le planning ménage)
  occupations.push(...icalOccupationsForMenage(logementsRaw ?? [], feedsIn, icalIn))
  const autoSlots = computeMenageSlots(occupations, logementSettings)
  const manualMenageEvents = eventsIn.map(e => ({
    id: e.id, date: e.date,
    startTime: e.start_time, endTime: e.end_time,
    title: e.title, description: e.description,
  }))
  const menageSlots: MenageSlot[] = mergeAutoAndManual(autoSlots, manualMenageEvents, logementSettings)

  // done_ids : slots deja marques FAIT via un calendar_event dedie
  // (description contient [FAIT]) — meme logique que dans le calendrier.
  const doneIds: string[] = []
  for (const slot of menageSlots) {
    const isDone = eventsIn.some(e =>
      e.date === slot.date
      && eventIsFor(e, { id: slot.logementId, nom: slot.logementName }, noms)
      && (e.description ?? '').includes('[FAIT]'),
    )
    if (isDone) doneIds.push(slot.id)
  }

  // Date du jour à Paris, calculée une fois côté serveur : le navigateur et
  // le serveur (UTC) ne tombaient pas d'accord autour de minuit.
  const today = parisToday()

  return (
    <>
      <OnboardingTour
        userId={userId}
        steps={RESERVATIONS_STEPS}
        storageScope="reservations"
        initiallyDone={profile.onboarding_completed_steps.includes('tour:reservations')}
      />
      {/* Onglets Calendrier / Réservations / Ménage (29/11/2026) */}
      <ReservationsView
        reservations={reservations}
        scopeNom={scope?.nom ?? null}
        connected={feedsIn.length > 0}
        scopeChip={<LogementChip onGreen />}
        logements={logements}
        menageSlots={menageSlots}
        menageDoneIds={doneIds}
        voyageurs={voyageurOptions ?? []}
        today={today}
      />
    </>
  )
}

/** Normalise n'importe quel champ source/plateforme vers un identifiant clair. */
function normalizePlatform(raw: string | null | undefined): Reservation['platform'] {
  if (!raw) return 'direct'
  const s = String(raw).toLowerCase()
  if (s.includes('airbnb')) return 'airbnb'
  if (s.includes('booking')) return 'booking'
  if (s.includes('driing')) return 'driing'
  if (s.includes('vrbo') || s.includes('abritel')) return 'vrbo'
  return 'direct'
}
