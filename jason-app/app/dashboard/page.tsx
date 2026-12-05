import { Suspense } from 'react'
import { getProfile } from '@/lib/queries/profile'
import { forAudience } from '@/lib/actualites/audience'
import { getUserSpaces } from '@/lib/queries/spaces'
import { redirect } from 'next/navigation'
import { perfTimer } from '@/lib/perf/server-timing'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { ArrowRight, CalendarBlank } from '@phosphor-icons/react/dist/ssr'
import { cardHead, cardTitle, cardLink, row, rowFirst, rowMain, rowLabel, rowSub } from '@/lib/ui/surface'
import InlineStyle from '@/components/ui/InlineStyle'
// ChezNousWidget retiré Étape 7 (déplacé vers /dashboard/entre-hotes)
import { type SetupStep } from './SetupChecklist'
import { SKIP_CALENDAR_KEY } from './StartCard'
import SkipStepButton from './SkipStepButton'
import { nextStep } from '@/lib/home/next-step'
import NewHostHome from './NewHostHome'
import MesPlateformesWidget from './MesPlateformesWidget'
import TodayBoard, { type TodayItem, type TodayAction } from './TodayBoard'
import { loadHostMenageSlots, buildHostMenageSlots, menageKey } from '@/lib/menage/host-slots'
import { loadHomeState } from '@/lib/home/home-state'
import { contractTodos } from '@/lib/contracts/todo'
import ReviewPrompt from './ReviewPrompt'
import RevisionCard from '@/components/formations/RevisionCard'
import { buildRevenueLines, totaux as finTotaux } from '@/lib/finances/engine'
import DeclarationsWidget from '@/components/dashboard/DeclarationsWidget'
import OnboardingTour from './OnboardingTour'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { parisToday } from '@/lib/stripe/deposit-window'
import { samePeriodLastMonth, pctChange } from '@/lib/finances/month-compare'
import { getCachedCommunityGroups, getCachedPublishedActualites, getCachedPublishedFormations, type CachedFormation } from '@/lib/queries/cache'
import { NewsCards, FeaturedFormation, TravelersCard, ProCard, type FeaturedFormationData } from './HomeCards'
import { groupsFor } from '@/lib/pros/groupes-clients'
// CategoryId retiré (utilisé uniquement par ChezNousWidget, désormais dans /entre-hotes)

