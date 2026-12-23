// Séjours du Calendrier (23/12/2026, maquette validée par Jason) : une seule
// forme pour un contrat, un séjour saisi ou une réservation importée, puis le
// placement des barres dans une semaine. Calcul pur, sans date « maintenant ».

import { eventIsFor } from '@/lib/logements/scope'

export type Canal = 'direct' | 'airbnb' | 'booking' | 'vrbo' | 'driing' | 'autre'

export const CANAL_LABEL: Record<Canal, string> = {
  direct: 'Direct', airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo', driing: 'Driing', autre: 'Synchro',
}

export function canalOf(raw: string | null | undefined, fallback: Canal = 'direct'): Canal {
  const s = (raw ?? '').toLowerCase()
  if (!s) return fallback
  if (s.includes('airbnb')) return 'airbnb'
  if (s.includes('booking')) return 'booking'
  if (s.includes('driing')) return 'driing'
  if (s.includes('vrbo') || s.includes('abritel') || s.includes('homeaway')) return 'vrbo'
  return fallback
}

export interface Stay {
  /** contract-<id>, sejour-<id> ou ical-<id> */
  key: string
  kind: 'contract' | 'sejour' | 'ical'
  id: string
  who: string
  logement: string
  /** Jour d'arrivée */
  start: string
  /** Jour de départ */
  end: string
  canal: Canal
  montant: number | null
  voyageurId: string | null
  /** Réservation importée : seules les dates sont connues */
  guestMissing: boolean
}

export function diffDays(from: string, to: string): number {
  return Math.round((Date.parse(to + 'T12:00:00Z') - Date.parse(from + 'T12:00:00Z')) / 86_400_000)
}

export function shiftDay(date: string, n: number): string {
  const t = new Date(date + 'T12:00:00Z')
  t.setUTCDate(t.getUTCDate() + n)
  return t.toISOString().slice(0, 10)
}

export const nightsOfStay = (s: { start: string; end: string }) => Math.max(0, diffDays(s.start, s.end))

// ─── Barres d'une semaine ─────────────────────────────────────────────────

export interface BarItem {
  key: string
  start: string
  end: string
  /** 'stay' : du milieu du jour d'arrivée au milieu du départ ; 'days' : jours entiers */
  span: 'stay' | 'days'
  /** Ligne souhaitée (une par logement) */
  lane: number
}

export interface PlacedBar<T extends BarItem> {
  item: T
  /** Bords en jours depuis le lundi (0 à 7, demi-journées comprises) */
  x0: number
  x1: number
  row: number
  openStart: boolean
  openEnd: boolean
}

/** Place les barres d'une semaine. lo et hi bornent les jours dessinés
 *  (premier et dernier jour du mois quand les jours voisins sont vides).
 *  Chaque logement garde sa ligne ; en cas de chevauchement, la barre prend la
 *  première ligne libre : aucun séjour n'est jamais caché. */
export function layoutWeek<T extends BarItem>(items: T[], monday: string, lo: string, hi: string): { bars: PlacedBar<T>[]; rows: number } {
  const bars: PlacedBar<T>[] = []
  const used: Array<Array<[number, number]>> = []
  const free = (row: number, x0: number, x1: number) =>
    (used[row] ?? []).every(([a, b]) => x1 <= a + 0.01 || x0 >= b - 0.01)

  const visible = items
    .filter(i => i.start <= hi && i.end >= lo)
    .sort((a, b) => (a.span === b.span ? 0 : a.span === 'stay' ? -1 : 1) || a.lane - b.lane || a.start.localeCompare(b.start) || a.key.localeCompare(b.key))

  for (const item of visible) {
    const openStart = item.start < lo
    const openEnd = item.end > hi
    const half = item.span === 'stay' && item.end > item.start ? 0.5 : 0
    const x0 = openStart ? diffDays(monday, lo) : diffDays(monday, item.start) + half
    const x1 = openEnd ? diffDays(monday, hi) + 1 : diffDays(monday, item.end) + (half || 1)
    let row = item.lane
    if (!free(row, x0, x1)) for (row = 0; !free(row, x0, x1); row++);
    ;(used[row] ??= []).push([x0, x1])
    bars.push({ item, x0, x1, row, openStart, openEnd })
  }
  return { bars, rows: bars.reduce((m, b) => Math.max(m, b.row + 1), 0) }
}

/** Au-delà de 4 logements, une ligne fixe par logement ferait des semaines
 *  très hautes : les barres se tassent alors sur les premières lignes libres. */
export const MAX_FIXED_LANES = 4

export function lanesOf(names: string[]): (logement: string) => number {
  const norm = (n: string) => n.trim().toLowerCase()
  const uniq = Array.from(new Set(names.map(norm).filter(Boolean)))
  if (uniq.length > MAX_FIXED_LANES) return () => 0
  return name => Math.max(0, uniq.indexOf(norm(name)))
}

// ─── Panneau du jour ──────────────────────────────────────────────────────

export interface NextMove { date: string; type: 'arrive' | 'part'; stay: Stay }

/** Prochains départs et arrivées après un jour donné */
export function nextMoves(stays: Stay[], after: string, max = 4, days = 14): NextMove[] {
  const limit = shiftDay(after, days)
  const out: NextMove[] = []
  for (const stay of stays) {
    if (stay.end > after && stay.end <= limit) out.push({ date: stay.end, type: 'part', stay })
    if (stay.start > after && stay.start <= limit) out.push({ date: stay.start, type: 'arrive', stay })
  }
  return out
    .sort((a, b) => a.date.localeCompare(b.date) || (a.type === b.type ? a.stay.key.localeCompare(b.stay.key) : a.type === 'part' ? -1 : 1))
    .slice(0, max)
}

export interface StayTodo { key: 'contrat_signe' | 'solde_recu' | 'instructions_envoyees' | 'avis_demande'; label: string }

/** Ce qui reste à faire sur un séjour avec contrat, au bon moment seulement
 *  (mêmes délais que l'ancienne liste « À traiter » du calendrier) */
export function contractTodos(stay: { start: string; end: string }, checklist: Record<string, boolean>, today: string): StayTodo[] {
  const before = diffDays(today, stay.start)
  const after = diffDays(stay.end, today)
  const out: StayTodo[] = []
  if (before >= 0 && before <= 7 && !checklist.contrat_signe) out.push({ key: 'contrat_signe', label: 'Contrat non signé' })
  if (before >= 0 && before <= 3 && !checklist.solde_recu) out.push({ key: 'solde_recu', label: 'Solde non reçu' })
  if (before >= 0 && before <= 2 && !checklist.instructions_envoyees) out.push({ key: 'instructions_envoyees', label: "Instructions d'arrivée à envoyer" })
  if (after >= 1 && after <= 3 && !checklist.avis_demande) out.push({ key: 'avis_demande', label: 'Avis à demander' })
  return out
}

/** Un ménage est « fait » quand un événement ménage [FAIT] existe ce jour-là pour ce logement */
export function menageDone(
  events: Array<{ category: string; date: string; title: string | null; description: string | null; logement_id?: string | null }>,
  date: string, logement: string, tousLesNoms: string[] = [], logementId: string | null = null,
): boolean {
  return events.some(e => e.category === 'menage' && e.date === date
    && (e.description ?? '').includes('[FAIT]') && eventIsFor(e, { id: logementId, nom: logement }, tousLesNoms))
}
