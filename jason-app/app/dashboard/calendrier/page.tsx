import { icalOccupationsForMenage } from '@/lib/menage/ical-occupations'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { allRows } from '@/lib/supabase/all-rows'
import CalendrierView from './CalendrierView'
import OnboardingTour, { CALENDRIER_STEPS } from '../OnboardingTour'
import { computeMenageSlots, mergeAutoAndManual, type Occupation, type LogementSettings, type MenageSlot, type ManualMenageEvent } from '@/lib/menage/compute'
import { isBlockedIcalEvent } from '@/lib/ical/blocked'
import { icalCalendarDisplay } from '@/lib/ical/calendar-label'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { parisToday } from '@/lib/stripe/deposit-window'
import { getActiveProperty } from '@/lib/queries/active-property'
import { eventIsFor, feedsInScope, inScope, scopeOf } from '@/lib/logements/scope'
import { linkOwner } from '@/lib/ical/links'
import LogementChip from '@/components/logements/LogementChip'

export interface ContractEvent {
  id: string
  contractId: string
  title: string
  date: string
  type: 'arrivee' | 'depart'
  logement_nom: string | null
  date_arrivee: string
  date_depart: string | null
  checklist_status: Record<string, boolean>
  /** Nom du locataire, sinon celui du voyageur lié */
  voyageur_label: string | null
  voyageur_id: string | null
  montant: number | null
  platform: string | null
}

export interface IcalFeed {
  id: string
  name: string
  url: string
  color: string
  last_synced: string | null
  /** Logement dont la fiche porte ce lien, null si aucun */
  logement: string | null
}

export interface IcalEvent {
  id: string
  feed_id: string
  title: string
  start_date: string
  end_date: string | null
  start_time: string | null
  end_time: string | null
  description: string | null
  feed_color: string
  /** Airbnb, Booking, Vrbo (déduit de l'URL du flux), sinon null */
  platform_label?: string | null
}

/** Réservation importée (Airbnb, Booking, Vrbo) : mêmes règles que l'Accueil et
 *  Mes réservations (lib/ical/display.ts). Le départ est le lendemain de la
 *  dernière nuit, et les « CLOSED » courts de Booking sont des réservations. */
export interface IcalStay {
  id: string
  label: string
  logement: string | null
  date_arrivee: string
  date_depart: string
  platform: 'airbnb' | 'booking' | 'vrbo' | null
  feed_color: string
  /** Un séjour saisi couvre déjà cette réservation (voyageur ajouté) */
  linked: boolean
}

export interface SejourEvent {
  id: string
  voyageur_id: string | null
  voyageur_label: string
  logement_label: string
  date_arrivee: string
  date_depart: string
  montant: number | null
  contrat_statut: string | null
  /** Plateforme source (voyageurs.source || sejour.contrat_plateforme).
   *  Utilise par la vue Liste pour afficher le bon badge (Airbnb, Booking,
   *  Direct...). Fiable car voyageurs.source est rempli par les syncs iCal.
   *  Optionnel : les sejours crees manuellement en session (via +Evenement)
   *  ne l'ont pas — le fallback via label prendra le relai. */
  platform?: string | null
}

export interface VoyageurOption {
  id: string
  label: string
}

export interface LogementOption {
  id: string
  nom: string
  /** Pour qui le logement est géré (conciergerie) */
  proprietaire?: string | null
  adresse?: string | null
}

export type { MenageSlot } from '@/lib/menage/compute'

