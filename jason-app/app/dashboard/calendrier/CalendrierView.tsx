'use client'

// Calendrier de l'hôte. Refonte du 23/12/2026 (maquette validée par Jason) :
// la grille remplit l'écran, une ligne par logement ; tout le détail (jour,
// séjour, suivi, ajout) se passe dans le panneau de droite, toujours présent
// sur ordinateur, en feuille du bas sur téléphone.
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  ArrowsClockwise, Broom, CaretLeft, CaretRight, Check, Copy, DotsThree, Funnel, Lightning, LinkSimple, MagnifyingGlass, Plus, Question, Share, X,
} from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { isBlockedIcalEvent } from '@/lib/ical/blocked'
import { blockedDays, nightsOf } from '@/lib/calendar/blocked-days'
import {
  CANAL_LABEL, canalOf, contractTodos, diffDays, lanesOf, menageDone, nextMoves, nightsOfStay, shiftDay, type Stay, type StayTodo,
} from '@/lib/calendar/stays'
import type { VoyageurOption as QuickVoyageur } from '@/app/dashboard/logements/[id]/QuickSejourModal'
import {
  createCalendarEvent, updateCalendarEvent, deleteCalendarEvent, updateContractChecklist, syncIcalFeed, generateIcalToken,
  createSejourFromCalendar, updateSejourFromCalendar, setMenageDone, deleteSejourFromCalendar,
} from './actions'
import type { ContractEvent, IcalEvent, IcalFeed, IcalStay, LogementOption, MenageSlot, SejourEvent, VoyageurOption } from './page'
import { CHECKLIST_ITEMS, DAYS_FR, MONTHS_FR, catToDisplay, parseQuickAdd, type CalEvent } from './calendrier-shared'
import { eventIsFor, logementOfText, normNom, type LogementScope } from '@/lib/logements/scope'
import { disconnectIcal } from '../logements/actions'
import ConnectForm from './ConnectForm'
import { CANAL_CSS, CAL_CSS, FORM_CSS } from './cal-css'
import MonthGrid, { type GridItem } from './MonthGrid'
import ListView from './ListView'
import PlanningView, { PLAN_CSS } from './PlanningView'
import { BEAUCOUP, plat } from '@/lib/logements/liste'
import EventForm, { AddedBody, type Added, type FormCat, type FormValues } from './EventForm'
import { isTaken, splitName } from '@/lib/calendar/saisie'
import { conflit, messageConflit } from '@/lib/calendar/conflit'
import { addVoyageur } from '../voyageurs/actions'
import { Connect, DayBody, longDay, PanelHead, shortDay, StayBody, SuiviBody, type PanelData, type StayEdit } from './StayPanel'

// Fenêtres peu fréquentes : chargées seulement à l'ouverture
const MenageExportModal = dynamic(() => import('./MenageExportModal'), { ssr: false })
const QuickSejourModal = dynamic(() => import('@/app/dashboard/logements/[id]/QuickSejourModal'), { ssr: false })

interface Props {
  /** Logement choisi dans le menu, null = tous */
  scope: LogementScope | null
  /** Le compte a plusieurs logements */
  multi: boolean
  scopeChip: React.ReactNode
  events: CalEvent[]
  contractEvents: ContractEvent[]
  icalFeeds: IcalFeed[]
  icalEvents: IcalEvent[]
  icalStays: IcalStay[]
  sejourEvents: SejourEvent[]
  voyageurOptions: VoyageurOption[]
  quickVoyageurs: QuickVoyageur[]
  logementOptions: LogementOption[]
  menageSlots: MenageSlot[]
  icalToken: string | null
  /** Ancien code commun avec l'équipe de ménage : export sans noms */
  icalPartage: boolean
  menageToken: string | null
  hostName: string | null
  appUrl: string
  /** Aujourd'hui à Paris, calculé côté serveur */
  today: string
}

type FormInit = Partial<FormValues> & { start: string; cat: FormCat }
type View =
  | { t: 'day' | 'connect' }
  | { t: 'stay' | 'suivi'; key: string }
  | { t: 'form'; init: FormInit; editing: CalEvent | null; range: boolean; id: number }
  | { t: 'added'; a: Added }
