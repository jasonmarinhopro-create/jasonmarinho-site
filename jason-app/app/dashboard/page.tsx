import { Suspense } from 'react'
import { getProfile } from '@/lib/queries/profile'
import { forAudience } from '@/lib/actualites/audience'
import { reunirSujets } from '@/lib/actualites/journal'
import { getUserSpaces } from '@/lib/queries/spaces'
import { redirect } from 'next/navigation'
import { perfTimer } from '@/lib/perf/server-timing'
import { createClient } from '@/lib/supabase/server'
// ChezNousWidget retiré Étape 7 (déplacé vers /dashboard/entre-hotes)
import { loadHostMenageSlots, buildHostMenageSlots, menageKey } from '@/lib/menage/host-slots'
import { loadHomeState } from '@/lib/home/home-state'
import { loadMessagesData } from '@/lib/messages/load'
import { ligneAccueil, messagesDus } from '@/lib/messages/rappels'
import { contractTodos } from '@/lib/contracts/todo'
import ReviewPrompt from './ReviewPrompt'
import RevisionCard from '@/components/formations/RevisionCard'
import { buildRevenueLines, totaux as finTotaux, buildOccupation, occupationMensuelle, canalOf as financeCanal, normName } from '@/lib/finances/engine'
import FindGuests from './FindGuests'
import type { VoyageurOption } from './logements/[id]/QuickSejourModal'
import { weekRows, weekDays, levelFor, barHeights, nextIncome, type StayCanal } from '@/lib/home/host-hub'
import { HostHub, NewHostHub, type HubFormation, type HubTodo, type HubMonth } from './HostHub'
import OnboardingTour from './OnboardingTour'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { getActiveProperty } from '@/lib/queries/active-property'
import { eventIsFor, feedsInScope, importAlreadyEntered, inScope, scopeOf } from '@/lib/logements/scope'
import LogementChip from '@/components/logements/LogementChip'
import { parisToday } from '@/lib/stripe/deposit-window'
import { samePeriodLastMonth, pctChange } from '@/lib/finances/month-compare'
import { getCachedCommunityGroups, getCachedPublishedActualites, getCachedPublishedFormations, type CachedFormation } from '@/lib/queries/cache'
import { groupsFor } from '@/lib/pros/groupes-clients'
// CategoryId retiré (utilisé uniquement par ChezNousWidget, désormais dans /entre-hotes)