export default async function CalendrierPage() {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  const userId = profile?.userId ?? ''
  // Fenêtre (24/11/2026) : 24 mois en arrière et tout l'avenir. Avant, tout
  // l'historique était lu à chaque ouverture (lent pour un compte ancien),
  // et coupé à 1 000 lignes sans le dire. Les tables qui peuvent dépasser
  // 1 000 lignes sont lues page par page (allRows).
  const since = new Date(Date.now() - 730 * 86400000).toISOString().slice(0, 10)

  const [
    { data: events },
    { data: contracts },
    { data: feeds },
    { data: icalEventsRaw },
    { data: profileData },
    { data: sejoursRaw },
    { data: voyageursRaw },
    { data: logementsRaw },
    active,
  ] = await Promise.all([
    allRows(async (from, to) => await supabase
      .from('calendar_events')
      .select('id, title, date, end_date, start_time, end_time, description, category, logement_id')
      .eq('user_id', userId)
      .gte('date', since)
      .order('date')
      .order('start_time')
      .order('id')
      .range(from, to)).then(r => ({ data: r.rows })),
    supabase
      .from('contracts')
      .select('id, logement_id, logement_nom, date_arrivee, date_depart, statut, checklist_status, sejour_id, montant_loyer, locataire_prenom, locataire_nom')
      .eq('user_id', userId)
      .neq('statut', 'annule')
      .gte('date_depart', since),
    supabase
      .from('ical_feeds')
      .select('id, name, url, color, last_synced')
      .eq('user_id', userId)
      .order('created_at'),
    allRows(async (from, to) => await supabase
      .from('ical_events')
      .select('id, feed_id, title, start_date, end_date, start_time, end_time, description, ical_feeds(color, url, name)')
      .eq('user_id', userId)
      .gte('end_date', since)
      .order('id')
      .range(from, to)).then(r => ({ data: r.rows })),
    supabase
      .from('profiles')
      .select('ical_token')
      .eq('id', userId)
      .single(),
    supabase
      .from('sejours')
      .select('id, voyageur_id, logement, date_arrivee, date_depart, montant, contrat_statut, contrat_plateforme, voyageurs(prenom, nom, source)')
      .eq('user_id', userId)
      .is('annule_at', null)
      .not('date_arrivee', 'is', null)
      .gte('date_depart', since),
    supabase
      .from('voyageurs')
      .select('id, prenom, nom, email, telephone')
      .eq('user_id', userId)
      .order('prenom'),
    supabase
      .from('logements')
      .select('id, nom, adresse, proprietaire_nom, menage_duree_min, menage_heure_defaut, menage_notes, contact_menage_nom, contact_menage_tel, frais_menage, ical_airbnb, ical_booking, ical_vrbo, ical_autre')
      .eq('user_id', userId)
      .order('nom'),
    getActiveProperty(),
  ])

  // Logement choisi dans le menu (null = tous) : tout ce qui s'affiche passe
  // par ces quatre listes. Les listes complètes servent encore aux liens
  // séjour / contrat et aux formulaires.
  const scope = scopeOf(active)
  const noms = active.allProperties.map(p => p.nom)
  const contractsIn = (contracts ?? []).filter(c => inScope(scope, { logement_id: c.logement_id, nom: c.logement_nom }))
  const sejoursIn = ((sejoursRaw ?? []) as any[]).filter(s => inScope(scope, { nom: s.logement }))
  const eventsIn = (events ?? []).filter(e => !scope || eventIsFor(e, scope, noms))
  const feedsIn = feedsInScope(scope, (logementsRaw ?? []) as any[], feeds ?? [])
  const feedIds = new Set(feedsIn.map(f => f.id))
  const icalIn = ((icalEventsRaw ?? []) as any[]).filter(e => !scope || feedIds.has(e.feed_id))

  const contractEvents: ContractEvent[] = []
  const sejourById = new Map((sejoursRaw ?? []).map((s: any) => [s.id as string, s]))
  contractsIn.forEach(c => {
    const cl = (c.checklist_status as Record<string, boolean>) ?? {}
    const linked = c.sejour_id ? sejourById.get(c.sejour_id) : null
    const v = linked?.voyageurs as { prenom?: string; nom?: string; source?: string } | null | undefined
    const who = {
      voyageur_label: [c.locataire_prenom, c.locataire_nom].filter(Boolean).join(' ').trim()
        || `${v?.prenom ?? ''} ${v?.nom ?? ''}`.trim() || null,
      voyageur_id: linked?.voyageur_id ?? null,
      montant: c.montant_loyer ?? linked?.montant ?? null,
      platform: v?.source ?? null,
    }
    if (c.date_arrivee) contractEvents.push({
      id: `arr-${c.id}`, contractId: c.id,
      title: `Arrivée · ${c.logement_nom ?? 'Logement'}`,
      date: c.date_arrivee, type: 'arrivee', logement_nom: c.logement_nom,
      date_arrivee: c.date_arrivee, date_depart: c.date_depart ?? null,
      checklist_status: cl, ...who,
    })
    if (c.date_depart) contractEvents.push({
      id: `dep-${c.id}`, contractId: c.id,
      title: `Départ · ${c.logement_nom ?? 'Logement'}`,
      date: c.date_depart!, type: 'depart', logement_nom: c.logement_nom,
      date_arrivee: c.date_arrivee ?? '', date_depart: c.date_depart ?? null,
      checklist_status: cl, ...who,
    })
  })

  // Séjours déjà couverts par un contrat actif → on les masque pour éviter le doublon
  const sejourIdsWithContract = new Set(
    (contracts ?? [])
      .map(c => (c as any).sejour_id as string | null)
      .filter((v): v is string => !!v)
  )

  const sejourEvents: SejourEvent[] = sejoursIn
    .filter((s: any) => !sejourIdsWithContract.has(s.id))
    .map((s: any) => {
      const v = s.voyageurs as { prenom?: string; nom?: string; source?: string } | null
      const voyageurLabel = v
        ? `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() || 'Voyageur'
        : s.voyageur_id ? 'Voyageur' : 'Privé'
      return {
        id: s.id,
        voyageur_id: s.voyageur_id ?? null,
        voyageur_label: voyageurLabel,
        logement_label: s.logement ?? 'Logement',
        date_arrivee: s.date_arrivee,
        date_depart: s.date_depart,
        montant: s.montant ?? null,
        contrat_statut: s.contrat_statut ?? null,
        // Priorite au voyageurs.source (rempli par la sync iCal Airbnb/Booking)
        platform: v?.source ?? s.contrat_plateforme ?? null,
      }
    })

  // Plateforme lue dans l'URL du flux, libellé lisible au lieu de « Reserved »,
  // couleurs de la marque (lib/ical/calendar-label.ts)
  // Réservations Airbnb/Booking/Vrbo (blocages exclus, « CLOSED » Booking
  // courts gardés) : le flux ne transmet que les dates, l'hôte complète le
  // reste (voyageur, nationalité, montant) depuis le calendrier. Couverte
  // si un séjour saisi a le même logement et la même arrivée.
  const covered = new Set((sejoursRaw ?? []).map((s: any) => `${s.date_arrivee}|${(s.logement ?? '').trim().toLowerCase()}`))
  const icalEvents: IcalEvent[] = icalIn.map((e: any) => {
    const feed = e.ical_feeds as { color?: string; url?: string; name?: string } | null
    const disp = icalCalendarDisplay({ title: e.title, feedUrl: feed?.url, feedName: feed?.name, feedColor: feed?.color })
    return {
      // Un blocage garde son titre brut : c'est lui que lisent
      // isBlockedIcalEvent / isRealReservation dans la vue
      id: e.id, feed_id: e.feed_id, title: isBlockedIcalEvent(e.title, e.description) ? e.title : disp.title,
      start_date: e.start_date, end_date: e.end_date,
      start_time: e.start_time, end_time: e.end_time,
      description: e.description,
      feed_color: disp.color,
      platform_label: disp.platformLabel,
    }
  })

  const feedColorOf = new Map(icalEvents.map(e => [e.id, e.feed_color]))
  const icalStays: IcalStay[] = icalReservationsForDisplay((logementsRaw ?? []) as any[], feedsIn as any[], icalIn).map(r => ({
    id: r.id, label: r.label, logement: r.logementName,
    date_arrivee: r.dateArrivee, date_depart: r.dateDepart, platform: r.platform,
    feed_color: feedColorOf.get(r.id) ?? '',
    linked: covered.has(`${r.dateArrivee}|${(r.logementName ?? '').trim().toLowerCase()}`),
  }))

  const voyageurOptions: VoyageurOption[] = (voyageursRaw ?? []).map((v: any) => ({
    id: v.id,
    label: `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() || 'Voyageur sans nom',
  }))

  const logementOptions: LogementOption[] = (logementsRaw ?? []).map((l: any) => ({
    id: l.id,
    nom: l.nom ?? 'Logement',
    proprietaire: l.proprietaire_nom ?? null,
    adresse: l.adresse ?? null,
  }))

  // ── Calcul des créneaux ménage auto ─────────────────────────────────────
  // On fusionne contracts + sejours + ical events pour avoir TOUTES les
  // occupations (la femme de ménage doit nettoyer entre chaque, peu importe
  // le canal). Les contracts annulés sont déjà filtrés en amont.
  const allLogementSettings: LogementSettings[] = (logementsRaw ?? []).map((l: any) => ({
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
      voyageurLabel: null,
    })
  }
  for (const s of sejoursIn) {
    if (!s.date_arrivee || !s.date_depart) continue
    // Skip si déjà couvert par un contrat (sinon doublon dans la planification)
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
  // Réservations Airbnb/Booking/Vrbo importées : rattachées au logement par
  // l'URL iCal de la fiche logement (même logique que le flux ménage envoyé
  // à l'équipe, pour que l'hôte voie exactement le même planning). Après les
  // séjours/contrats : la saisie manuelle prime sur le miroir iCal.
  occupations.push(...icalOccupationsForMenage(
    (logementsRaw ?? []) as any[],
    feedsIn as Array<{ id: string; url: string | null }>,
    icalIn,
  ))

  // Auto-dérivés depuis les séjours
  const autoSlots = computeMenageSlots(occupations, allLogementSettings)

  // Ménages saisis manuellement (via "+ Événement" ou bouton "Ajouter un
  // ménage" du modal). On les fusionne avec les auto pour qu'ils
  // apparaissent dans le planning ET dans le PDF. Politique : si un
  // manuel matche la date+logement d'un auto → le manuel gagne (custom).
  const manualMenageEvents: ManualMenageEvent[] = eventsIn
    .filter(e => e.category === 'menage')
    .map(e => ({
      id: e.id,
      date: e.date,
      startTime: e.start_time,
      endTime: e.end_time,
      title: e.title,
      description: e.description,
    }))

  const menageSlots: MenageSlot[] = mergeAutoAndManual(autoSlots, manualMenageEvents, allLogementSettings)

  const icalToken: string | null = (profileData as any)?.ical_token ?? null

  return (
    <>
      <OnboardingTour
        userId={userId}
        steps={CALENDRIER_STEPS}
        storageScope="calendrier"
        initiallyDone={(profile?.onboarding_completed_steps ?? []).includes('tour:calendrier')}
      />
      <CalendrierView
        scope={scope}
        multi={active.allProperties.length > 1}
        scopeChip={<LogementChip />}
        events={eventsIn}
        contractEvents={contractEvents}
        icalFeeds={feedsIn.map(f => ({ ...f, logement: linkOwner(f.url, (logementsRaw ?? []) as any[])?.nom ?? null }))}
        icalEvents={icalEvents}
        icalStays={icalStays}
        today={parisToday()}
        sejourEvents={sejourEvents}
        voyageurOptions={voyageurOptions}
        quickVoyageurs={(voyageursRaw ?? []).map((v: any) => ({ id: v.id, prenom: v.prenom ?? '', nom: v.nom ?? '', email: v.email ?? null, telephone: v.telephone ?? null }))}
        logementOptions={logementOptions}
        menageSlots={menageSlots}
        icalToken={icalToken}
        hostName={profile?.full_name ?? null}
        appUrl={process.env.NEXT_PUBLIC_APP_URL ?? ''}
      />
    </>
  )
}