type Mode = 'month' | 'list' | 'planning'
const isMode = (v: unknown): v is Mode => v === 'month' || v === 'list' || v === 'planning'
type Filter = 'all' | 'sejours' | 'menages' | 'rdv-tache' | 'synchro'

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'Tout' }, { id: 'sejours', label: 'Séjours' }, { id: 'menages', label: 'Ménages' },
  { id: 'rdv-tache', label: 'RDV et tâches' }, { id: 'synchro', label: 'Synchro' },
]
const LS_HIDDEN = 'jm:cal:hidden-sources:v1'
const LS_CONNECT = 'jm:cal:connect-hidden:v1'
const PHONE = '(max-width: 900px)'
const save = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* stockage indisponible */ } }
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
/** Taxe de séjour de la réservation ajoutée, déjà remplie dans l'outil (séjour avec un prix seulement) */
const taxeHref = (logement: string, start: string, end: string, montant: number | null) => {
  const n = Math.round((Date.parse(end) - Date.parse(start)) / 864e5)
  return logement && montant && n > 0 ? `/dashboard/outils/taxe-de-sejour?logement=${logement}&nuits=${n}&prix=${Math.round(montant / n)}` : null
}
const amount = (v: string) => { const n = Number(v.replace(',', '.')); return v.trim() && !Number.isNaN(n) && n !== 0 ? n : null }
const addMonths = (y: number, m: number, n: number) => { const d = new Date(Date.UTC(y, m + n, 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() } }
let formId = 0

export default function CalendrierView({
  scope, multi, scopeChip,
  events: initialEvents, contractEvents, icalFeeds, icalEvents, icalStays, sejourEvents: initialSejours,
  voyageurOptions, quickVoyageurs, logementOptions, menageSlots, icalToken, icalPartage, menageToken, hostName, appUrl, today,
}: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { confirm, dialog } = useConfirm()
  const [pending, startT] = useTransition()

  // Un logement vide a sa propre invitation à connecter un calendrier, même
  // si celle d'un autre logement a été masquée
  const connectKey = scope ? `${LS_CONNECT}:${scope.id ?? scope.nom}` : LS_CONNECT
  const scopeRef = useRef(scope)
  scopeRef.current = scope
  const noms = useMemo(() => logementOptions.map(l => l.nom), [logementOptions])
  /** Nom à écrire sur un RDV ou une tâche quand tous les logements sont affichés */
  const nomOf = useCallback((e: CalEvent) => (multi && !scope ? logementOptions.find(l => l.id === e.logement_id)?.nom ?? null : null), [multi, scope, logementOptions])

  // Affichage
  const [year, setYear] = useState(Number(today.slice(0, 4)))
  const [month, setMonth] = useState(Number(today.slice(5, 7)) - 1)
  const [selected, setSelected] = useState(today)
  const [range, setRange] = useState<{ start: string; end: string } | null>(null)
  /** Doigt : premier jour choisi, on attend que l'hôte touche le dernier */
  const [pick, setPick] = useState<string | null>(null)
  const pickRef = useRef(pick)
  pickRef.current = pick
  const [dragging, setDragging] = useState(false)
  // Planning : une ligne par logement. Proposé dès 2 logements, affiché d'office
  // à partir de 5 ; jamais quand un seul logement est affiché.
  const beaucoup = logementOptions.length >= BEAUCOUP
  const canPlan = multi && !scope
  const [picked, setPicked] = useState<Mode>(() => { const v = searchParams?.get('view'); return isMode(v) ? v : beaucoup ? 'planning' : 'month' })
  const mode: Mode = picked === 'planning' && !canPlan ? 'month' : picked
  const [planFrom, setPlanFrom] = useState(today)
  const [monthsShown, setMonthsShown] = useState<1 | 2>(1)
  const [phoneMonths, setPhoneMonths] = useState(3)
  const [phone, setPhone] = useState<boolean | null>(null)
  const [view, setView] = useState<View>({ t: 'day' })
  /** Téléphone : feuille du bas ouverte */
  const [sheet, setSheet] = useState(false)
  const [menu, setMenu] = useState<null | 'sync' | 'filter' | 'more' | 'share'>(null)
  const [connectHidden, setConnectHidden] = useState(true)

  // Données, mises à jour tout de suite puis remplacées par la réponse du serveur
  const [events, setEvents] = useState(initialEvents)
  const [sejours, setSejours] = useState(initialSejours)
  useEffect(() => { setEvents(initialEvents) }, [initialEvents])
  useEffect(() => { setSejours(initialSejours) }, [initialSejours])
  const [checks, setChecks] = useState<Record<string, Record<string, boolean>>>({})
  const [error, setError] = useState<string | null>(null)

  // Filtres et outils
  const [filter, setFilter] = useState<Filter>('all')
  const [hidden, setHidden] = useState<Set<string>>(() => new Set())
  const [search, setSearch] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [quick, setQuick] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [token, setToken] = useState(icalToken)
  const [partage, setPartage] = useState(icalPartage)
  const [copied, setCopied] = useState(false)
  const [menageOpen, setMenageOpen] = useState(false)
  const [resaModal, setResaModal] = useState<{ logementNom?: string; dateArrivee?: string; dateDepart?: string; platform?: 'airbnb' | 'booking' | 'vrbo' } | null>(null)

  const tools = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)

  // ── Réglages gardés sur l'appareil, liens directs, rafraîchissements ──────
  useEffect(() => {
    if (read('jm-cal-months') === '2') setMonthsShown(2)
    try {
      const arr = JSON.parse(read(LS_HIDDEN) ?? '[]') as unknown
      if (Array.isArray(arr) && arr.length > 0) setHidden(new Set(arr.filter((v): v is string => typeof v === 'string')))
    } catch { /* réglage illisible */ }
    const mq = window.matchMedia(PHONE)
    const on = () => setPhone(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  // Autre logement choisi : panneau remis sur le jour, le mois affiché reste
  useEffect(() => { setConnectHidden(read(connectKey) === '1'); setView({ t: 'day' }); setRange(null); setSyncMsg(null) }, [connectKey])

  useEffect(() => {
    // ?menage=1 : partage du planning ménage (onglet Ménage, checklist de l'Accueil)
    if (searchParams?.get('menage') === '1') setMenageOpen(true)
    // ?logement=X : depuis une fiche logement
    const l = searchParams?.get('logement')
    if (l && !scopeRef.current) { setSearch(l); setShowSearch(true); setFilter('sejours'); setHidden(new Set()) }
    // ?connect=1 : « Connecter un calendrier » depuis une autre page
    if (searchParams?.get('connect') === '1') { setView({ t: 'connect' }); setSheet(true) }
    // ?date=AAAA-MM-JJ : semaine de l'Accueil
    const d = searchParams?.get('date')
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      setYear(Number(d.slice(0, 4))); setMonth(Number(d.slice(5, 7)) - 1); setSelected(d); setPlanFrom(d); setSheet(true)
      // &sejour=clé : séjour touché sur la page Aujourd'hui
      const k = searchParams?.get('sejour')
      setView(k ? { t: 'stay', key: k } : { t: 'day' })
    }
    // ?view= passe avant le dernier choix gardé sur l'appareil
    const v = searchParams?.get('view') ?? read('cal-view-mode')
    if (isMode(v)) setPicked(v)
  }, [searchParams])

  // Synchronisation à l'ouverture si la dernière date de plus de 15 minutes
  const autoSync = useRef(false)
  useEffect(() => {
    if (autoSync.current) return
    autoSync.current = true
    const stale = icalFeeds.filter(f => !f.last_synced || Date.now() - new Date(f.last_synced).getTime() > 15 * 60_000)
    if (stale.length === 0) return
    void Promise.all(stale.map(f => syncIcalFeed(f.id).catch(() => null))).then(rs => { if (rs.some(r => r?.synced)) router.refresh() })
  }, [icalFeeds, router])

  // Retour sur l'onglet : données à jour, toutes les 30 s au plus
  useEffect(() => {
    let last = Date.now()
    const on = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 30_000) return
      last = Date.now()
      router.refresh()
    }
    window.addEventListener('focus', on)
    document.addEventListener('visibilitychange', on)
    return () => { window.removeEventListener('focus', on); document.removeEventListener('visibilitychange', on) }
  }, [router])

  useEffect(() => {
    if (!menu) return
    const down = (e: PointerEvent) => { if (!tools.current?.contains(e.target as Node)) setMenu(null) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null) }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [menu])

  useEffect(() => {
    if (!sheet || !phone) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(false) }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', key)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', key) }
  }, [sheet, phone])

  // ── Séjours : contrats, saisies et réservations importées ─────────────────
  const contractById = useMemo(() => new Map(contractEvents.map(c => [c.contractId, c])), [contractEvents])
  const checklistOf = useCallback((id: string) => checks[id] ?? contractById.get(id)?.checklist_status ?? {}, [checks, contractById])
  const feedColor = useMemo(() => new Map(icalStays.map(s => [`ical-${s.id}`, s.feed_color])), [icalStays])

  const allStays = useMemo<Stay[]>(() => [
    ...Array.from(contractById.values()).map((c): Stay => ({
      key: `contract-${c.contractId}`, kind: 'contract', id: c.contractId, who: c.voyageur_label ?? 'Séjour',
      logement: c.logement_nom ?? 'Logement', start: c.date_arrivee || c.date, end: c.date_depart ?? (c.date_arrivee || c.date),
      canal: canalOf(c.platform), montant: c.montant, voyageurId: c.voyageur_id, guestMissing: false,
    })),
    ...sejours.map((s): Stay => ({
      key: `sejour-${s.id}`, kind: 'sejour', id: s.id, who: s.voyageur_label, logement: s.logement_label,
      start: s.date_arrivee, end: s.date_depart, canal: canalOf(s.platform), montant: s.montant, voyageurId: s.voyageur_id, guestMissing: false,
    })),
    ...icalStays.filter(s => !s.linked).map((s): Stay => ({
      key: `ical-${s.id}`, kind: 'ical', id: s.id, who: s.label, logement: s.logement ?? '',
      start: s.date_arrivee, end: s.date_depart, canal: s.platform ?? 'autre', montant: null, voyageurId: null, guestMissing: true,
    })),
  ], [contractById, sejours, icalStays])

  const q = search.trim().toLowerCase()
  const match = useCallback((...t: Array<string | null | undefined>) => !q || t.some(x => plat(x).includes(plat(q))), [q])
  const proprio = useMemo(() => new Map(logementOptions.map(l => [normNom(l.nom), l.proprietaire])), [logementOptions])

  const stays = useMemo(() => allStays.filter(s => {
    if (filter === 'menages' || filter === 'rdv-tache') return false
    if (s.kind === 'ical' ? hidden.has(feedColor.get(s.key) ?? '') : filter === 'synchro' || hidden.has('internal')) return false
    return match(s.who, s.logement, CANAL_LABEL[s.canal], proprio.get(normNom(s.logement)))
  }), [allStays, filter, hidden, feedColor, match, proprio])

  const shownEvents = useMemo(() => events.filter(e => {
    const cat = catToDisplay(e.category)
    if (filter === 'sejours' || filter === 'synchro') return false
    if (filter === 'menages' && cat !== 'menage') return false
    if (filter === 'rdv-tache' && cat === 'menage') return false
    return match(e.title, e.description, nomOf(e))
  }), [events, filter, match, nomOf])

  const slots = useMemo(
    () => (filter === 'rdv-tache' || filter === 'synchro' ? [] : menageSlots.filter(m => match(m.logementName, m.voyageurSortant, m.voyageurEntrant, proprio.get(normNom(m.logementName))))),
    [menageSlots, filter, match, proprio],
  )
  const isDone = useCallback((m: MenageSlot) => menageDone(events, m.date, m.logementName, noms, m.logementId), [events, noms])

  // Jours fermés par l'hôte sur Airbnb ou Booking, hachurés
  const blocked = useMemo(
    () => (filter === 'menages' || filter === 'rdv-tache' ? new Set<string>() : blockedDays(icalEvents, today, hidden, nightsOf([
      ...icalEvents.filter(e => !hidden.has(e.feed_color) && !isBlockedIcalEvent(e.title, e.description)).map(e => ({ start: e.start_date, end: e.end_date })),
      ...allStays.map(s => ({ start: s.start, end: s.end })),
    ]))),
    [icalEvents, allStays, today, hidden, filter],
  )

  const todosOf = useCallback((s: Stay): StayTodo[] => (s.kind === 'contract' ? contractTodos(s, checklistOf(s.id), today) : []), [checklistOf, today])

  const menages = useMemo(() => {
    const m = new Map<string, boolean>()
    const add = (d: string, done: boolean) => m.set(d, (m.get(d) ?? true) && done)
    slots.forEach(x => add(x.date, isDone(x)))
    shownEvents.forEach(e => { if (e.category === 'menage' && !slots.some(x => x.date === e.date)) add(e.date, (e.description ?? '').includes('[FAIT]')) })
    return m
  }, [slots, shownEvents, isDone])

  const needs = useCallback((s: Stay) => todosOf(s).length > 0 || (s.guestMissing && diffDays(today, s.start) <= 7 && s.end >= today), [todosOf, today])
  // Jours fermés, logement par logement (dans la vue Mois, tous ensemble)
  const blockedEvents = useMemo(() => {
    const nomOfFeed = new Map(icalFeeds.map(f => [f.id, f.logement]))
    return mode === 'planning' && filter !== 'menages' && filter !== 'rdv-tache' ? icalEvents.filter(e => isBlockedIcalEvent(e.title, e.description)).map(e => ({ ...e, logement: nomOfFeed.get(e.feed_id) ?? null })) : []
  }, [icalFeeds, icalEvents, mode, filter])

  const showConnect = !connectHidden && icalFeeds.length === 0 && allStays.length === 0

  const items = useMemo<GridItem[]>(() => {
    const names = allStays.map(s => s.logement)
    const known = new Set(names.map(n => n.trim().toLowerCase()))
    const lane = lanesOf([...logementOptions.map(l => l.nom).filter(n => known.has(n.trim().toLowerCase())), ...names])
    const out: GridItem[] = stays.map(s => {
      return {
        key: s.key, start: s.start, end: s.end, span: 'stay', lane: lane(s.logement), title: s.guestMissing && s.canal !== 'autre' ? CANAL_LABEL[s.canal] : s.who, sub: s.logement, tone: s.canal,
        todo: needs(s), past: s.end < today,
        hint: [s.who, s.logement, CANAL_LABEL[s.canal], `${shortDay(s.start)} au ${shortDay(s.end)}`, `${nightsOfStay(s)} nuit${nightsOfStay(s) > 1 ? 's' : ''}`].filter(Boolean).join(', '),
        open: { stay: s.key },
      }
    })
    for (const e of shownEvents) {
      const cat = catToDisplay(e.category)
      if (cat === 'menage' && !e.end_date) continue // balai dans la case
      const end = e.end_date ?? e.date
      out.push({ key: e.id, start: e.date, end, span: 'days', lane: 0, title: e.title, sub: nomOf(e) ?? '', tone: cat === 'rdv' ? 'rdv' : cat === 'menage' ? 'menage' : 'tache', todo: false, past: end < today, hint: [e.title, nomOf(e), shortDay(e.date)].filter(Boolean).join(', '), open: { day: e.date } })
    }
    // Compte neuf : exemples très pâles, le temps de connecter un calendrier
    if (out.length === 0 && showConnect) {
      const at = (d: number) => shiftDay(`${today.slice(0, 7)}-01`, d - 1)
      ;[[4, 8, 'direct'], [8, 12, 'airbnb'], [15, 20, 'booking'], [22, 26, 'airbnb']].forEach(([a, b, c], i) => out.push({ key: `ex-${i}`, start: at(a as number), end: at(b as number), span: 'stay', lane: 0, title: 'Exemple', sub: '', tone: c as GridItem['tone'], todo: false, past: false, hint: 'Exemple', open: { day: at(a as number) } }))
    }
    return out
  }, [stays, allStays, logementOptions, shownEvents, needs, today, showConnect, nomOf])
  const ghost = items.length > 0 && items[0].key.startsWith('ex-')

  // ── Ouvrir un jour, un séjour, le formulaire ──────────────────────────────
  const goTo = (d: string) => { setYear(Number(d.slice(0, 4))); setMonth(Number(d.slice(5, 7)) - 1) }
  const show = useCallback((v: View) => { setError(null); setPick(null); setView(v); setSheet(true); panel.current?.scrollTo({ top: 0 }) }, [])
  const openDay = useCallback((d: string) => { setSelected(d); setRange(null); show({ t: 'day' }) }, [show])
  const openStay = useCallback((key: string, d?: string) => { if (d) setSelected(d); setRange(null); show({ t: 'stay', key }) }, [show])
  const openForm = useCallback((init: FormInit, opts: { range?: boolean; editing?: CalEvent } = {}) => {
    // Le logement choisi dans le menu est déjà rempli
    show({ t: 'form', init: { ...(scope?.id ? { logementId: scope.id } : {}), ...init }, editing: opts.editing ?? null, range: !!opts.range, id: ++formId })
  }, [show, scope])
  const openRange = useCallback((a: string, b: string) => {
    const [start, end] = a <= b ? [a, b] : [b, a]
    setSelected(start); setRange({ start, end })
    openForm({ cat: 'sejour', start, end }, { range: true })
  }, [openForm])
  const backToDay = () => { setRange(null); setPick(null); setError(null); setView({ t: 'day' }) }
  const closeSheet = () => { setSheet(false); backToDay() }

  const startPick = useCallback((d: string) => { setSheet(false); setView({ t: 'day' }); setSelected(d); setRange({ start: d, end: d }); setPick(d) }, [])
  const stopPick = () => { setPick(null); setRange(null) }
  /** Jour touché pendant le choix : le deuxième jour ouvre le formulaire rempli */
  const pickDay = useCallback((d: string) => {
    const a = pickRef.current
    if (!a) return false
    if (a === d) openForm({ cat: 'sejour', start: d })
    else openRange(a, d)
    return true
  }, [openForm, openRange])

  // ── Choisir plusieurs jours ───────────────────────────────────────────────
  // Souris : glisser. Doigt : appui long puis glisser (la page défile près des
  // bords), ou appui long, lâcher, puis toucher le dernier jour (25/12/2026).
  const justDragged = useRef(false)
  useEffect(() => {
    const root = grid.current
    if (!root || mode !== 'month') return
    const dateAt = (x: number, y: number) => {
      for (const el of document.elementsFromPoint(x, y)) { const d = (el as HTMLElement).dataset?.date; if (d) return d }
      return null
    }
    const paint = (a: string, b: string) => setRange(a <= b ? { start: a, end: b } : { start: b, end: a })
    const finish = (a: string, b: string) => { justDragged.current = true; window.setTimeout(() => { justDragged.current = false }, 60); openRange(a, b) }

    let m: { a: string; b: string } | null = null
    const down = (e: MouseEvent) => { if (e.button !== 0) return; const d = dateAt(e.clientX, e.clientY); m = d ? { a: d, b: d } : null }
    const move = (e: MouseEvent) => {
      if (!m) return
      if (e.buttons === 0) { m = null; return }
      const d = dateAt(e.clientX, e.clientY)
      if (d && d !== m.b) { m.b = d; paint(m.a, d) }
    }
    const up = () => { if (!m) return; const { a, b } = m; m = null; if (a !== b) finish(a, b) }

    let t: { x: number; y: number; px: number; py: number; a: string; b: string; drag: boolean; moved: boolean; timer: number; raf: number } | null = null
    const drop = () => { if (t) { window.clearTimeout(t.timer); cancelAnimationFrame(t.raf); if (t.drag) setDragging(false) } t = null }
    const follow = () => {
      if (!t) return
      const d = dateAt(t.px, t.py)
      if (d && d !== t.b) { t.b = d; paint(t.a, d) }
    }
    const HAUT = 170, BAS = 190
    let ajout = 0
    const edge = () => {
      if (!t?.drag) return
      const bas = t.py - (window.innerHeight - BAS), haut = HAUT - t.py
      const v = t.moved ? (bas > 0 ? 1.5 + bas / 40 : haut > 0 ? -1.5 - haut / 40 : 0) : 0
      if (v) {
        const avant = window.scrollY
        window.scrollBy({ top: v, behavior: 'instant' }); follow()
        // Bas de la page : le mois suivant s'ajoute tout seul
        if (v > 0 && window.scrollY - avant < 1 && Date.now() - ajout > 700) { ajout = Date.now(); setPhoneMonths(n => n + 1) }
      }
      t.raf = requestAnimationFrame(edge)
    }
    const tStart = (e: TouchEvent) => {
      if (t?.drag) setRange(null)
      drop()
      if (e.touches.length !== 1) return
      const p = e.touches[0]
      const d = dateAt(p.clientX, p.clientY)
      if (!d) return
      t = { x: p.clientX, y: p.clientY, px: p.clientX, py: p.clientY, a: pickRef.current ?? d, b: d, drag: false, moved: false, raf: 0, timer: window.setTimeout(() => {
        if (!t) return
        t.drag = true
        try { navigator.vibrate?.(8) } catch { /* sans vibreur */ }
        setDragging(true); paint(t.a, t.b)
        t.raf = requestAnimationFrame(edge)
      }, 280) }
    }
    const tMove = (e: TouchEvent) => {
      if (!t) return
      const p = e.touches[0]
      const loin = Math.hypot(p.clientX - t.x, p.clientY - t.y)
      if (!t.drag) { if (loin > 14) drop(); return }
      e.preventDefault()
      t.px = p.clientX; t.py = p.clientY
      if (loin > 14) t.moved = true
      if (t.moved) follow()
    }
    const tEnd = (e: TouchEvent) => {
      if (!t) return
      const { a, b, drag } = t
      drop()
      if (!drag) return
      e.preventDefault()
      if (a !== b) finish(a, b)
      else startPick(a)
    }
    const tCancel = () => { if (t?.drag) { const a = pickRef.current; setRange(a ? { start: a, end: a } : null) } drop() }
    // La page défile avant l'appui long : ce n'était pas un choix de dates
    const scrolled = () => { if (t && !t.drag) drop() }
    // Appui long sur Android : pas de menu du navigateur par-dessus la sélection
    const ctx = (e: Event) => { if (t) e.preventDefault() }

    root.addEventListener('mousedown', down)
    document.addEventListener('mousemove', move)
    document.addEventListener('mouseup', up)
    root.addEventListener('touchstart', tStart, { passive: true })
    root.addEventListener('touchmove', tMove, { passive: false })
    root.addEventListener('touchend', tEnd, { passive: false })
    root.addEventListener('touchcancel', tCancel)
    root.addEventListener('contextmenu', ctx)
    window.addEventListener('scroll', scrolled, { passive: true })
    return () => {
      drop()
      root.removeEventListener('mousedown', down)
      document.removeEventListener('mousemove', move)
      document.removeEventListener('mouseup', up)
      root.removeEventListener('touchstart', tStart)
      root.removeEventListener('touchmove', tMove)
      root.removeEventListener('touchend', tEnd)
      root.removeEventListener('touchcancel', tCancel)
      root.removeEventListener('contextmenu', ctx)
      window.removeEventListener('scroll', scrolled)
    }
  }, [mode, openRange, startPick])

  const onDay = useCallback((d: string) => { if (!justDragged.current && !pickDay(d)) openDay(d) }, [openDay, pickDay])
  const onBar = useCallback((it: GridItem, e: React.MouseEvent) => {
    if (justDragged.current) return
    const under = document.elementsFromPoint(e.clientX, e.clientY).map(el => (el as HTMLElement).dataset?.date).find(Boolean)
    if (under && pickDay(under)) return
    if ('day' in it.open) openDay(it.open.day)
    else openStay(it.open.stay, under ?? it.start)
  }, [openDay, openStay, pickDay])

  // ── Enregistrements ───────────────────────────────────────────────────────
  function onTodo(s: Stay, key: string) { setCheck(s.id, [key], true) }
  function setCheck(id: string, keys: string[], value: boolean) {
    const before = checklistOf(id)
    setChecks(c => ({ ...c, [id]: { ...before, ...Object.fromEntries(keys.map(k => [k, value])) } }))
    startT(async () => {
      for (const k of keys) {
        const r = await updateContractChecklist(id, k, value)
        if (r.error) { setChecks(c => ({ ...c, [id]: before })); setError("Le suivi n'a pas été enregistré. Réessaie."); return }
      }
    })
  }

  function onMenage(slot: MenageSlot, done: boolean) {
    const same = (e: CalEvent) => e.category === 'menage' && e.date === slot.date && eventIsFor(e, { id: slot.logementId, nom: slot.logementName }, noms)
    const before = events
    setError(null)
    setEvents(prev => {
      if (!done) return prev.flatMap(e => {
        if (!same(e)) return [e]
        const rest = (e.description ?? '').replace(/^\[FAIT\]\s*/, '').trim()
        return rest && rest !== '·' ? [{ ...e, description: rest }] : []
      })
      const i = prev.findIndex(same)
      if (i >= 0) return prev.map((e, j) => (j === i ? { ...e, description: `[FAIT] ${(e.description ?? '').replace(/^\[FAIT\]\s*/, '')}`.trim() } : e))
      return [...prev, { id: `tmp-menage-${slot.id}`, title: `Ménage · ${slot.logementName}`, date: slot.date, end_date: null, start_time: slot.startTime, end_time: slot.endTime, category: 'menage', description: '[FAIT]', logement_id: slot.logementId } satisfies CalEvent]
    })
    startT(async () => {
      const r = await setMenageDone({ date: slot.date, logementName: slot.logementName, done, startTime: slot.startTime, endTime: slot.endTime, notes: slot.notes ?? undefined })
      if (!r.ok) { setEvents(before); setError(r.error) }
    })
  }

  /** Voyageur créé pendant l'ajout : si la réservation échoue, un nouvel essai ne le crée pas deux fois */
  const cree = useRef<{ nom: string; id: string } | null>(null)
  function submit(f: FormValues, editing: CalEvent | null) {
    setError(null)
    startT(async () => {
      try {
        const nom = logementOptions.find(l => l.id === f.logementId)?.nom
        let a: Added
        if (f.cat === 'sejour') {
          let vid = f.voyageurId || null
          if (!vid && f.nouveau) {
            if (cree.current?.nom !== f.nouveau) {
              const v = await addVoyageur(splitName(f.nouveau))
              if (v.error || !v.id) { setError("Le voyageur n'a pas été créé. Réessaie."); return }
              cree.current = { nom: f.nouveau, id: v.id }
            }
            vid = cree.current.id
          }
          const res = await createSejourFromCalendar({
            voyageur_id: vid, logement_id: f.logementId, logement_nom: nom ?? 'Logement',
            date_arrivee: f.start, date_depart: f.end, montant: amount(f.montant), contrat_statut: 'nouveau',
          })
          if (res.error || !res.sejour) { setError(res.error ?? "La réservation n'a pas été enregistrée. Réessaie."); return }
          cree.current = null
          const created = res.sejour
          setSejours(p => (p.some(s => s.id === created.id) ? p : [...p, created]))
          a = { kind: 'sejour', id: created.id, titre: 'Réservation ajoutée', lieu: nom ?? '', start: f.start, end: f.end, qui: vid ? created.voyageur_label : '', contrat: vid ? `/dashboard/voyageurs/${vid}?contract=${created.id}` : null, taxe: taxeHref(f.logementId, f.start, f.end, amount(f.montant)) }
        } else {
          const body = { title: multi && f.cat === 'menage' && nom ? `Ménage · ${nom}` : f.title.trim(), logement_id: f.logementId || null, date: f.start, end_date: f.end && f.end !== f.start ? f.end : null, start_time: f.t0 || null, end_time: f.t1 || null, category: f.cat, description: f.desc.trim() || null }
          const res = editing ? await updateCalendarEvent(editing.id, body) : await createCalendarEvent(body)
          if (res.error || !res.event) { setError(res.error ?? "L'ajout n'a pas été enregistré. Réessaie."); return }
          const ev = res.event as CalEvent
          setEvents(p => [...p.filter(e => e.id !== ev.id), ev])
          a = { kind: 'event', id: ev.id, titre: f.cat === 'menage' ? 'Ménage ajouté' : f.cat === 'rdv' ? 'Rendez-vous ajouté' : f.cat === 'tache' ? 'Tâche ajoutée' : 'Note ajoutée', lieu: nom ?? '', start: f.start, end: f.end, qui: f.cat === 'menage' ? '' : ev.title, contrat: null }
        }
        setSelected(f.start); goTo(f.start)
        if (editing) backToDay()
        else { setRange(null); show({ t: 'added', a }) }
      } catch { setError("L'enregistrement n'a pas abouti. Vérifie ta connexion, puis réessaie.") }
    })
  }

  function undoAdd(a: Added) {
    setError(null)
    startT(async () => {
      try {
        const err = a.kind === 'sejour' ? !(await deleteSejourFromCalendar({ id: a.id })).ok : !!(await deleteCalendarEvent(a.id)).error
        if (err) { setError("L'ajout n'a pas été annulé. Réessaie."); return }
        if (a.kind === 'sejour') setSejours(p => p.filter(x => x.id !== a.id))
        else setEvents(p => p.filter(x => x.id !== a.id))
        closeSheet()
      } catch { setError("L'ajout n'a pas été annulé. Vérifie ta connexion.") }
    })
  }

  async function removeEvent(e: CalEvent) {
    if (!(await confirm({ message: `Supprimer « ${e.title} » ?`, confirmLabel: 'Supprimer', danger: true }))) return
    const before = events
    setEvents(p => p.filter(x => x.id !== e.id))
    startT(async () => {
      const r = await deleteCalendarEvent(e.id)
      if (r.error) { setEvents(before); setError(r.error) }
    })
  }

  async function saveStay(s: Stay, v: StayEdit): Promise<string | null> {
    const before = sejours
    setSejours(p => p.map(x => (x.id === s.id ? { ...x, date_arrivee: v.date_arrivee, date_depart: v.date_depart, logement_label: v.logement, montant: v.montant } : x)))
    const r = await updateSejourFromCalendar({ id: s.id, ...v })
    if ('error' in r && r.error) { setSejours(before); return r.error }
    return null
  }

  async function removeStay(s: Stay) {
    if (!(await confirm({ message: `Supprimer la réservation de ${s.who}, du ${shortDay(s.start)} au ${shortDay(s.end)} ?`, confirmLabel: 'Supprimer', danger: true }))) return
    const r = await deleteSejourFromCalendar({ id: s.id })
    if (!r.ok) { setError(r.error ?? "La réservation n'a pas été supprimée."); return }
    setSejours(p => p.filter(x => x.id !== s.id))
    backToDay()
  }

  function submitQuick() {
    const p = parseQuickAdd(quick ?? '', selected)
    if (!p) return
    // Logement cité dans la phrase, sinon celui du menu, sinon le seul du compte
    const l = logementOfText(p.title, logementOptions) ?? logementOptions.find(x => x.id === scope?.id) ?? (logementOptions.length === 1 ? logementOptions[0] : null)
    const auto = multi && p.category === 'menage' && !!l
    const rest = auto ? normNom(p.title).replace('ménage', ' ').replace(normNom(l!.nom), ' ').replace(/(^|\s)(du|de|la|le|au|chez|pour)(?=\s|$)/g, ' ').trim() : ''
    startT(async () => {
      const res = await createCalendarEvent({ logement_id: l?.id ?? null, title: auto ? `Ménage · ${l!.nom}` : p.title, date: p.date, end_date: null, start_time: p.start_time, end_time: null, category: p.category, description: rest ? p.title : null })
      if (res.error || !res.event) { setError(res.error ?? "L'événement n'a pas été enregistré."); return }
      const ev = res.event as CalEvent
      setEvents(prev => [...prev.filter(e => e.id !== ev.id), ev])
      setQuick(null); goTo(p.date); openDay(p.date)
    })
  }

  async function syncAll() {
    setSyncing(true); setSyncMsg(null)
    let total = 0
    const errs: string[] = []
    for (const f of icalFeeds) {
      const r = await syncIcalFeed(f.id).catch(() => ({ error: 'réseau indisponible', synced: 0 }))
      if (r.error) errs.push(`${f.name} : ${r.error}`)
      else total += r.synced ?? 0
    }
    setSyncing(false)
    setSyncMsg(errs.length ? { ok: false, text: errs.join(' · ') } : { ok: true, text: `${total} événement${total > 1 ? 's' : ''} synchronisé${total > 1 ? 's' : ''}` })
    router.refresh()
  }

  async function newToken() {
    if (token && !(await confirm({ message: "L'ancien lien ne marchera plus partout où tu l'as collé. En créer un nouveau ?", confirmLabel: 'Créer un nouveau lien' }))) return
    startT(async () => {
      const r = await generateIcalToken()
      if ('token' in r && r.token) { setToken(r.token); setPartage(false) }
      else setError("Le lien n'a pas pu être créé. Réessaie.")
    })
  }

  function toggleSource(k: string) {
    const next = new Set(hidden)
    if (!next.delete(k)) next.add(k)
    setHidden(next); save(LS_HIDDEN, JSON.stringify(Array.from(next)))
  }

  const setMonths = (n: 1 | 2) => { setMonthsShown(n); save('jm-cal-months', String(n)) }
  const changeMode = (m: Mode) => { setPicked(m); stopPick(); save('cal-view-mode', m) }
  const step = (n: number) => { const d = addMonths(year, month, n); setYear(d.y); setMonth(d.m) }
  const hideConnect = () => { setConnectHidden(true); save(connectKey, '1') }
  const openConnect = () => { setMenu(null); setRange(null); show({ t: 'connect' }) }

  async function unplug(f: IcalFeed) {
    if (!(await confirm({ message: `Débrancher « ${f.name.replace(" \u2014 ", " · ")} » ? Les réservations venues de ce calendrier disparaissent d'ici. Celles que tu as complétées ou saisies restent.`, confirmLabel: 'Débrancher', danger: true }))) return
    setSyncMsg(null)
    startT(async () => {
      const r = await disconnectIcal(f.id)
      setSyncMsg(r.error ? { ok: false, text: r.error } : { ok: true, text: 'Calendrier débranché.' })
    })
  }
  const startTour = () => { setMenu(null); router.replace('/dashboard/calendrier?tour=1', { scroll: false }); window.dispatchEvent(new CustomEvent('jm-tour-open')) }

  const planDays = phone ? 7 : 14
  const planTitle = `${shortDay(planFrom)} au ${shortDay(shiftDay(planFrom, planDays - 1))}`
  const stepPlan = (n: number) => setPlanFrom(d => shiftDay(d, n * 7))

  // ── Affichage ─────────────────────────────────────────────────────────────
  const count = phone === false ? monthsShown : phoneMonths
  const months = Array.from({ length: count }, (_, i) => addMonths(year, month, i))
  const second = addMonths(year, month, 1)
  const [ty, tm] = [Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1]
  const elsewhere = !months.some(x => x.y === ty && x.m === tm)
  const sources = useMemo(() => Array.from(new Map(icalEvents.map(e => [e.feed_color, e.platform_label ?? 'Synchro'])).entries()), [icalEvents])
  const activeFilters = hidden.size + (filter !== 'all' ? 1 : 0)
  const exportUrl = token ? `${appUrl}/api/calendar/feed?token=${token}` : ''

  const stay = view.t === 'stay' || view.t === 'suivi' ? allStays.find(s => s.key === view.key) : undefined
  const data: PanelData = {
    today, todosOf, isDone, onTodo, onMenage,
    logementId: n => logementOptions.find(l => l.nom.trim().toLowerCase() === n.trim().toLowerCase())?.id ?? null,
    onStay: k => openStay(k), nomOf, noms,
  }
  // Tout est pris ce jour-là : « Ajouter » propose un ménage, pas une réservation
  const complet = logementOptions.length > 0 && (scope ? [scope] : logementOptions).every(l => isTaken(allStays, l.nom, selected, shiftDay(selected, 1)))
  const add = (cat: FormCat = complet ? 'menage' : 'sejour') => openForm({ cat, start: selected })
  const connect = <Connect nom={scope?.nom} onHide={hideConnect} onAdd={() => add()} onConnect={openConnect} />

  let body: React.ReactNode
  if (view.t === 'connect') {
    body = <>
      <PanelHead title="Connecter un calendrier" sub={scope?.nom} onBack={backToDay} onClose={closeSheet} />
      <ConnectForm key={connectKey} logements={logementOptions} fixedId={scope?.id ?? null} virtualNom={scope && !scope.id ? scope.nom : null} onDone={backToDay} />
    </>
  } else if (view.t === 'form') {
    body = <EventForm
      key={view.id} initial={view.init} editing={!!view.editing} isRange={view.range} multi={multi} logements={logementOptions} voyageurs={voyageurOptions}
      pending={pending} error={error} onSubmit={f => submit(f, view.editing)} onClose={closeSheet}
      takenAt={(nom, a, b) => (scope && normNom(scope.nom) !== normNom(nom) ? null : isTaken(allStays, nom, a, b))}
      prisPar={(nom, a, b) => {
        const o = conflit(allStays.map(s => ({ id: s.id, source: s.kind === 'ical' ? 'ical' as const : 'sejour' as const, logement: s.logement, start: s.start, end: s.end, qui: s.who })), { logement: nom, start: a, end: b })
        return o && messageConflit(o)
      }}
    />
  } else if (view.t === 'added') {
    body = <AddedBody a={view.a} pending={pending} error={error} onClose={closeSheet} onUndo={() => undoAdd(view.a)} />
  } else if (stay && view.t === 'suivi') {
    body = <>
      <PanelHead title="Suivi du séjour" sub={`${stay.who} · ${stay.logement}`} onBack={() => openStay(stay.key)} onClose={closeSheet} />
      {error && <p className="jc-err" role="alert" style={{ padding: '12px 20px 0' }}>{error}</p>}
      <SuiviBody checklist={checklistOf(stay.id)} onToggle={k => setCheck(stay.id, [k], !checklistOf(stay.id)[k])} onPhase={(p, all) => setCheck(stay.id, CHECKLIST_ITEMS.filter(i => i.phase === p).map(i => i.key), all)} />
    </>
  } else if (stay) {
    body = <>
      <PanelHead title={stay.who} sub={[stay.logement, CANAL_LABEL[stay.canal]].filter(Boolean).join(' · ')} onBack={backToDay} onClose={closeSheet} />
      <StayBody
        key={stay.key} {...data} stay={stay} slots={menageSlots} checklist={stay.kind === 'contract' ? checklistOf(stay.id) : {}} logements={logementOptions.map(l => l.nom)} error={error}
        onComplete={() => setResaModal({ logementNom: stay.logement || undefined, dateArrivee: stay.start, dateDepart: stay.end, platform: stay.canal === 'airbnb' || stay.canal === 'booking' || stay.canal === 'vrbo' ? stay.canal : undefined })}
        onSuivi={() => show({ t: 'suivi', key: stay.key })} onSave={v => saveStay(stay, v)} onDelete={() => removeStay(stay)}
      />
    </>
  } else {
    body = <>
      <PanelHead title={longDay(selected)} sub={selected === today ? "Aujourd'hui" : undefined} onClose={closeSheet}>
        <button type="button" className="jc-cta g" onClick={() => add()}><Plus size={14} weight="bold" />Ajouter</button>
      </PanelHead>
      {error && <p className="jc-err" role="alert" style={{ padding: '12px 20px 0' }}>{error}</p>}
      <DayBody {...data} date={selected} stays={stays} slots={slots} events={shownEvents} next={nextMoves(stays, selected)} onAdd={add} onPick={phone && mode === 'month' ? () => startPick(selected) : undefined}
        onEdit={e => openForm({ cat: catToDisplay(e.category) as FormCat, start: e.date, end: e.end_date ?? e.date, title: e.title, t0: e.start_time ?? '', t1: e.end_time ?? '', logementId: e.logement_id ?? (e.category === 'menage' ? logementOptions.find(l => normNom(e.title) === `ménage · ${normNom(l.nom)}`)?.id : undefined) ?? '', desc: e.description ?? '' }, { editing: e })}
        onDelete={removeEvent} empty={showConnect && phone === false && !sheet ? connect : undefined} />
    </>
  }

  const planToday = <button type="button" className="jc-chip" onClick={() => { setPlanFrom(today); setSelected(today); setRange(null); setView({ t: 'day' }) }}>Aujourd&apos;hui</button>
  const toggleSearch = () => { setShowSearch(v => !v); if (showSearch) setSearch('') }
  const jourMois = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
  const nuits = range ? Math.round((Date.parse(range.end) - Date.parse(range.start)) / 86_400_000) : 0

  const iconBtn = (id: NonNullable<typeof menu>, label: string, icon: React.ReactNode, tour?: string) => (
    <button type="button" className={`jc-rb${id === 'more' ? '' : ' jc-pc'}${menu === id || (id === 'more' && (menu === 'share' || (phone && menu))) ? ' on' : ''}`} title={label} aria-label={label} aria-expanded={menu === id} data-tour={tour} onClick={() => setMenu(menu === id ? null : id)}>{icon}</button>
  )

  return (
    <div className="jc-vars jc-root">
      <InlineStyle css={CANAL_CSS + CAL_CSS + PLAN_CSS + FORM_CSS} />
      {dialog}
      <div className="jc-card">
        <div className="jc-main">
          <div className={`jc-tb${canPlan ? ' p3' : ''}`} ref={tools}>
            {mode === 'list' ? <h2 className="jc-nav" data-tour="calendrier-monthnav" style={{ padding: '7px 0' }}>À venir</h2> : mode === 'planning' ? <div className="jc-nav" data-tour="calendrier-monthnav" style={{ display: 'flex', alignItems: 'center' }}>
              <button type="button" className="jc-rb" onClick={() => stepPlan(-1)} aria-label="Semaine précédente"><CaretLeft size={16} weight="bold" /></button>
              <h2 aria-live="polite">{planTitle}</h2>
              <button type="button" className="jc-rb" onClick={() => stepPlan(1)} aria-label="Semaine suivante"><CaretRight size={16} weight="bold" /></button>
            </div> : <div className="jc-nav" data-tour="calendrier-monthnav" style={{ display: 'flex', alignItems: 'center' }}>
              <button type="button" className="jc-rb" onClick={() => step(-1)} aria-label="Mois précédent"><CaretLeft size={16} weight="bold" /></button>
              <h2 aria-live="polite">{MONTHS_FR[month]}{monthsShown === 2 && ` et ${MONTHS_FR[second.m].toLowerCase()}`}<span className={monthsShown === 2 ? 'jc-year' : undefined}> {year}</span></h2>
              <button type="button" className="jc-rb" onClick={() => step(1)} aria-label="Mois suivant"><CaretRight size={16} weight="bold" /></button>
            </div>}
            {mode === 'planning' && planFrom !== today && <span className="jc-nav">{planToday}</span>}
            {elsewhere && mode === 'month' && <button type="button" className="jc-chip" onClick={() => { goTo(today); setSelected(today); setRange(null); setView({ t: 'day' }) }}>Aujourd&apos;hui</button>}
            <span className="jc-lg">{scopeChip}</span>
            <span className="jc-sp" />
            <div className="jc-seg" data-tour="calendrier-views" role="group" aria-label="Affichage">
              <button type="button" className={mode === 'month' ? 'on' : ''} aria-pressed={mode === 'month'} onClick={() => changeMode('month')}>Mois</button>
              <button type="button" className={mode === 'list' ? 'on' : ''} aria-pressed={mode === 'list'} onClick={() => changeMode('list')}>Liste</button>
              {canPlan && <button type="button" className={mode === 'planning' ? 'on' : ''} aria-pressed={mode === 'planning'} onClick={() => changeMode('planning')}>Planning</button>}
            </div>
            {mode === 'month' && (
              <div className="jc-seg jc-n12" role="group" aria-label="Nombre de mois">
                {([1, 2] as const).map(n => <button key={n} type="button" className={monthsShown === n ? 'on' : ''} aria-label={`${n} mois`} aria-pressed={monthsShown === n} onClick={() => setMonths(n)}>{n === 1 ? '1' : <>2<span className="jc-mo"> mois</span></>}</button>)}
              </div>
            )}
            {icalFeeds.length > 0 && iconBtn('sync', 'Synchronisation', <><ArrowsClockwise size={18} style={syncing ? { animation: 'jcSpin .8s linear infinite' } : undefined} /><span className="jc-dot" style={{ position: 'absolute', right: 5, top: 5, background: '#2F9E5B' }} /></>, phone ? undefined : 'calendrier-ical')}
            <button type="button" className={`jc-rb jc-pc${showSearch ? ' on' : ''}`} title="Rechercher" aria-label="Rechercher" aria-expanded={showSearch} onClick={toggleSearch}><MagnifyingGlass size={18} /></button>
            {iconBtn('filter', 'Filtres', <><Funnel size={18} weight={activeFilters ? 'fill' : 'regular'} />{activeFilters > 0 && <span className="jc-badge">{activeFilters}</span>}</>)}
            {iconBtn('more', "Plus d'actions", <><DotsThree size={22} weight="bold" />{activeFilters > 0 && <span className="jc-badge jc-tel">{activeFilters}</span>}</>, phone || icalFeeds.length === 0 ? 'calendrier-ical' : undefined)}

            {menu === 'sync' && (
              <div className="jc-pop">
                <h3>Calendriers connectés</h3>
                {icalFeeds.map(f => {
                  const n = icalEvents.filter(e => e.feed_id === f.id).length
                  return <div className="jc-row" key={f.id} style={{ padding: '7px 0' }}><span className="jc-dot" style={{ background: f.color }} /><span className="jc-x">{f.name.replace(" \u2014 ", " · ")}{multi && !scope && f.logement && !f.name.includes(f.logement) && <> · {f.logement}</>}<small>{!f.logement && <>Relié à aucun logement. </>}{n} événement{n > 1 ? 's' : ''} · {f.last_synced ? new Date(f.last_synced).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }) : 'jamais synchronisé'}</small></span><button type="button" className="jc-lnk del" disabled={pending} onClick={() => unplug(f)}>Débrancher</button></div>
                })}
                {syncMsg && <p className={syncMsg.ok ? undefined : 'jc-err'} style={{ margin: 0, fontSize: 13 }} role="status">{syncMsg.text}</p>}
                <button type="button" className="jc-cta g" disabled={syncing} onClick={syncAll}><ArrowsClockwise size={14} weight="bold" />{syncing ? 'Synchronisation…' : 'Tout synchroniser'}</button>
                <button type="button" className="jc-lnk" style={{ justifyContent: 'center' }} onClick={openConnect}>Connecter un autre calendrier</button>
              </div>
            )}
            {menu === 'filter' && (
              <div className="jc-pop">
                <h3>Afficher</h3>
                <div className="jc-wrap">{FILTERS.map(f => <button key={f.id} type="button" className={`jc-chip${filter === f.id ? ' on' : ''}`} aria-pressed={filter === f.id} onClick={() => { setFilter(f.id); setHidden(new Set()); save(LS_HIDDEN, '[]') }}>{f.label}</button>)}</div>
                {(sources.length > 0 || contractEvents.length > 0 || sejours.length > 0) && <h3>Sources</h3>}
                {[...(contractEvents.length > 0 || sejours.length > 0 ? [['internal', 'Mes séjours']] : []), ...sources].map(([k, l]) => (
                  <button key={k} type="button" className="jc-mi" aria-pressed={!hidden.has(k)} onClick={() => toggleSource(k)}><span className={`jc-ck${hidden.has(k) ? '' : ' on'}`}><Check size={12} weight="bold" style={{ color: 'inherit' }} /></span>{l}</button>
                ))}
                {hidden.size > 0 && <button type="button" className="jc-lnk" onClick={() => { setHidden(new Set()); save(LS_HIDDEN, '[]') }}>Tout réafficher</button>}
              </div>
            )}
            {menu === 'more' && (
              <div className="jc-pop" style={{ padding: 8, gap: 0 }}>
                {/* Téléphone : ces trois outils sont ici, la barre du haut tient sur une ligne */}
                <div className="jc-tel">
                  <button type="button" className="jc-mi" onClick={() => { setMenu(null); toggleSearch() }}><MagnifyingGlass size={18} /><span>{showSearch ? 'Fermer la recherche' : 'Rechercher'}<small>Un voyageur, un logement</small></span></button>
                  <button type="button" className="jc-mi" onClick={() => setMenu('filter')}><Funnel size={18} /><span>Filtrer<small>{activeFilters ? `${activeFilters} filtre${activeFilters > 1 ? 's' : ''} en place` : 'Choisir ce qui s’affiche'}</small></span></button>
                  {icalFeeds.length > 0 && <button type="button" className="jc-mi" onClick={() => setMenu('sync')}><ArrowsClockwise size={18} /><span>Synchroniser<small>{icalFeeds.length} calendrier{icalFeeds.length > 1 ? 's' : ''} connecté{icalFeeds.length > 1 ? 's' : ''}</small></span></button>}
                </div>
                <button type="button" className="jc-mi" onClick={openConnect}><LinkSimple size={18} /><span>Connecter un calendrier<small>Airbnb, Booking, Vrbo</small></span></button>
                <button type="button" className="jc-mi" onClick={() => { setQuick(''); setMenu(null) }}><Lightning size={18} /><span>Saisie rapide<small>Écris « RDV plombier vendredi 14h »</small></span></button>
                <button type="button" className="jc-mi" onClick={() => setMenu('share')}><Share size={18} /><span>Partager mon calendrier<small>Google Agenda, Apple, Outlook</small></span></button>
                <button type="button" className="jc-mi" onClick={() => { setMenageOpen(true); setMenu(null) }}><Broom size={18} /><span>Partager le planning ménage<small>PDF, WhatsApp, lien</small></span></button>
                <button type="button" className="jc-mi" onClick={startTour}><Question size={18} /><span>Comment ça marche<small>La visite guidée</small></span></button>
              </div>
            )}
            {menu === 'share' && (
              <div className="jc-pop">
                <h3>Partager mon calendrier</h3>
                <small>Colle ce lien dans Google Agenda, Apple Calendar, Outlook ou Notion : tes séjours et rendez-vous s&apos;y mettent à jour tout seuls.</small>
                {token ? <>
                  <input className="jc-in" readOnly value={exportUrl} onFocus={e => e.target.select()} aria-label="Lien de ton calendrier" style={{ fontSize: 13 }} />
                  <button type="button" className="jc-cta g" onClick={async () => { try { await navigator.clipboard.writeText(exportUrl); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* presse-papiers indisponible */ } }}>{copied ? <><Check size={14} weight="bold" />Copié</> : <><Copy size={14} weight="bold" />Copier le lien</>}</button>
                  {partage && <small>Ce lien ouvrait aussi le planning de ton équipe de ménage. Pour protéger tes voyageurs, il montre les dates et les logements, sans les noms. Pour les retrouver dans ton agenda, crée un nouveau lien et colle-le à la place de l&apos;ancien.</small>}
                  <button type="button" className="jc-lnk" disabled={pending} onClick={newToken}>Créer un nouveau lien</button>
                </> : <button type="button" className="jc-cta g" disabled={pending} onClick={newToken}>{pending ? 'Création…' : 'Créer le lien'}</button>}
              </div>
            )}
          </div>

          {quick !== null && (
            <form className="jc-line" onSubmit={e => { e.preventDefault(); submitQuick() }}>
              <input className="jc-in" autoFocus value={quick} onChange={e => setQuick(e.target.value)} placeholder="Ménage demain 10h, RDV plombier vendredi 14h" aria-label="Saisie rapide" />
              <button type="submit" className="jc-cta g" disabled={pending || !quick.trim()}>Créer</button>
              <button type="button" className="jc-rb" onClick={() => setQuick(null)} aria-label="Fermer la saisie rapide"><X size={16} weight="bold" /></button>
            </form>
          )}
          {(showSearch || (mode === 'planning' && beaucoup)) && (
            <div className="jc-line">
              <input className="jc-in" autoFocus={showSearch && !searchParams?.get('logement')} value={search} onChange={e => setSearch(e.target.value)} placeholder={mode === 'planning' ? 'Logement, propriétaire, voyageur' : 'Voyageur, logement…'} aria-label="Rechercher dans le calendrier" />
              {(showSearch || search) && <button type="button" className="jc-rb" onClick={() => { setSearch(''); setShowSearch(false) }} aria-label="Effacer la recherche"><X size={16} weight="bold" /></button>}
            </div>
          )}
          {showConnect && <div className="jc-go-ph">{connect}</div>}

          <div className="jc-scroll">
            {mode === 'list' ? (
              <ListView stays={stays} slots={slots} events={shownEvents} today={today} isDone={isDone} nomOf={nomOf} onStay={openStay} onDay={openDay} />
            ) : mode === 'planning' ? (
              <>
                <div className="jc-plnav">
                  <button type="button" className="jc-rb" onClick={() => stepPlan(-1)} aria-label="Semaine précédente"><CaretLeft size={16} weight="bold" /></button>
                  {planTitle}
                  <button type="button" className="jc-rb" onClick={() => stepPlan(1)} aria-label="Semaine suivante"><CaretRight size={16} weight="bold" /></button>
                  {planFrom !== today && planToday}
                </div>
                <PlanningView
                  from={planFrom} days={planDays} today={today} selected={view.t === 'form' ? null : selected} q={q} logements={logementOptions} stays={stays} slots={slots}
                  blockedEvents={blockedEvents} hidden={hidden} isDone={isDone} needs={needs} onDay={openDay} onStay={openStay}
                  onFree={(id, d) => { setSelected(d); openForm({ cat: 'sejour', start: d, end: shiftDay(d, 1), ...(id ? { logementId: id } : {}) }) }}
                />
              </>
            ) : (
              <>
                <div className="jc-dow-s" aria-hidden>{DAYS_FR.map(d => <span key={d}>{d}</span>)}</div>
                <div ref={grid} className={`jc-months jc-grid n${monthsShown}${multi && !scope ? ' jc-multi' : ''}${ghost ? ' jc-ghost' : ''}`}>
                  <button type="button" className="jc-more" onClick={() => { step(-1); setPhoneMonths(n => n + 1) }}>Voir {MONTHS_FR[addMonths(year, month, -1).m].toLowerCase()}</button>
                  {months.map(x => (
                    <MonthGrid key={`${x.y}-${x.m}`} year={x.y} month={x.m} around={phone === false && monthsShown === 1} today={today} selected={view.t === 'form' ? null : selected} range={range} blocked={blocked} items={items} both={multi && !scope} menages={menages} onDay={onDay} onBar={onBar} />
                  ))}
                  <button type="button" className="jc-more" onClick={() => setPhoneMonths(n => n + 3)}>Voir 3 mois de plus</button>
                </div>
              </>
            )}
          </div>
        </div>

        {(pick || dragging) && range && (
          <div className="jc-pick" role="status">
            <span>{pick && !dragging ? <><b>{jourMois(pick)}</b>Touche le dernier jour</> : nuits ? <><b>{jourMois(range.start)} au {jourMois(range.end)}</b>{nuits} nuit{nuits > 1 ? 's' : ''}</> : <><b>{jourMois(range.start)}</b>Glisse jusqu&apos;au dernier jour</>}</span>
            {pick && !dragging && <button type="button" onClick={stopPick} aria-label="Annuler le choix des dates"><X size={16} weight="bold" /></button>}
          </div>
        )}
        <div className={`jc-veil${sheet ? ' open' : ''}`} onClick={closeSheet} />
        <aside ref={panel} className={`jc-pn${sheet ? ' open' : ''}`} aria-label="Détail du jour">{body}</aside>
      </div>

      {resaModal && (
        <QuickSejourModal
          voyageurs={quickVoyageurs} logements={logementOptions} onClose={() => setResaModal(null)}
          defaults={{ logementNom: resaModal.logementNom, dateArrivee: resaModal.dateArrivee, dateDepart: resaModal.dateDepart }}
          platform={resaModal.platform} onSaved={() => { setResaModal(null); backToDay() }}
        />
      )}
      {menageOpen && (
        <MenageExportModal
          slots={menageSlots} doneIds={new Set(menageSlots.filter(isDone).map(m => m.id))}
          logementNames={[...(scope ? [scope.nom] : []), ...noms.filter(n => n && normNom(n) !== normNom(scope?.nom))]} scopeNom={scope?.nom ?? null}
          logementIdByName={Object.fromEntries(logementOptions.filter(l => l.nom).map(l => [l.nom, l.id]))}
          appUrl={appUrl} menageToken={menageToken} hostName={hostName} onClose={() => setMenageOpen(false)} onSlotsChanged={() => router.refresh()}
        />
      )}
    </div>
  )
}

export type { CalEvent } from './calendrier-shared'