function getGreeting() {
  const h = parseInt(new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', hour12: false, timeZone: 'Europe/Paris' }).format(new Date()))
  return h >= 18 || h < 5 ? 'Bonsoir' : 'Bonjour'
}

function addDays(date: string, n: number) {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function diffDays(from: string, to: string) {
  return Math.round((new Date(to + 'T12:00').getTime() - new Date(from + 'T12:00').getTime()) / 86400000)
}
function fmtShort(d: string) {
  const MONTHS = ['jan','fév','mar','avr','mai','jun','jul','aoû','sep','oct','nov','déc']
  const [, m, day] = d.split('-')
  return `${parseInt(day)} ${MONTHS[parseInt(m) - 1]}`
}
// Montant exact (avant : « 3 k€ » pour 2 840 €, trop approximatif en tête de page)
function fmtEur(n: number) {
  return `${Math.round(n).toLocaleString('fr-FR')} €`
}
// Mois (AAAA-MM) relatif à la date du jour à Paris
function monthPrefix(today: string, offset = 0) {
  const [y, m] = today.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + offset, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export default async function DashboardPage() {
  const timer = perfTimer('page /dashboard')
  const profile  = await getProfile()

  // Mode admin resté actif : aiguillé par middleware.ts (chargement complet seulement)

  // ── Aiguillage post-login côté SERVEUR ────────────────────────────────
  // Remplace getPostLoginPathAction (server action appelée par la page de
  // login APRÈS la navigation : un aller-retour de plus + un flash du
  // dashboard hôte chez les pros). getUserSpaces est déjà appelée par le
  // layout dans CE MÊME rendu → React cache() dédupe, coût zéro.
  const { spaces, primary } = await getUserSpaces()
  const hostSpace = spaces.find(sp => sp.key === 'host')
  if (hostSpace && !hostSpace.active) {
    // Pro pur (photographe/ménage sans logement) → direct sur sa fiche
    const target = spaces.find(sp => sp.key !== 'host' && sp.active)
    if (target) redirect(target.href)
  }
  // Investisseur pur → son espace (le dashboard hôte serait vide)
  if (primary.key === 'investor') redirect(primary.href)

  timer.mark('espaces')
  const supabase = await createClient()
  const userId   = profile?.userId ?? ''
  const completedSteps = profile?.onboarding_completed_steps ?? []
  const now      = new Date()
  // Date du jour à Paris (le serveur tourne en UTC : avant, entre minuit et
  // 2 h du matin, l'accueil affichait encore les arrivées de la veille).
  const today    = parisToday()
  const in7      = addDays(today, 7)
  const monthPfx = monthPrefix(today, 0)
  const prevMPfx = monthPrefix(today, -1)
  const yearPfx  = today.slice(0, 4)

  // ── 1 SEULE Promise.allSettled pour TOUTES les requêtes parallélisables.
  // allSettled (vs all) : si une requête échoue (table renommée, colonne supprimée,
  // timeout réseau), les autres restent disponibles et la page se rend en mode dégradé
  // au lieu de planter complètement.
  // Ménages du jour (bloc « À faire aujourd'hui ») : même source que la page
  // Ménage et le flux de l'équipe, lancé en parallèle des autres requêtes.
  // Accueil en une seule requête (24/10/2026, home_state) : mêmes lignes que
  // les lectures ci-dessous, une vingtaine d'allers-retours en moins. Les
  // listes partagées (actualités, groupes) restent en cache. null tant que la
  // migration 149 manque : on reprend alors les anciennes requêtes.
  const actusPromise = getCachedPublishedActualites()
  // Groupes des hôtes seulement (migration 180 : groupes des pros et de recrutement à part)
  const groupsPromise = getCachedCommunityGroups().then(gs => groupsFor(gs, 'hote'))
  const caStartDate = `${prevMPfx < `${yearPfx}-01` ? prevMPfx : yearPfx + '-01'}-01`
  const home = userId
    ? await loadHomeState(supabase, { today, caStart: caStartDate, yearStart: `${yearPfx}-01-01`, yearEnd: `${parseInt(yearPfx) + 1}-01-01` })
    : null
  timer.mark('accueil')

  const menageTodayPromise = home
    ? Promise.resolve([
        buildHostMenageSlots({ contracts: home.contracts, sejours: home.sejours, logements: home.logements, icalFeeds: home.ical_feeds, icalEvents: home.ical_events, manualEvents: home.menage_events }, today, today),
        { data: home.menage_completions },
        { data: home.menage_events.filter(e => /\[fait\]/i.test(e.description ?? '')).map(e => ({ title: e.title })) },
      ] as const)
    : userId
    ? Promise.all([
        loadHostMenageSlots(supabase, userId, today, today),
        supabase.from('menage_completions').select('logement_nom, date').eq('host_user_id', userId).eq('date', today),
        supabase.from('calendar_events').select('title').eq('user_id', userId).eq('category', 'menage').eq('date', today).ilike('description', '%[FAIT]%'),
      ]).catch(err => { console.error('[Dashboard] ménages du jour', err); return null })
    : Promise.resolve(null)

  const ok = <T,>(value: T) => ({ status: 'fulfilled' as const, value })
  const results = home ? [
    ok({ data: home.contracts.filter(c => c.statut != null && c.statut !== 'annule') }),
    ok({ data: home.logements }),
    ok(await actusPromise),
    ok({ data: home.revenus_entries }),
    ok({ data: home.revenus_objectif }),
    ok(await groupsPromise),
    ok({ data: home.memberships }),
    ok({ data: home.user_formations }),
    ok({ data: home.completion_log }),
    ok({ data: home.cn_posts }),
    ok({ count: home.cn_total }),
    ok({ data: home.sejours }),
    ok({ data: home.profile_extra }),
    ok({ data: home.ical_events.filter(e => e.start_date >= `${yearPfx}-01-01`) }),
    ok({ data: home.declarations }),
    ok({ data: home.ical_feeds }),
  ] as PromiseSettledResult<unknown>[] : await Promise.allSettled([
    supabase
      .from('contracts')
      .select('id, logement_nom, date_arrivee, date_depart, statut, checklist_status, montant_loyer, stripe_payment_status, stripe_payment_enabled, stripe_deposit_status, locataire_prenom, locataire_nom, sejour_id')
      .eq('user_id', userId)
      .neq('statut', 'annule')
      .order('date_arrivee'),
    // Logements : une seule lecture pour le nombre, la stratégie tarifaire
    // et les URL iCal (avant : 3 requêtes sur la même table, 05/10/2026)
    supabase
      .from('logements')
      .select('id, nom, ical_airbnb, ical_booking, ical_vrbo, ical_autre, prix_airbnb_nuit, prix_booking_nuit, prix_direct_nuit')
      .eq('user_id', userId),
    // Catalogue public caché 5 min, on slice côté JS pour ne garder que 3
    actusPromise,
    // Une seule requête pour TOUTE l'année : on splitera par mois en JS (économise 2 round-trips)
    supabase
      .from('revenus_entries')
      .select('id, montant, date_paiement, type_paiement, logement_nom')
      .eq('user_id', userId)
      // Depuis le mois précédent (en janvier : décembre de l'an dernier)
      .gte('date_paiement', `${prevMPfx < `${yearPfx}-01` ? prevMPfx : yearPfx + '-01'}-01`)
      .lt('date_paiement', `${parseInt(yearPfx) + 1}-01-01`),
    supabase
      .from('revenus_objectifs')
      .select('objectif_ca_annuel, annee')
      .eq('user_id', userId)
      .maybeSingle(),
    groupsPromise,
    userId
      ? supabase
          .from('user_community_memberships')
          .select('group_id')
          .eq('user_id', userId)
          .eq('status', 'joined')
      : Promise.resolve({ data: [] as { group_id: string }[] }),
    userId
      ? supabase
          .from('user_formations')
          .select('formation_id, progress, completed_lessons, formations(slug, title, lessons_count)')
          .eq('user_id', userId)
      : Promise.resolve({ data: [] as Array<{ formation_id: string; progress: number; completed_lessons: number[] | null; formations: unknown }> }),
    userId
      ? supabase
          .from('user_lesson_completion_log')
          .select('completed_at')
          .eq('user_id', userId)
          .order('completed_at', { ascending: false })
          .limit(500)
      : Promise.resolve({ data: [] as { completed_at: string }[] }),
    supabase
      .from('chez_nous_posts')
      .select('id, author_id, category, title, reply_count, vote_count, last_reply_at, created_at')
      .order('last_reply_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(3),
    // count 'estimated' (vs 'exact') évite un scan full-table à chaque
    // chargement de la home. La précision exacte n'est pas critique pour
    // le widget "X posts dans la communauté".
    supabase.from('chez_nous_posts').select('*', { count: 'estimated', head: true }),
    // Séjours (carnet voyageurs) avec un montant : compte dans le CA YTD,
    // sinon le dashboard ignore les revenus saisis depuis /voyageurs et
    // l'objectif reste à 0 alors que /revenus affiche le bon total.
    // Une seule lecture des séjours (05/10/2026, avant : 2 requêtes) : le CA
    // et les prochaines arrivées sont filtrés ensuite en JS.
    supabase
      .from('sejours')
      .select('id, montant, date_arrivee, date_depart, logement, contrat_plateforme, commission_montant, voyageur_id, voyageurs(prenom, nom)')
      .eq('user_id', userId)
      .is('annule_at', null)
      .not('date_arrivee', 'is', null)
      .order('date_arrivee'),
    // Liens plateformes du profil (inbox Airbnb/Booking/Driing/GMB + custom)
    supabase
      .from('profiles')
      .select('inbox_airbnb_url, inbox_booking_url, inbox_vrbo_url, inbox_abritel_url, inbox_driing_url, inbox_gmb_url, custom_platform_links, ical_token')
      .eq('id', userId)
      .maybeSingle(),
    // iCal events (Airbnb/Booking/Vrbo) — sans ça, la home ignore les résas
    // synchronisées et affiche "calendrier serein" alors qu'une résa Airbnb
    // arrive dans 4 jours.
    supabase
      .from('ical_events')
      .select('id, feed_id, title, start_date, end_date, description')
      .eq('user_id', userId)
      .gte('start_date', `${yearPfx}-01-01`)
      .order('start_date'),
    // Déclarations voyageurs obligatoires (SIBA, fiche police…) en attente,
    // créées automatiquement à la signature des contrats.
    supabase
      .from('guest_declarations')
      .select('id, voyageur_id, voyageur_nom, voyageur_nationalite, logement_nom, logement_pays, date_arrivee, deadline_at')
      .eq('user_id', userId)
      .eq('statut', 'a_faire')
      .order('deadline_at')
      .limit(20),
    // Flux iCal : nommer les réservations importées (logement, plateforme)
    // et, par leur nombre, l'étape « calendrier connecté » de la checklist.
    supabase.from('ical_feeds').select('id, url, name').eq('user_id', userId),
  ])

  // Helper : récupère une valeur en cas de fulfilled, sinon une valeur de fallback.
  // Évite que tout le dashboard plante si une seule requête échoue.
  function pick<T>(idx: number, fallback: T): T {
    const r = results[idx]
    if (r.status !== 'fulfilled') {
      console.error(`[Dashboard] Query ${idx} failed:`, r.reason)
      return fallback
    }
    return r.value as T
  }

  const { data: contracts }       = pick<{ data: any[] | null }>(0, { data: [] })
  const { data: logementsAll }    = pick<{ data: Array<{
    id?: string; nom: string | null; ical_airbnb: string | null; ical_booking: string | null; ical_vrbo: string | null; ical_autre: string | null
    prix_airbnb_nuit: number | null; prix_booking_nuit: number | null; prix_direct_nuit: number | null
  }> | null }>(1, { data: [] })
  const allCachedNews             = forAudience(pick<any[]>(2, []), 'hote')
  const { data: entriesYearAll }  = pick<{ data: any[] | null }>(3, { data: [] })
  const { data: objectifData }    = pick<{ data: any | null }>(4, { data: null })
  const communityGroups           = pick<any[]>(5, [])
  const { data: joinedMemberships } = pick<{ data: { group_id: string }[] | null }>(6, { data: [] })
  const { data: userFormationsLearn } = pick<{ data: any[] | null }>(7, { data: [] })
  const { data: completionLogLearn }  = pick<{ data: { completed_at: string }[] | null }>(8, { data: [] })
  const { data: cnPosts }         = pick<{ data: any[] | null }>(9, { data: [] })
  const { count: cnTotal }        = pick<{ count: number | null }>(10, { count: 0 })
  const { data: sejoursAll }      = pick<{ data: Array<{
    id: string; montant: number | null; date_arrivee: string; date_depart: string | null; logement: string | null
    contrat_plateforme: string | null; commission_montant: number | null; voyageur_id: string | null
    voyageurs: { prenom: string | null; nom: string | null } | Array<{ prenom: string | null; nom: string | null }> | null
  }> | null }>(11, { data: [] })
  const { data: profileExtraRaw } = pick<{ data: {
    inbox_airbnb_url: string | null
    inbox_booking_url: string | null
    inbox_vrbo_url: string | null
    inbox_abritel_url: string | null
    inbox_driing_url: string | null
    inbox_gmb_url: string | null
    custom_platform_links: Array<{ label: string; url: string; color?: string }> | null
    ical_token: string | null
  } | null }>(12, { data: null })
  const { data: icalEventsRaw } = pick<{ data: Array<{ id: string; feed_id: string; title: string; start_date: string; end_date: string | null; description: string | null }> | null }>(13, { data: [] })
  const { data: pendingDeclarations } = pick<{ data: Array<{
    id: string
    voyageur_id: string | null
    voyageur_nom: string
    voyageur_nationalite: string | null
    logement_nom: string | null
    logement_pays: string
    date_arrivee: string
    deadline_at: string
  }> | null }>(14, { data: [] })
  const { data: icalFeedsRaw }   = pick<{ data: Array<{ id: string; url: string | null; name: string | null }> | null }>(15, { data: [] })

  // Valeurs déduites des lectures fusionnées (mêmes règles qu'avant)
  const logCount = (logementsAll ?? []).length
  const pricingCount = (logementsAll ?? []).filter(l => l.prix_airbnb_nuit != null || l.prix_booking_nuit != null || l.prix_direct_nuit != null).length
  const logementsIcal = logementsAll
  const icalFeedCount = (icalFeedsRaw ?? []).length
  const platformLinksRaw = profileExtraRaw
  const icalTokenRow = profileExtraRaw ? { ical_token: profileExtraRaw.ical_token } : null
  const caStart = `${prevMPfx < `${yearPfx}-01` ? prevMPfx : yearPfx + '-01'}-01`
  const sejoursYearRaw = (sejoursAll ?? []).filter(s => Number(s.montant) > 0 && s.date_arrivee >= caStart)
  const sejoursForArrivals = (sejoursAll ?? []).filter((s): s is typeof s & { date_depart: string } => !!s.date_depart)


  const latestNews = allCachedNews.slice(0, 3)
  // Dernière visite de la page Actualités : mention « Nouveau » sur les cartes
  const lastSeenNews = profile?.last_seen_actualites_at ?? '1970-01-01T00:00:00Z'


  const ufLearn = (userFormationsLearn ?? []) as Array<{
    formation_id: string
    progress: number
    completed_lessons: number[] | null
    formations: { slug: string; title: string; lessons_count: number } | { slug: string; title: string; lessons_count: number }[] | null
  }>
  const totalLessonsDone = ufLearn.reduce((sum, uf) => sum + ((uf.completed_lessons ?? [])?.length ?? 0), 0)
  const formationInProgress = ufLearn
    .filter(uf => uf.progress > 0 && uf.progress < 100)
    .sort((a, b) => b.progress - a.progress)[0] ?? null

  const learnerLevel =
    totalLessonsDone === 0 ? null :
    totalLessonsDone < 10 ? { label: 'Apprenti', color: '#2563eb' } :
    totalLessonsDone < 30 ? { label: 'Praticien', color: '#15803d' } :
    totalLessonsDone < 60 ? { label: 'Expert', color: 'var(--accent-text)' } :
                            { label: 'Maître', color: '#7c3aed' }

  const streakLearner = (() => {
    if (!completionLogLearn || completionLogLearn.length === 0) return 0
    const days = new Set<string>()
    completionLogLearn.forEach((c: { completed_at: string }) => {
      if (!c.completed_at) return
      const d = new Date(c.completed_at)
      if (isNaN(d.getTime())) return
      days.add(d.toISOString().slice(0, 10))
    })
    let count = 0
    const t = new Date()
    for (let i = 0; i < 365; i++) {
      const d = new Date(t.getTime() - i * 86400000).toISOString().slice(0, 10)
      if (days.has(d)) count++
      else if (i === 0) continue
      else break
    }
    return count
  })()

  const formationInProgressData = formationInProgress
    ? (() => {
        const f = Array.isArray(formationInProgress.formations)
          ? formationInProgress.formations[0]
          : formationInProgress.formations
        if (!f) return null
        return {
          slug: f.slug,
          title: f.title,
          progress: formationInProgress.progress,
          completedCount: (formationInProgress.completed_lessons ?? [])?.length ?? 0,
          lessonsCount: f.lessons_count,
        }
      })()
    : null

  // ── Entre Hôtes : authors fetchés à part (dépendent des author_ids des posts).
  const cnAuthorIds = Array.from(new Set((cnPosts ?? []).map(p => p.author_id)))
  const cnAuthorsPromise = home
    ? Promise.resolve({ data: home.cn_authors })
    : cnAuthorIds.length
    ? supabase.from('profiles').select('id, full_name, pseudo').in('id', cnAuthorIds)
    : Promise.resolve({ data: [] as { id: string; full_name: string | null; pseudo: string | null }[] })

  const joinedIds    = new Set((joinedMemberships ?? []).map(m => m.group_id))
  const joinedGroups = communityGroups.filter(g => joinedIds.has(g.id))
  const totalReach   = joinedGroups.reduce((acc, g) => acc + (g.members_count ?? 0), 0)
  const joinedCount  = joinedGroups.length

  const firstName  = profile?.full_name?.split(/\s+/)[0] ?? ''
  const allC       = contracts ?? []
  const logements  = logCount ?? 0
  const pl         = (n: number, s = 's') => n !== 1 ? s : ''

  // ── Liste unifiée des occupations (contracts + sejours + iCal) ─────────
  // Avant : seuls les `contracts` alimentaient les widgets arrivées/départs.
  // Conséquence : un hôte avec uniquement de l'Airbnb voyait "Calendrier
  // serein" alors qu'une résa Airbnb arrive dans 4 jours. Fix : on fusionne
  // toutes les sources avec dédup par paire (date_arrivee + logement) pour
  // ne pas compter 2× un séjour synchro iCal qui a aussi un contrat saisi.
  type Occ = {
    id: string
    source: 'contract' | 'sejour' | 'ical'
    date_arrivee: string
    date_depart: string | null
    logement_nom: string | null
    label: string
    contract?: typeof allC[0]
  }
  const dedupKey = (date: string | null | undefined, log: string | null | undefined) =>
    `${(date ?? '').trim()}|${(log ?? '').trim().toLowerCase()}`
  const seenOcc = new Set<string>()
  // Dates couvertes par un contract ou un sejour. Les iCal events à ces
  // dates sont juste le mirror Airbnb/Booking de la même réservation —
  // on les skip pour éviter le doublon dans "Prochaines arrivées".
  const datesCoveredByMaster = new Set<string>()

  const occupations: Occ[] = []
  for (const c of allC) {
    if (!c.date_arrivee) continue
    const k = dedupKey(c.date_arrivee, c.logement_nom)
    if (seenOcc.has(k)) continue
    seenOcc.add(k)
    datesCoveredByMaster.add(c.date_arrivee)
    occupations.push({
      id: `contract-${c.id}`,
      source: 'contract',
      date_arrivee: c.date_arrivee,
      date_depart: c.date_depart ?? null,
      logement_nom: c.logement_nom,
      label: `${c.locataire_prenom ?? ''} ${c.locataire_nom ?? ''}`.trim() || (c.logement_nom ?? 'Réservation'),
      contract: c,
    })
  }
  for (const s of (sejoursForArrivals ?? [])) {
    if (!s.date_arrivee || !s.date_depart) continue
    const k = dedupKey(s.date_arrivee, s.logement)
    if (seenOcc.has(k)) continue
    seenOcc.add(k)
    datesCoveredByMaster.add(s.date_arrivee)
    const v = Array.isArray(s.voyageurs) ? s.voyageurs[0] : s.voyageurs
    const vName = v ? `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() : ''
    occupations.push({
      id: `sejour-${s.id}`,
      source: 'sejour',
      date_arrivee: s.date_arrivee,
      date_depart: s.date_depart,
      logement_nom: s.logement,
      label: vName || s.logement || 'Séjour',
    })
  }
  // Réservations Airbnb/Booking/Vrbo : logement + plateforme nommés, départ =
  // dernière nuit + 1, « CLOSED » Booking courts gardés (lib/ical/display.ts).
  const icalResas = icalReservationsForDisplay(
    logementsIcal ?? [],
    icalFeedsRaw ?? [],
    icalEventsRaw ?? [],
  )
  for (const r of icalResas) {
    // Si un contract ou un sejour couvre déjà cette date → on skip l'iCal
    // qui n'est que le miroir Airbnb/Booking de la même résa (sinon
    // doublon visible dans "Prochaines arrivées").
    if (datesCoveredByMaster.has(r.dateArrivee)) continue
    const k = dedupKey(r.dateArrivee, `${r.logementName ?? ''}|${r.label}`)
    if (seenOcc.has(k)) continue
    seenOcc.add(k)
    occupations.push({
      id: `ical-${r.id}`,
      source: 'ical',
      date_arrivee: r.dateArrivee,
      date_depart: r.dateDepart,
      logement_nom: r.logementName,
      label: r.label,
    })
  }

  // ── Filtres temporels appliqués à la liste unifiée
  const activeStays = occupations.filter(o =>
    o.date_arrivee <= today && (!o.date_depart || o.date_depart >= today)
  )
  const weekArrivals = occupations.filter(o =>
    o.date_arrivee > today && o.date_arrivee <= in7
  )

  // ── Aujourd'hui spécifiquement (sur la liste unifiée)
  const todayArrivals = occupations.filter(o => o.date_arrivee === today)
  const todayDepartures = occupations.filter(o => o.date_depart === today)

  // ── KPIs réservations (vue carrière, pas juste aujourd'hui)
  // À venir : toute réservation dont l'arrivée est > today
  // Déjà venus : toute réservation dont l'arrivée est < today (passées)
  const upcomingReservationsCount = occupations.filter(o => o.date_arrivee > today).length
  const pastReservationsCount = occupations.filter(o => o.date_arrivee < today).length

  // ── Prochains événements (14 jours) : arrivées + départs fusionnés et triés
  // Maintenant alimenté par TOUTES les sources (occupations) au lieu de
  // contracts seulement → la widget "Calendrier serein" ne ment plus quand
  // une résa Airbnb arrive dans les 14j.
  const in14 = addDays(today, 14)
  type UpcomingEvent = { date: string; type: 'arrival' | 'departure'; contract: typeof allC[0] | undefined; occ: Occ }
  const upcomingEventsRaw: UpcomingEvent[] = []
  for (const o of occupations) {
    if (o.date_arrivee >= today && o.date_arrivee <= in14) {
      upcomingEventsRaw.push({ date: o.date_arrivee, type: 'arrival', contract: o.contract, occ: o })
    }
    if (o.date_depart && o.date_depart >= today && o.date_depart <= in14) {
      upcomingEventsRaw.push({ date: o.date_depart, type: 'departure', contract: o.contract, occ: o })
    }
  }
  upcomingEventsRaw.sort((a, b) =>
    a.date === b.date ? (a.type === 'arrival' ? -1 : 1) : a.date.localeCompare(b.date)
  )
  const upcomingEvents = upcomingEventsRaw.slice(0, 7)
  const upcomingArrivals14 = upcomingEventsRaw.filter(e => e.type === 'arrival').length

  // Date label relatif : 0=Aujourd'hui, 1=Demain, 2-6=jour, 7+=date
  const DAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
  function relDate(d: string) {
    const diff = diffDays(today, d)
    if (diff === 0) return "Aujourd'hui"
    if (diff === 1) return 'Demain'
    if (diff <= 6) {
      const dt = new Date(d + 'T12:00:00')
      const dayName = DAYS_FR[dt.getDay()]
      return dayName.charAt(0).toUpperCase() + dayName.slice(1)
    }
    return fmtShort(d)
  }

  // ── Actions à traiter
  // Compte les vraies tâches en attente pour les arrivées imminentes (≤7j) :
  // contrat non signé, paiement en attente, instructions/code d'accès non
  // envoyé, ménage non planifié. Couvre les contracts (vraies checklists)
  // + ajoute une alerte "instructions à envoyer" pour les arrivées
  // synchronisées iCal (sans contrat lié, on ne peut pas tracker en base
  // mais on rappelle quand même l'action).
  const unsignedContracts = allC.filter(c => {
    const cl = (c.checklist_status as Record<string, boolean>) ?? {}
    return !cl.contrat_signe && c.date_arrivee >= today
  })
  // Comme deriveImpayes() (page Encaissements) : ne compte que les paiements
  // en retard ou dont l'arrivée est imminente (≤7j), sinon un contrat payable
  // dans plusieurs semaines se retrouvait affiché comme "action urgente" sur
  // le dashboard alors qu'il n'apparaissait nulle part dans "à relancer".
  const pendingPayments = allC.filter(c =>
    c.stripe_payment_enabled && c.stripe_payment_status !== 'paid' && c.date_arrivee <= in7
  )
  // Instructions non envoyées pour les contrats avec arrivée < 7j.
  const pendingInstructions = allC.filter(c => {
    const cl = (c.checklist_status as Record<string, boolean>) ?? {}
    return !cl.instructions_envoyees
      && c.date_arrivee >= today
      && c.date_arrivee <= in7
  })
  // Ménage non planifié pour les contrats avec arrivée < 7j.
  const pendingMenage = allC.filter(c => {
    const cl = (c.checklist_status as Record<string, boolean>) ?? {}
    return !cl.menage_planifie
      && c.date_arrivee >= today
      && c.date_arrivee <= in7
  })
  const actionsCount =
    unsignedContracts.length
    + pendingPayments.length
    + pendingInstructions.length
    + pendingMenage.length
  // La pill "N action(s) à traiter" pointait toujours vers Encaissements,
  // même quand ce qui la déclenchait n'avait rien à voir (contrat non signé,
  // ménage non planifié) — dead-end pour l'hôte. Route vers la bonne page
  // selon la priorité réelle.
  const actionsHref =
    unsignedContracts.length > 0 ? '/dashboard/contrats'
    : pendingPayments.length > 0 ? '/dashboard/contrats'
    : '/dashboard/calendrier'

  // ── KPIs financiers : même moteur que Mes finances (lib/finances/engine.ts).
  // Un séjour compte à sa date d'arrivée, revenus = arrivées jusqu'à
  // aujourd'hui, cautions exclues, séjour lié à un contrat signé compté une
  // fois. Avant (sept. 2026), l'accueil avait ses propres règles (contrats
  // comptés seulement une fois payés, cautions incluses) : ses montants ne
  // correspondaient pas à ceux de Mes finances.
  const finLines = buildRevenueLines({
    sejours: (sejoursYearRaw ?? []) as any[],
    contracts: allC as any[],
    entries: (entriesYearAll ?? []) as any[],
    today,
  })
  const monthEnd = (ym: string) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).toISOString().slice(0, 10)
  const revenusThisMois = finTotaux(finLines, [], [], `${monthPfx}-01`, monthEnd(monthPfx), today).revenus
  // Même période du mois dernier (rien les 7 premiers jours) : lib/finances/month-compare.ts
  const prevPeriod = samePeriodLastMonth(today)
  const revenusPrevPeriode = prevPeriod ? finTotaux(finLines, [], [], prevPeriod.start, prevPeriod.end, today).revenus : 0
  const ecartMois = prevPeriod ? pctChange(revenusThisMois, revenusPrevPeriode) : null

  // ── Revenu annuel YTD + objectif
  const revenuYTD = finTotaux(finLines, [], [], `${yearPfx}-01-01`, `${yearPfx}-12-31`, today).revenus
  const objectifAnnuel = objectifData?.objectif_ca_annuel ? Number(objectifData.objectif_ca_annuel) : null
  const objectifPct = objectifAnnuel && objectifAnnuel > 0
    ? Math.min(100, Math.round((revenuYTD / objectifAnnuel) * 100))
    : null

  // % attendu à cette date dans l'année (jour de l'année / 365)
  const startOfYear = new Date(now.getFullYear(), 0, 1)
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / 86_400_000) + 1
  const expectedPct = Math.round((dayOfYear / 365) * 100)

  // ── Revenu prévisionnel : résas confirmées à venir, peu importe le statut
  // de paiement (le KPI "à attendre/encaisser dans les semaines/mois"). Couvre
  // les contracts saisis + les séjours du carnet voyageurs avec un montant.
  // Les résas iCal pures (Airbnb sans contrat) ne sont pas comptées car on
  // n'a pas l'info financière — elles restent visibles dans "Prochaines
  // arrivées" plus bas.
  const revenuPrevisionnel = finLines
    .filter(l => !l.horsRevenus && l.date > today)
    .reduce((acc, l) => acc + l.brut, 0)

  const planLabel = profile?.role === 'admin' ? 'Administrateur'
    : profile?.plan === 'driing' ? 'Membre Driing'
    : profile?.plan === 'standard' ? 'Standard'
    : 'Découverte'

  // ─── Onboarding checklist : détecte si tu démarres ou pas ──────────────
  const hasLogement = (logCount ?? 0) > 0
  const hasContract = (contracts ?? []).length > 0
  const hasObjectif = !!objectifData

  // ── Auteurs Entre Hôtes (await la promesse déférée plus haut)
  const cnAuthorsResult = await cnAuthorsPromise
  const cnAuthors: Record<string, { full_name: string | null; pseudo: string | null }> = {}
  ;(cnAuthorsResult.data ?? []).forEach(a => {
    cnAuthors[a.id] = { full_name: a.full_name, pseudo: a.pseudo }
  })
  // Checklist de démarrage : orientée vers ce que l'app apporte en plus
  // d'Airbnb/Booking et d'un logiciel de gestion (contrat signé + caution,
  // planning ménage automatique), pas vers la saisie manuelle.
  const setupSteps: SetupStep[] = [
    {
      key: 'account', label: 'Ton compte est créé',
      desc: 'Tu fais partie de la communauté Jason Marinho',
      done: true, ctaLabel: '', ctaHref: '', durationLabel: '',
    },
    {
      key: 'logement', label: 'Ajouter ton premier logement',
      desc: 'Adresse, capacité, règles : tous les outils se préremplissent ensuite avec tes vraies infos',
      done: hasLogement, ctaLabel: 'Ajouter', ctaHref: '/dashboard/logements',
      durationLabel: '3 min',
    },
    {
      key: 'calendrier', label: 'Connecter ton calendrier Airbnb ou Booking',
      desc: 'Colle le lien iCal de l’annonce dans la fiche logement : tes réservations arrivent toutes seules, et les ménages se planifient automatiquement',
      done: (icalFeedCount ?? 0) > 0, ctaLabel: 'Connecter', ctaHref: '/dashboard/logements',
      durationLabel: '2 min',
    },
    {
      key: 'contrat', label: 'Envoyer ton premier contrat à signer',
      desc: 'Pour une réservation directe : contrat signé en ligne (FR, PT, EN), caution bloquée par carte, facture. Ajoute le voyageur puis crée le contrat depuis sa fiche',
      done: hasContract, ctaLabel: 'Commencer', ctaHref: '/dashboard/voyageurs',
      durationLabel: '5 min',
    },
    {
      key: 'menage', label: 'Envoyer le planning ménage à ton équipe',
      desc: 'Un lien d’agenda à ajouter sur son téléphone : chaque départ devient un créneau ménage, mis à jour automatiquement',
      done: !!icalTokenRow?.ical_token, ctaLabel: 'Partager', ctaHref: '/dashboard/calendrier/menage',
      durationLabel: '1 min',
    },
    // Step "prix" : visible UNIQUEMENT si l'hôte a au moins 1 logement.
    ...(hasLogement ? [{
      key: 'prix', label: 'Définir tes prix par plateforme',
      desc: 'Stratégie tarifaire Airbnb / Booking / Direct + saisonnalité',
      done: (pricingCount ?? 0) > 0,
      ctaLabel: 'Configurer',
      ctaHref: '/dashboard/calculateurs#mes-prix',
      durationLabel: '2 min',
    }] : []),
    {
      key: 'objectif', label: 'Définir ton objectif annuel',
      desc: 'Dans « Mes finances », pour voir où tu en es par rapport à ton plan de vol',
      done: hasObjectif, ctaLabel: 'Définir', ctaHref: '/dashboard/finances/revenus',
      durationLabel: '1 min',
    },
  ]

  // Nouvel hôte (ni logement ni réservation) : la checklist de démarrage suffit,
  // pas de colonnes de zéros (« Aucune arrivée », « 0 € », « Calendrier serein »).
  const isNewHost = !hasLogement && occupations.length === 0
  // Étape calendrier passée par l'hôte (carte Démarrage, 19/11/2026)
  const calendarSkipped = completedSteps.includes(SKIP_CALENDAR_KEY)

  // ── Bloc « À faire aujourd'hui » ────────────────────────────────────
  const occLabel = (o: Occ) => ({
    key: o.id,
    label: o.contract ? [o.contract.locataire_prenom, o.contract.locataire_nom].filter(Boolean).join(' ') || o.label : o.label,
    sub: o.contract?.logement_nom ?? o.logement_nom,
  })
  const todayArrivalItems: TodayItem[] = todayArrivals.map(occLabel)
  const todayDepartureItems: TodayItem[] = todayDepartures.map(occLabel)

  timer.mark('requêtes')
  const menageToday = await menageTodayPromise
  timer.mark('ménages du jour')
  timer.done()
  const todayMenageItems: TodayItem[] | null = menageToday
    ? (() => {
        const [slots, { data: comps }, { data: doneEv }] = menageToday
        const doneKeys = new Set((comps ?? []).map(c => menageKey(c.date, c.logement_nom)))
        return slots.map(sl => {
          const low = sl.logementName.trim().toLowerCase()
          const done = doneKeys.has(menageKey(sl.date, sl.logementName))
            || (doneEv ?? []).some(e => (e.title ?? '').toLowerCase().includes(low))
          return { key: sl.id, label: sl.logementName, sub: `${sl.startTime}${sl.sameDay ? ' · arrivée le jour même' : ''}`, done }
        })
      })()
    : null

  const cTodos = contractTodos(allC.map(c => ({ ...c, date_arrivee: c.date_arrivee ?? null, date_depart: c.date_depart ?? null })), today)
  const guest = (c: { locataire_prenom?: string | null; locataire_nom?: string | null }) =>
    [c.locataire_prenom, c.locataire_nom].filter(Boolean).join(' ') || 'Locataire'
  const todayActions: TodayAction[] = [
    // À signer : seulement si l'arrivée approche (14 jours), sinon ce n'est pas « aujourd'hui »
    { key: 'signer', href: '/dashboard/contrats', ...(() => {
      const l = cTodos.aSigner.filter(c => !c.date_arrivee || c.date_arrivee <= in14)
      return { count: l.length, names: l.map(guest) }
    })() },
    { key: 'loyer', href: '/dashboard/contrats', count: cTodos.loyerEnAttente.length, names: cTodos.loyerEnAttente.map(guest) },
    { key: 'caution', href: '/dashboard/contrats', count: cTodos.cautionALiberer.length + cTodos.cautionExpiree.length, names: [...cTodos.cautionALiberer, ...cTodos.cautionExpiree].map(guest) },
    { key: 'declarations', href: '/dashboard/voyageurs/declarations', count: (pendingDeclarations ?? []).length, names: (pendingDeclarations ?? []).map(d => d.voyageur_nom) },
  ]

  // Nouvel inscrit sans logement ni réservation (19/11/2026) : Accueil dédié,
  // un seul bouton (ajouter son logement), pas de tableau de zéros.
  if (isNewHost) {
    // « Complète ton profil » (05/12/2026) : ce qui remplit les contrats et factures
    const { data: pf } = await supabase.from('profiles')
      .select('full_name, adresse, stripe_onboarding_complete, iban, paypal_me, entreprise_numero')
      .eq('id', userId).maybeSingle()
      .then(r => r, () => ({ data: null }))
    const profileItems = [
      { label: 'Prénom et nom', hint: 'Sur tes contrats', done: !!(pf?.full_name ?? profile?.full_name)?.trim() },
      { label: 'Adresse', hint: '1 minute', done: !!pf?.adresse?.trim() },
      { label: 'Recevoir les paiements', hint: 'Stripe, IBAN ou PayPal', done: !!(pf?.stripe_onboarding_complete || pf?.iban?.trim() || pf?.paypal_me?.trim()) },
      { label: 'SIRET et mention TVA', hint: 'Pour tes factures', done: !!pf?.entreprise_numero?.trim() },
    ]
    return (
      <div style={s.page} className="dash-page">
        {/* Nouvel inscrit : pas de visite automatique, un seul geste à faire (ajouter son logement) */}
        <OnboardingTour userId={userId} initiallyDone={completedSteps.includes('tour:home')} autoStart={false} />
        <NewHostHome
          firstName={firstName}
          profileItems={profileItems}
          news={allCachedNews.slice(0, 3)}
          lastSeenNews={lastSeenNews}
        />
      </div>
    )
  }

  // Résumé de la journée : bandeau (ordinateur) et en-tête court (téléphone)
  const daySummary = (() => {
            const ta = todayArrivals.length
            const td = todayDepartures.length
            const ac = activeStays.length
            if (isNewHost) return 'Bienvenue dans ton espace. Suis la liste ci-dessus pour démarrer : chaque étape prend quelques minutes.'
            if (ta > 0 || td > 0) {
              const parts = []
              if (ta > 0) parts.push(`${ta} arrivée${pl(ta)} aujourd'hui`)
              if (td > 0) parts.push(`${td} départ${pl(td)} aujourd'hui`)
              if (actionsCount > 0) parts.push(`${actionsCount} action${pl(actionsCount)} à traiter`)
              return parts.join(' · ')
            }
            if (actionsCount > 0) {
              return `${actionsCount} action${pl(actionsCount)} à traiter${weekArrivals.length > 0 ? ` · ${weekArrivals.length} arrivée${pl(weekArrivals.length)} cette semaine` : ''}`
            }
            if (weekArrivals.length > 0) return `Aucune arrivée aujourd'hui · ${weekArrivals.length} prévue${pl(weekArrivals.length)} cette semaine`
            if (ac > 0) return `${ac} séjour${pl(ac)} en cours. Tout est en ordre.`
            return 'Aucun séjour prévu cette semaine. Profite de ce calme pour préparer la suite.'
          })()

  // « Ton prochain pas » et état de la journée (Accueil du 30/11/2026)
  const hero = nextStep(setupSteps, {
    calendarSkipped,
    formation: formationInProgressData
      ? { title: formationInProgressData.title, href: `/dashboard/formations/${formationInProgressData.slug}`, completed: formationInProgressData.completedCount, total: formationInProgressData.lessonsCount }
      : null,
    joinedGroups: joinedCount,
  })
  const hasToday = !isNewHost && (todayArrivalItems.length + todayDepartureItems.length + (todayMenageItems?.length ?? 0) + todayActions.filter(a => a.count > 0).length) > 0

  // Accueil du 05/12/2026 : prochaine arrivée, mois en toutes lettres, formation mise en avant
  const nextArrival = occupations
    .filter(o => o.date_arrivee >= today)
    .sort((a, b) => a.date_arrivee.localeCompare(b.date_arrivee))[0] ?? null
  const monthLabel = (() => {
    const m = new Date(`${monthPfx}-15T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', timeZone: 'Europe/Paris' })
    return /^[aeiouyh]/i.test(m) ? `d'${m}` : `de ${m}`
  })()
  const publishedFormations = await getCachedPublishedFormations().catch(() => [] as CachedFormation[])
  const featured: FeaturedFormationData | null = (() => {
    if (formationInProgressData) {
      const meta = publishedFormations.find(f => f.slug === formationInProgressData.slug)
      return {
        slug: formationInProgressData.slug, title: formationInProgressData.title,
        level: meta?.level ?? null, duration: meta?.duration ?? null,
        completed: formationInProgressData.completedCount, total: formationInProgressData.lessonsCount ?? meta?.lessons_count ?? null,
        inProgress: true,
      }
    }
    const started = new Set(ufLearn.map(uf => (Array.isArray(uf.formations) ? uf.formations[0] : uf.formations)?.slug).filter(Boolean))
    const next = pickFormations(publishedFormations.filter(f => !started.has(f.slug)))[0]
    return next ? { slug: next.slug, title: next.title, level: next.level, duration: next.duration, completed: 0, total: next.lessons_count, inProgress: false } : null
  })()

  return (
    <>
      <div style={s.page} className="dash-page">
        <InlineStyle css={HOME_MOBILE_CSS} />

        {/* ── Visite guidée : 1ère visite uniquement (DB + localStorage) */}
        <OnboardingTour
          userId={userId}
          initiallyDone={completedSteps.includes('tour:home')}
        />

        {/* ── Accueil du 05/12/2026 (maquette v3 validée par Jason : « C'est
              parfait ! on retrouve une cohérence ») : bonjour et 3 cases
              (prochaine arrivée, revenus du mois, messageries), Aujourd'hui sur
              toute la largeur, puis 3 blocs à bandeau (formation, voyageurs,
              pro) et les actualités. Le prochain pas en haut ne reste que pour
              les étapes de démarrage pas encore faites. */}
        <section className="jm-block" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <header style={s.hello}>
          <div style={{ minWidth: 0 }}>
            <h1 style={s.helloTitle}>{getGreeting()}{firstName ? <>, <em style={{ color: 'var(--accent-text)' }}>{firstName}</em></> : null}</h1>
            <p style={s.helloSub}>{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}</p>
          </div>
        </header>

        {hero.kind === 'setup' && (
        <div style={s.hero} aria-label="Ton prochain pas">
          <div style={{ minWidth: 0 }}>
            <span style={s.heroKicker}>Ton prochain pas{hero.duration ? ` · ${hero.duration}` : ''}</span>
            <h2 style={s.heroTitle}>{hero.title}</h2>
            <p style={s.heroDesc}>{hero.desc}</p>
            {hero.kind === 'setup' && (
              <div style={s.heroPath} aria-label={`${hero.done} étape${pl(hero.done)} sur ${hero.total}`}>
                {Array.from({ length: hero.total }, (_, i) => (
                  <i key={i} style={{ ...s.heroSeg, background: i < hero.done ? 'var(--accent-text)' : 'var(--line-soft)' }} />
                ))}
                <span style={s.heroPathTxt}>{hero.done} étape{pl(hero.done)} sur {hero.total}</span>
              </div>
            )}
          </div>
          <div style={s.heroActions}>
            <Link href={hero.href} prefetch={false} style={s.heroCta}>{hero.ctaLabel} <ArrowRight size={14} weight="bold" /></Link>
            {hero.skippable && <SkipStepButton stepKey={SKIP_CALENDAR_KEY} />}
          </div>
        </div>
        )}

        <div className="home-kpis">
          <Link href="/dashboard/calendrier" prefetch={false} style={s.kp}>
            <span style={s.kpK}>Prochaine arrivée</span>
            <span style={s.kpV}>{nextArrival ? relDate(nextArrival.date_arrivee) : 'Aucune'}</span>
            <span style={s.kpS}>{nextArrival ? [nextArrival.label, nextArrival.logement_nom].filter((x, i, a) => x && a.indexOf(x) === i).join(', ') : 'Pas de réservation à venir'}</span>
          </Link>
          <Link href="/dashboard/finances" prefetch={false} style={s.kp}>
            <span style={s.kpK}>Revenus {monthLabel}</span>
            <span style={s.kpV}>{fmtEur(revenusThisMois)}</span>
            <span style={s.kpS}>
              {ecartMois !== null
                ? <><b style={{ color: ecartMois >= 0 ? 'var(--accent-text)' : '#B42318' }}>{ecartMois >= 0 ? '+' : ''}{ecartMois} %</b> sur la même période</>
                : 'Airbnb, Booking et direct'}
            </span>
          </Link>
          <MesPlateformesWidget
            variant="kpi"
            initialData={{
              inbox_airbnb_url:  platformLinksRaw?.inbox_airbnb_url  ?? null,
              inbox_booking_url: platformLinksRaw?.inbox_booking_url ?? null,
              inbox_vrbo_url:    platformLinksRaw?.inbox_vrbo_url    ?? null,
              inbox_abritel_url: platformLinksRaw?.inbox_abritel_url ?? null,
              inbox_driing_url:  platformLinksRaw?.inbox_driing_url  ?? null,
              inbox_gmb_url:     platformLinksRaw?.inbox_gmb_url     ?? null,
              custom_platform_links: platformLinksRaw?.custom_platform_links ?? [],
            }}
          />
        </div>
        </section>

        {/* Aujourd'hui sur toute la largeur : à faire à gauche, 14 jours à droite */}
        {/* Blocs séparés (05/12/2026, Jason : « essaye de faire plusieurs blocs ») :
            Aujourd'hui et déclarations à gauche ; à droite les 14 prochains
            jours puis la question de révision mise en avant. */}
        <div className="home-today">
          <div className="jm-block jm-flat home-t-today"><div className="jm-secs">
            {/* Aujourd'hui : la journée, ou une ligne calme s'il n'y a rien */}
            {hasToday ? (
              <TodayBoard
                arrivals={todayArrivalItems}
                departures={todayDepartureItems}
                menages={todayMenageItems}
                actions={todayActions}
              />
            ) : (
              <section aria-label="Aujourd'hui">
                <div style={cardHead}><h2 style={cardTitle}>Aujourd&apos;hui</h2></div>
                <div style={{ ...rowFirst, color: 'var(--text-3)' }}>
                  <CalendarBlank size={18} style={{ flexShrink: 0 }} />
                  <span style={rowMain}>
                    <span style={{ ...rowLabel, color: 'var(--text-2)', fontWeight: 500 }}>Rien de prévu aujourd&apos;hui</span>
                    <span style={rowSub}>Tes arrivées, départs et ménages s&apos;afficheront ici.</span>
                  </span>
                </div>
              </section>
            )}
            {/* Déclarations voyageurs obligatoires (SIBA, fiche police…) */}
            <DeclarationsWidget declarations={(pendingDeclarations ?? []).slice(0, 5)} />
          </div></div>
          {/* Révision des formations : questions répondues il y a 7 jours (rien
              sinon). À droite sous les 14 jours (ordinateur), juste après
              Aujourd'hui (téléphone) : Jason, 05/12/2026 */}
          <div className="home-rev"><Suspense fallback={null}><RevisionCard userId={userId} /></Suspense></div>
          <div className="jm-block jm-flat home-t-next"><div className="jm-secs">
            {/* Les 14 prochains jours : ordinateur seulement, et seulement s'il y a quelque chose */}
            {upcomingEvents.length > 0 ? (
              <section aria-label="Les 14 prochains jours">
                <div style={cardHead}>
                  <h2 style={cardTitle}>Les 14 prochains jours</h2>
                  <Link href="/dashboard/calendrier" style={cardLink}>Calendrier</Link>
                </div>
                {upcomingEvents.map((e, i) => {
                  const c = e.contract
                  const o = e.occ
                  const isArr = e.type === 'arrival'
                  const traveler = c
                    ? [c.locataire_prenom, c.locataire_nom].filter(Boolean).join(' ')
                    : (o.source === 'sejour' || o.source === 'ical' ? o.label : '')
                  const logementLabel = c?.logement_nom ?? o.logement_nom ?? (o.source === 'ical' ? 'Synchro plateforme' : 'Logement')
                  return (
                    <Link key={`${o.id}_${e.type}_${i}`} href="/dashboard/calendrier" style={i === 0 ? rowFirst : row}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: isArr ? 'var(--accent-text)' : '#B7791F' }} />
                      <span style={{ width: 86, flexShrink: 0, fontSize: 13, color: 'var(--text-3)' }}>{relDate(e.date)}</span>
                      <span style={rowMain}>
                        <span style={rowLabel}>{logementLabel}</span>
                        <span style={rowSub}>{isArr ? 'Arrivée' : 'Départ'}{traveler ? ` · ${traveler}` : ''}</span>
                      </span>
                    </Link>
                  )
                })}
              </section>
            ) : (
              <section aria-label="Les 14 prochains jours">
                <div style={cardHead}>
                  <h2 style={cardTitle}>Les 14 prochains jours</h2>
                  <Link href="/dashboard/calendrier" style={cardLink}>Calendrier</Link>
                </div>
                <div style={{ ...rowFirst, color: 'var(--text-3)' }}>
                  <CalendarBlank size={18} style={{ flexShrink: 0 }} />
                  <span style={rowMain}><span style={{ ...rowLabel, color: 'var(--text-2)', fontWeight: 500 }}>Rien de prévu pour l&apos;instant</span></span>
                </div>
              </section>
            )}
          </div></div>
        </div>

        {/* Trois blocs à bandeau, même hauteur */}
        <div className="home-row3">
          {featured && <div className="jm-block"><FeaturedFormation f={featured} /></div>}
          <div className="jm-block"><TravelersCard joined={joinedCount} names={joinedGroups.map(g => String(g.name ?? '')).filter(Boolean)} /></div>
          <div className="jm-block"><ProCard /></div>
        </div>

        {/* Actualités en cartes : les 3 premières du fil (épinglées puis plus récentes) */}
        {latestNews.length > 0 && (
          <div className="jm-block">
            <NewsCards news={latestNews} lastSeen={lastSeenNews} />
          </div>
        )}

        {/* Demande d'avis Google : une ligne discrète en bas, une fois, dès
            qu'un contrat est signé (29/11/2026, Jason : « super moche ») */}
        {(contracts ?? []).some((c: { statut?: string }) => c.statut === 'signe') && <ReviewPrompt />}

      </div>
    </>
  )
}

// Accueil allégé (29/11/2026) : deux colonnes au-delà de 1100 px, chiffres
// en 4 cartes (2 par ligne sur téléphone) ; .home-d = ordinateur seulement.
const HOME_MOBILE_CSS = `
.home-kpis { display: grid; gap: 10px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
@media (max-width: 900px) { .home-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } .home-kpis > :last-child { grid-column: 1 / -1; } }
.home-today { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); grid-template-areas: "today" "rev" "next"; align-items: start; }
.home-t-today { grid-area: today; }
.home-t-next { grid-area: next; }
.home-rev { grid-area: rev; min-width: 0; }
.home-rev:empty { display: none; }
.home-rev .jm-card { background: linear-gradient(180deg, var(--accent-bg), var(--panel-bg) 70%) !important; border: 1px solid var(--accent-border) !important; border-radius: 18px !important; padding: 24px !important; box-shadow: 0 1px 2px rgba(0, 0, 0, .04), 0 8px 24px rgba(0, 0, 0, .05); }
@media (max-width: 768px) { .home-rev .jm-card { padding: 16px !important; border-radius: 16px !important; } }
@media (min-width: 1000px) { .home-today { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); grid-template-areas: "today next" "today rev"; grid-template-rows: auto 1fr; } }
.home-row3 { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 900px) { .home-row3 { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); } }
`

// ── Styles ────────────────────────────────────────────────────────────────────

const s: Record<string, React.CSSProperties> = {
  page: { padding: '20px var(--dash-page-px) 48px', width: '100%', display: 'flex', flexDirection: 'column', gap: 10 },
  hello: { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
  kp: { display: 'flex', flexDirection: 'column', gap: 2, padding: '12px 16px', borderRadius: 12, background: 'var(--tile-bg)', border: '1px solid var(--line-soft)', textDecoration: 'none', color: 'inherit', minWidth: 0 },
  kpK: { fontSize: 12, color: 'var(--text-3)' },
  kpV: { fontFamily: 'var(--font-fraunces), serif', fontSize: 22, lineHeight: 1.2, color: 'var(--text)' },
  kpS: { fontSize: 12, color: 'var(--text-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  helloTitle: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(26px, 3vw, 32px)', lineHeight: 1.1, margin: 0, color: 'var(--text)' },
  helloSub: { margin: '6px 0 0', fontSize: 14, color: 'var(--text-3)', lineHeight: 1.45 },
  helloCta: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 16px', borderRadius: 'var(--inner-radius)', background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 600, fontSize: 14, textDecoration: 'none', whiteSpace: 'nowrap' },
  hero: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '18px 28px', padding: '20px 22px', borderRadius: 14, background: 'var(--accent-bg)' },
  heroKicker: { fontSize: 11.5, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--accent-text)' },
  heroTitle: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(22px, 2.4vw, 26px)', lineHeight: 1.15, margin: '6px 0', color: 'var(--text)', textWrap: 'balance' } as React.CSSProperties,
  heroDesc: { margin: 0, fontSize: 14, color: 'var(--text-2)', lineHeight: 1.5, maxWidth: '58ch' },
  heroPath: { display: 'flex', alignItems: 'center', gap: 6, marginTop: 14, maxWidth: 420 },
  heroSeg: { display: 'block', flex: 1, height: 6, borderRadius: 3 },
  heroPathTxt: { fontSize: 12, color: 'var(--text-3)', marginLeft: 6, whiteSpace: 'nowrap' },
  heroActions: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6 },
  heroCta: { display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 18px', borderRadius: 'var(--inner-radius)', background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 700, fontSize: 14, textDecoration: 'none', whiteSpace: 'nowrap' },
  cols:    { display: 'grid', alignItems: 'start' },
}

// Formations proposées à un nouvel inscrit (05/12/2026) : prix, annonce,
// voyageurs, dans cet ordre ; celles qui manquent sont remplacées par les
// premières publiées.
const STARTER_TAGS: Record<string, string> = {
  'mettre-le-bon-prix-lcd': 'Pour démarrer',
  'optimiser-annonce-airbnb': 'Ton annonce',
  'securiser-reservations-eviter-mauvais-voyageurs': 'Tes voyageurs',
}
const STARTER_SLUGS = Object.keys(STARTER_TAGS)
function pickFormations(all: CachedFormation[]) {
  const chosen = STARTER_SLUGS.map(slug => all.find(f => f.slug === slug)).filter((f): f is CachedFormation => !!f)
  for (const f of all) { if (chosen.length >= 3) break; if (!chosen.includes(f)) chosen.push(f) }
  return chosen.slice(0, 3)
}