function getGreeting() {
  const h = parseInt(new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', hour12: false, timeZone: 'Europe/Paris' }).format(new Date()))
  return h >= 18 || h < 5 ? 'Bonsoir' : 'Bonjour'
}

type TodayItem = { key: string; label: string; sub?: string | null; done?: boolean }
type TodayAction = { key: 'signer' | 'loyer' | 'caution' | 'declarations'; count: number; href: string; names: string[] }

// Canal d'un séjour saisi pour la semaine en lignes (même lecture que Mes finances)
function canalOf(p: string | null | undefined): StayCanal {
  const c = financeCanal(p)
  return c === 'driing' ? 'direct' : c === 'vrbo' ? 'autre' : c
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
  const in14     = addDays(today, 14)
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

  // Logement choisi dans le menu (null = tous)
  const active = await getActiveProperty()
  const scope = scopeOf(active)
  const multi = active.allProperties.length > 1
  const noms = active.allProperties.map(p => p.nom)
  const slotIn = (m: { logementId: string | null; logementName: string }) => !scope || eventIsFor({ title: m.logementName, logement_id: m.logementId }, scope, noms)

  // Messages aux voyageurs pas encore envoyés (ligne « À faire »)
  const messagesPromise = userId ? loadMessagesData(supabase, userId, today, scope).catch(() => null) : Promise.resolve(null)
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

  const geresPromise = Promise.resolve(supabase.from('logements').select('id, nom').eq('user_id', userId).eq('gere_conciergerie', true))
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
      .select('id, logement_id, logement_nom, date_arrivee, date_depart, statut, checklist_status, montant_loyer, stripe_payment_status, stripe_payment_enabled, stripe_deposit_status, locataire_prenom, locataire_nom, sejour_id')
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

  const { data: contractsAll }    = pick<{ data: any[] | null }>(0, { data: [] })
  const { data: logementsAll }    = pick<{ data: Array<{
    id?: string; nom: string | null; ical_airbnb: string | null; ical_booking: string | null; ical_vrbo: string | null; ical_autre: string | null
    prix_airbnb_nuit: number | null; prix_booking_nuit: number | null; prix_direct_nuit: number | null
  }> | null }>(1, { data: [] })
  const allCachedNews             = reunirSujets(forAudience(pick<any[]>(2, []), 'hote'))
  const { data: entriesAll }      = pick<{ data: any[] | null }>(3, { data: [] })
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
  const { data: declarationsAll } = pick<{ data: Array<{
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

  // Le logement choisi filtre contrats, revenus, déclarations ; les séjours et
  // réservations importées le sont plus bas, une fois la liste unifiée faite.
  const mineC = (c: { logement_id?: string | null; logement_nom: string | null }) => inScope(scope, { logement_id: c.logement_id, nom: c.logement_nom })
  const contracts = (contractsAll ?? []).filter(mineC)
  const entriesYearAll = (entriesAll ?? []).filter(mineC)
  const pendingDeclarations = (declarationsAll ?? []).filter(d => inScope(scope, { nom: d.logement_nom }))

  // Valeurs déduites des lectures fusionnées (mêmes règles qu'avant)
  const logCount = (logementsAll ?? []).length
  const pricingCount = (logementsAll ?? []).filter(l => l.prix_airbnb_nuit != null || l.prix_booking_nuit != null || l.prix_direct_nuit != null).length
  const logementsIcal = logementsAll
  const icalFeedCount = (icalFeedsRaw ?? []).length
  const platformLinksRaw = profileExtraRaw
  const icalTokenRow = profileExtraRaw ? { ical_token: profileExtraRaw.ical_token } : null
  const caStart = `${prevMPfx < `${yearPfx}-01` ? prevMPfx : yearPfx + '-01'}-01`
  const sejoursYearRaw = (sejoursAll ?? []).filter(s => Number(s.montant) > 0 && s.date_arrivee >= caStart && inScope(scope, { nom: s.logement }))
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
    totalLessonsDone < 30 ? { label: 'Praticien', color: 'var(--ton-vert)' } :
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
    canal: StayCanal
    contract?: typeof allC[0]
  }
  const dedupKey = (date: string | null | undefined, log: string | null | undefined) =>
    `${(date ?? '').trim()}|${(log ?? '').trim().toLowerCase()}`
  const seenOcc = new Set<string>()
  // Arrivées déjà saisies (contrat ou séjour) : la réservation importée du même
  // logement, le même jour, n'est que leur miroir Airbnb/Booking. Un autre
  // logement qui reçoit ce jour-là reste affiché (23/12/2026).
  const entered: Array<{ date: string; logement: string | null }> = []
  const logementNoms = (logementsAll ?? []).map(l => l.nom)

  const allOccupations: Occ[] = []
  for (const c of contractsAll ?? []) {
    if (!c.date_arrivee) continue
    const k = dedupKey(c.date_arrivee, c.logement_nom)
    if (seenOcc.has(k)) continue
    seenOcc.add(k)
    entered.push({ date: c.date_arrivee, logement: c.logement_nom })
    allOccupations.push({
      id: `contract-${c.id}`,
      source: 'contract',
      date_arrivee: c.date_arrivee,
      date_depart: c.date_depart ?? null,
      logement_nom: c.logement_nom,
      label: `${c.locataire_prenom ?? ''} ${c.locataire_nom ?? ''}`.trim() || (c.logement_nom ?? 'Réservation'),
      canal: 'direct',
      contract: c,
    })
  }
  for (const s of (sejoursForArrivals ?? [])) {
    if (!s.date_arrivee || !s.date_depart) continue
    const k = dedupKey(s.date_arrivee, s.logement)
    if (seenOcc.has(k)) continue
    seenOcc.add(k)
    entered.push({ date: s.date_arrivee, logement: s.logement })
    const v = Array.isArray(s.voyageurs) ? s.voyageurs[0] : s.voyageurs
    const vName = v ? `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() : ''
    allOccupations.push({
      id: `sejour-${s.id}`,
      source: 'sejour',
      date_arrivee: s.date_arrivee,
      date_depart: s.date_depart,
      logement_nom: s.logement,
      label: vName || s.logement || 'Séjour',
      canal: canalOf(s.contrat_plateforme),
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
    if (importAlreadyEntered({ date: r.dateArrivee, logement: r.logementName }, entered, logementNoms)) continue
    const k = dedupKey(r.dateArrivee, `${r.logementName ?? ''}|${r.label}`)
    if (seenOcc.has(k)) continue
    seenOcc.add(k)
    allOccupations.push({
      id: `ical-${r.id}`,
      source: 'ical',
      date_arrivee: r.dateArrivee,
      date_depart: r.dateDepart,
      logement_nom: r.logementName,
      label: r.label,
      canal: r.platform === 'airbnb' ? 'airbnb' : r.platform === 'booking' ? 'booking' : 'autre',
    })
  }

  const occupations = allOccupations.filter(o => inScope(scope, { logement_id: o.contract?.logement_id, nom: o.logement_nom }))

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

  // ── KPIs financiers : même moteur que Mes finances (lib/finances/engine.ts).
  // Un séjour compte à sa date d'arrivée, revenus = arrivées jusqu'à
  // aujourd'hui, cautions exclues, séjour lié à un contrat signé compté une
  // fois. Avant (sept. 2026), l'accueil avait ses propres règles (contrats
  // comptés seulement une fois payés, cautions incluses) : ses montants ne
  // correspondaient pas à ceux de Mes finances.
  // Logements gérés pour un propriétaire : leur argent n'est pas celui de l'hôte (25/12/2026)
  const geres = (await geresPromise).data ?? []
  const finLines = buildRevenueLines({
    sejours: (sejoursYearRaw ?? []) as any[],
    contracts: allC as any[],
    entries: (entriesYearAll ?? []) as any[],
    today,
  }).filter(l => !geres.some(g => g.id === l.logementId || normName(g.nom) === normName(l.logementNom)))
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

  // ── Revenu prévisionnel : résas confirmées à venir, peu importe le statut
  // de paiement (le KPI "à attendre/encaisser dans les semaines/mois"). Couvre
  // les contracts saisis + les séjours du carnet voyageurs avec un montant.
  // Les résas iCal pures (Airbnb sans contrat) ne sont pas comptées car on
  // n'a pas l'info financière — elles restent visibles dans "Prochaines
  // arrivées" plus bas.
  const revenuPrevisionnel = finLines
    .filter(l => !l.horsRevenus && l.date > today)
    .reduce((acc, l) => acc + l.brut, 0)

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
  // Nouvel hôte (ni logement ni réservation) : la checklist de démarrage suffit,
  // pas de colonnes de zéros (« Aucune arrivée », « 0 € », « Calendrier serein »).
  const isNewHost = !hasLogement && allOccupations.length === 0
  timer.mark('requêtes')
  const menageToday = await menageTodayPromise
  timer.mark('ménages du jour')
  const mess = await messagesPromise
  const messTodo = mess?.tablesReady ? ligneAccueil(messagesDus(mess, today), mess.textes, today) : null
  timer.mark('messages')
  timer.done()
  const todayMenageItems: TodayItem[] | null = menageToday
    ? (() => {
        const [slots, { data: comps }, { data: doneEv }] = menageToday
        const doneKeys = new Set((comps ?? []).map(c => menageKey(c.date, c.logement_nom)))
        return slots.filter(slotIn).map(sl => {
          const done = doneKeys.has(menageKey(sl.date, sl.logementName))
            || (doneEv ?? []).some(e => eventIsFor(e, { id: sl.logementId, nom: sl.logementName }, noms))
          return { key: sl.id, label: sl.logementName, sub: `${sl.startTime}${sl.sameDay ? ' · arrivée le jour même' : ''}`, done }
        })
      })()
    : null

  const cTodos = contractTodos(allC.map(c => ({ ...c, date_arrivee: c.date_arrivee ?? null, date_depart: c.date_depart ?? null })), today)
  // Tous les logements affichés : le nom du logement suit celui du voyageur
  const chez = (nom: string | null | undefined) => (multi && !scope && nom ? ` (${nom})` : '')
  const guest = (c: { locataire_prenom?: string | null; locataire_nom?: string | null; logement_nom?: string | null }) =>
    ([c.locataire_prenom, c.locataire_nom].filter(Boolean).join(' ') || 'Locataire') + chez(c.logement_nom)
  const todayActions: TodayAction[] = [
    // À signer : seulement si l'arrivée approche (14 jours), sinon ce n'est pas « aujourd'hui »
    { key: 'signer', href: '/dashboard/contrats', ...(() => {
      const l = cTodos.aSigner.filter(c => !c.date_arrivee || c.date_arrivee <= in14)
      return { count: l.length, names: l.map(guest) }
    })() },
    { key: 'loyer', href: '/dashboard/contrats', count: cTodos.loyerEnAttente.length, names: cTodos.loyerEnAttente.map(guest) },
    { key: 'caution', href: '/dashboard/contrats', count: cTodos.cautionALiberer.length + cTodos.cautionExpiree.length, names: [...cTodos.cautionALiberer, ...cTodos.cautionExpiree].map(guest) },
    { key: 'declarations', href: '/dashboard/voyageurs/declarations', count: (pendingDeclarations ?? []).length, names: pendingDeclarations.map(d => d.voyageur_nom + chez(d.logement_nom)) },
  ]

  const inboxData = {
    inbox_airbnb_url:  platformLinksRaw?.inbox_airbnb_url  ?? null,
    inbox_booking_url: platformLinksRaw?.inbox_booking_url ?? null,
    inbox_vrbo_url:    platformLinksRaw?.inbox_vrbo_url    ?? null,
    inbox_abritel_url: platformLinksRaw?.inbox_abritel_url ?? null,
    inbox_driing_url:  platformLinksRaw?.inbox_driing_url  ?? null,
    inbox_gmb_url:     platformLinksRaw?.inbox_gmb_url     ?? null,
    custom_platform_links: platformLinksRaw?.custom_platform_links ?? [],
  }
  const dateRaw = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
  const dateLabel = dateRaw.charAt(0).toUpperCase() + dateRaw.slice(1)
  const level = levelFor(totalLessonsDone)
  const publishedFormations = await getCachedPublishedFormations().catch(() => [] as CachedFormation[])
  const startedSlugs = new Set(ufLearn.map(uf => (Array.isArray(uf.formations) ? uf.formations[0] : uf.formations)?.slug).filter(Boolean))
  const toHub = (f: CachedFormation): HubFormation => ({ slug: f.slug, title: f.title, duration: f.duration ?? null, completed: 0, total: f.lessons_count ?? null, inProgress: false })
  const notStarted = pickFormations(publishedFormations.filter(f => !startedSlugs.has(f.slug))).map(toHub)
  const days7 = weekDays(today)

  // Nouvel inscrit sans logement ni réservation : Accueil en grille « compte
  // tout neuf » (22/12/2026), chaque carte propose une action, aucun zéro.
  if (isNewHost) {
    return (
      <div style={s.page} className="dash-page">
        <OnboardingTour userId={userId} initiallyDone={completedSteps.includes('tour:home')} autoStart={false} />
        <NewHostHub
          greeting={getGreeting()} firstName={firstName} dateLabel={dateLabel} inbox={inboxData}
          steps={[
            { label: 'Ajouter mon logement', hint: '2 minutes', href: '/dashboard/logements', done: hasLogement },
            { label: 'Connecter mon calendrier Airbnb ou Booking', hint: '2 minutes', href: '/dashboard/logements', done: icalFeedCount > 0 },
            { label: 'Installer l\u2019app sur mon téléphone', hint: '1 minute', href: '/dashboard/aide', done: completedSteps.includes('install_app') },
          ]}
          starter={notStarted} level={level}
          days={days7} today={today}
          groupsCount={communityGroups.length}
          news={latestNews} lastSeen={lastSeenNews}
        />
      </div>
    )
  }

  // ── Accueil en grille (maquette 4 validée par Jason le 22/12/2026) ──────
  const nextArrival = occupations
    .filter(o => o.date_arrivee > today)
    .sort((a, b) => a.date_arrivee.localeCompare(b.date_arrivee))[0] ?? null
  const live = (() => {
    const at = (o: Occ) => o.logement_nom && o.logement_nom !== o.label ? <> au <em>{o.logement_nom}</em></> : null
    if (todayArrivals.length > 0) {
      const o = todayArrivals[0]
      const more = todayArrivals.length - 1
      return <>Aujourd&apos;hui : <b>{o.label}</b> arrive{at(o)}{more > 0 ? ` et ${more} autre${pl(more)}` : ''}</>
    }
    if (todayDepartures.length > 0) {
      const o = todayDepartures[0]
      return <>Aujourd&apos;hui : départ de <b>{o.label}</b>{at(o)}{todayDepartures.length > 1 ? ` et ${todayDepartures.length - 1} autre${pl(todayDepartures.length - 1)}` : ''}</>
    }
    if (activeStays.length > 0) return <>{activeStays.length} séjour{pl(activeStays.length)} en cours, tout est en ordre</>
    if (nextArrival) return <>Prochaine arrivée : <b>{nextArrival.label}</b>{multi && !scope && nextArrival.logement_nom !== nextArrival.label ? <> au {nextArrival.logement_nom}</> : null}, <em>{relDate(nextArrival.date_arrivee).toLowerCase()}</em></>
    return <>Aucune arrivée prévue pour l&apos;instant</>
  })()

  // À faire : seulement ce qui attend vraiment (contrats, loyers, cautions,
  // déclarations, ménages du jour pas encore faits). Vide = la carte disparaît.
  const TODO_TXT: Record<string, { label: string; cta: string }> = {
    signer: { label: 'Contrat à faire signer', cta: 'Envoyer' },
    loyer: { label: 'Loyer en attente', cta: 'Relancer' },
    caution: { label: 'Caution à libérer', cta: 'Libérer' },
    declarations: { label: 'Déclaration voyageur à faire', cta: 'Remplir' },
  }
  const allTodos: HubTodo[] = [
    ...(messTodo ? [{ key: 'message', label: messTodo.label, sub: messTodo.sub, href: '/dashboard/gabarits', cta: 'Envoyer', urgent: true }] : []),
    ...todayActions.filter(a => a.count > 0).map(a => ({
      key: a.key, label: a.count > 1 ? `${TODO_TXT[a.key].label} (${a.count})` : TODO_TXT[a.key].label,
      sub: a.names.slice(0, 2).join(', ') + (a.names.length > 2 ? ` et ${a.names.length - 2} autre${pl(a.names.length - 2)}` : ''),
      href: a.href, cta: TODO_TXT[a.key].cta, urgent: a.key === 'signer' || a.key === 'declarations',
    })),
    ...(todayMenageItems ?? []).filter(m => !m.done).map(m => ({
      key: `menage:${m.key}`, label: `Ménage aujourd'hui : ${m.label}`, sub: m.sub ? `à ${String(m.sub).replace(':', ' h ')}` : 'à planifier',
      href: '/dashboard/calendrier/menage', cta: 'Voir',
    })),
  ]
  const todos = allTodos.slice(0, 3)

  // Semaine en lignes : séjours de toutes les sources + ménages calculés
  const in6 = addDays(today, 6)
  const weekMenageSlots = (home
    ? buildHostMenageSlots({ contracts: home.contracts, sejours: home.sejours, logements: home.logements, icalFeeds: home.ical_feeds, icalEvents: home.ical_events, manualEvents: home.menage_events }, today, in6)
    : await loadHostMenageSlots(supabase, userId, today, in6).catch(() => [])).filter(slotIn)
  const doneToday = new Set((todayMenageItems ?? []).filter(m => m.done).map(m => m.label.trim().toLowerCase()))
  const hubStays = occupations.map(o => ({ id: o.id, logement: o.logement_nom, arrivee: o.date_arrivee, depart: o.date_depart, label: o.label, canal: o.canal }))
  // Voyageurs connus, pour ajouter une réservation depuis la semaine
  const { data: voyageursRaw } = await supabase.from('voyageurs').select('id, prenom, nom, email, telephone').eq('user_id', userId).order('prenom')
  const quickVoyageurs = (voyageursRaw ?? []) as VoyageurOption[]
  const week = weekRows(
    hubStays,
    scope ? [scope.nom] : (logementsAll ?? []).map(l => l.nom ?? '').filter(Boolean),
    weekMenageSlots.map(m => ({ date: m.date, logement: m.logementName, time: m.startTime ?? '', done: m.date === today && doneToday.has(m.logementName.trim().toLowerCase()) })),
    today,
  )
  const weekEmpty = week.rows.every(r => r.bars.length === 0 && r.menages.length === 0)

  // Formation : celle en cours, sinon la prochaine conseillée
  const formation: HubFormation | null = (() => {
    if (formationInProgressData) {
      const meta = publishedFormations.find(f => f.slug === formationInProgressData.slug)
      return {
        slug: formationInProgressData.slug, title: formationInProgressData.title, duration: meta?.duration ?? null,
        completed: formationInProgressData.completedCount, total: formationInProgressData.lessonsCount ?? meta?.lessons_count ?? null, inProgress: true,
      }
    }
    return notStarted[0] ?? null
  })()
  const suggestions = notStarted.filter(f => f.slug !== formation?.slug).slice(0, 2)

  // Finances : revenus encaissés mois par mois (même moteur que Mes finances)
  const MONTHS_FULL = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
  const MONTHS_SHORT = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc']
  const monthVals = MONTHS_FULL.map((_, m) => {
    const ym = `${yearPfx}-${String(m + 1).padStart(2, '0')}`
    const t = finTotaux(finLines, [], [], `${ym}-01`, monthEnd(ym), today)
    return { ym, value: t.revenus, upcoming: t.aVenir }
  })
  const heights = barHeights(monthVals.map(v => Math.max(v.value, v.upcoming)))
  const months: HubMonth[] = monthVals.map((v, m) => ({
    label: MONTHS_SHORT[m], full: MONTHS_FULL[m], value: v.value, upcoming: v.upcoming, height: heights[m],
    current: v.ym === monthPfx, future: v.ym > monthPfx,
  }))
  const best = monthVals.reduce((acc, v, m) => (v.value > (acc?.v ?? 0) ? { m, v: v.value } : acc), null as null | { m: number; v: number })

  const occStays = buildOccupation(finLines, icalResas.filter(r => inScope(scope, { nom: r.logementName })))
  const occupationMois = occupationMensuelle(occStays, [monthPfx], scope ? 1 : Math.max(1, logCount), today)[0]?.occupation ?? null
  const prevMonthName = new Date(`${prevMPfx}-15T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' })
  const upcomingLines = finLines.filter(l => !l.horsRevenus && l.date > today)

  return (
    <div style={s.page} className="dash-page">
      <OnboardingTour userId={userId} initiallyDone={completedSteps.includes('tour:home')} />
      <HostHub
        greeting={getGreeting()} firstName={firstName} dateLabel={dateLabel} live={live}
        inbox={inboxData}
        encaisse={revenusThisMois} ecartMois={ecartMois} monthName={prevMonthName} nextIncome={nextIncome(finLines, today)}
        aVenir={revenuPrevisionnel} aVenirCount={Math.max(upcomingLines.filter(l => l.kind !== 'saisie').length, upcomingReservationsCount)} occupation={occupationMois}
        scopeNom={scope?.nom ?? null} scopeChip={<LogementChip onGreen />}
        noCalendar={!!scope && feedsInScope(scope, logementsAll ?? [], icalFeedsRaw ?? []).length === 0}
        objectif={objectifPct !== null ? { pct: objectifPct, year: yearPfx } : null}
        todos={todos} todosMore={allTodos.length - todos.length}
        formation={formation} level={level} suggestions={suggestions}
        days={days7} rows={week.rows} hiddenRows={week.hidden} today={today} weekEmpty={weekEmpty}
        revision={<Suspense fallback={<p style={{ fontSize: 13, color: 'var(--text-3)', margin: '12px 0 0' }}>Chargement…</p>}>
          <RevisionCard userId={userId} variant="hub" next={formation ? { title: formation.inProgress ? `Reprendre : ${formation.title}` : `Commencer : ${formation.title}`, href: `/dashboard/formations/${formation.slug}` } : null} />
        </Suspense>}
        news={latestNews} lastSeen={lastSeenNews}
        quickAdd={{
          logements: (logementsAll ?? []).flatMap(l => (l.id && l.nom ? [{ id: l.id, nom: l.nom }] : [])),
          voyageurs: quickVoyageurs,
        }}
        voyageurs={<Suspense fallback={<p style={{ fontSize: 13, color: 'var(--text-3)', margin: '12px 0 0' }}>Chargement…</p>}>
          <FindGuests author={firstName || 'Toi'} userId={userId} today={today} only={scope?.nom ?? null} stays={hubStays} joinedCount={joinedCount}
            groups={[...joinedGroups].sort((a, b) => (b.members_count ?? 0) - (a.members_count ?? 0)).slice(0, 3).map(g => ({ name: String(g.name), url: String(g.url) }))} />
        </Suspense>}
        months={months} yearTotal={revenuYTD} year={yearPfx} bestMonth={best ? MONTHS_FULL[best.m].toLowerCase() : null}
      />
      {/* Demande d'avis Google : une ligne discrète en bas, une fois, dès qu'un contrat est signé */}
      {(contracts ?? []).some((c: { statut?: string }) => c.statut === 'signe') && <ReviewPrompt />}
    </div>
  )
}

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
