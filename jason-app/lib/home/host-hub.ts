// Accueil hôte en grille (maquette validée par Jason le 22/12/2026) :
// calculs purs de la semaine en lignes (une ligne par logement), du niveau
// d'apprenant et des colonnes de revenus. Testé dans host-hub.test.ts.

export type StayCanal = 'direct' | 'airbnb' | 'booking' | 'autre'

export interface HubStayIn {
  id: string
  logement: string | null
  arrivee: string
  /** Jour du départ (dernière nuit + 1), null si inconnu */
  depart: string | null
  label: string
  canal: StayCanal
}

export interface HubMenageIn { date: string; logement: string; time: string; done?: boolean }

export interface WeekBar {
  id: string
  label: string
  canal: StayCanal
  /** Position et largeur en % de la ligne */
  left: number
  width: number
  /** Le séjour commence avant le premier jour affiché / finit après le dernier */
  openStart: boolean
  openEnd: boolean
  arrivee: string
  depart: string | null
}

export interface WeekMenage { left: number; date: string; time: string; done: boolean }
export interface WeekRow { logement: string; bars: WeekBar[]; menages: WeekMenage[] }

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
function diffDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000)
}
const norm = (s: string | null | undefined) => (s ?? '').trim().toLowerCase()

export function weekDays(today: string, n = 7): string[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i))
}

/**
 * Semaine en lignes : un séjour va du milieu de son jour d'arrivée au milieu
 * de son jour de départ (arrivée l'après-midi, départ le matin). Les ménages
 * sont posés au milieu de leur jour. Les logements inconnus forment leur
 * propre ligne ; au-delà de maxRows, les lignes restantes sont comptées.
 */
export function weekRows(
  stays: HubStayIn[], logements: string[], menages: HubMenageIn[], today: string, n = 7, maxRows = 5,
): { rows: WeekRow[]; hidden: number } {
  const order: string[] = []
  const byKey = new Map<string, WeekRow>()
  const rowFor = (name: string | null | undefined): WeekRow => {
    const label = (name ?? '').trim() || 'Autre logement'
    const k = norm(label)
    let r = byKey.get(k)
    if (!r) { r = { logement: label, bars: [], menages: [] }; byKey.set(k, r); order.push(k) }
    return r
  }
  for (const l of logements) rowFor(l)

  for (const s of stays) {
    const start = diffDays(today, s.arrivee) + 0.5
    const end = s.depart ? diffDays(today, s.depart) + 0.5 : start + 1
    if (end <= 0 || start >= n || end <= start) continue
    const a = Math.max(0, start)
    const b = Math.min(n, end)
    rowFor(s.logement).bars.push({
      id: s.id, label: s.label, canal: s.canal,
      left: (a / n) * 100, width: ((b - a) / n) * 100,
      openStart: start < 0, openEnd: end > n,
      arrivee: s.arrivee, depart: s.depart,
    })
  }
  for (const m of menages) {
    const i = diffDays(today, m.date)
    if (i < 0 || i >= n) continue
    rowFor(m.logement).menages.push({ left: ((i + 0.5) / n) * 100, date: m.date, time: m.time, done: !!m.done })
  }

  const rows = order.map(k => byKey.get(k) as WeekRow)
  rows.forEach(r => r.bars.sort((x, y) => x.left - y.left))
  // Les logements occupés d'abord quand il faut en cacher
  const sorted = rows.length > maxRows
    ? [...rows].sort((x, y) => (y.bars.length + y.menages.length) - (x.bars.length + x.menages.length))
    : rows
  return { rows: sorted.slice(0, maxRows), hidden: Math.max(0, rows.length - maxRows) }
}

/** La nuit du jour d est déjà réservée (le jour d'un départ reste libre) */
export function nuitPrise(bars: Array<Pick<WeekBar, 'arrivee' | 'depart'>>, d: string): boolean {
  return bars.some(b => b.arrivee <= d && d < (b.depart ?? addDays(b.arrivee, 1)))
}

/** Niveaux d'apprenant : mêmes seuils que la page Formations (FormationsHub, 24/11/2026) */
export const LEARNER_LEVELS = [
  { min: 0, name: 'Curieux' },
  { min: 5, name: 'Apprenti' },
  { min: 20, name: 'Confirmé' },
  { min: 50, name: 'Expert' },
  { min: 120, name: 'Maître hôte' },
] as const

export function levelFor(lessonsDone: number): { name: string; next: string | null; remaining: number } {
  let i = 0
  for (let k = 0; k < LEARNER_LEVELS.length; k++) if (lessonsDone >= LEARNER_LEVELS[k].min) i = k
  const next = LEARNER_LEVELS[i + 1]
  return { name: LEARNER_LEVELS[i].name, next: next?.name ?? null, remaining: next ? next.min - lessonsDone : 0 }
}

/** Hauteur de chaque colonne en % de la plus haute (au moins 4 % pour un mois non nul) */
export function barHeights(values: number[]): number[] {
  const max = Math.max(0, ...values)
  if (max <= 0) return values.map(() => 0)
  return values.map(v => (v <= 0 ? 0 : Math.max(4, Math.round((v / max) * 100))))
}

/** Prochain loyer attendu (pour ne jamais afficher « 0 € encaissé » tout seul) */
export function nextIncome(lines: Array<{ date: string; brut: number; horsRevenus?: boolean }>, today: string): { amount: number; date: string } | null {
  const next = lines
    .filter(l => !l.horsRevenus && l.date > today && l.brut > 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0]
  return next ? { amount: next.brut, date: next.date } : null
}

/**
 * Dates libres d'un logement dans les prochains jours, d'après les séjours
 * connus : périodes d'au moins une nuit, `to` étant le jour du départ.
 */
export function freeRanges(
  stays: Array<{ logement: string | null; arrivee: string; depart: string | null }>,
  logement: string, today: string, horizon = 45, max = 3,
): Array<{ from: string; to: string }> {
  const mine = stays.filter(s => norm(s.logement) === norm(logement))
  const busy = (d: string) => mine.some(s => s.arrivee <= d && d < (s.depart ?? addDays(s.arrivee, 1)))
  const out: Array<{ from: string; to: string }> = []
  let from: string | null = null
  for (let i = 0; i <= horizon && out.length < max; i++) {
    const d = addDays(today, i)
    const free = i < horizon && !busy(d)
    if (free && !from) from = d
    if (!free && from) { out.push({ from, to: d }); from = null }
  }
  return out
}

/** « du 3 au 7 janvier » (dates AAAA-MM-JJ) */
export function rangeLabel(from: string, to: string): string {
  const fmt = (d: string, month: boolean) => {
    const dt = new Date(`${d}T12:00:00Z`)
    const day = dt.getUTCDate()
    const label = day === 1 ? '1er' : String(day)
    return month ? `${label} ${dt.toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' })}` : label
  }
  return `du ${fmt(from, from.slice(0, 7) !== to.slice(0, 7))} au ${fmt(to, true)}`
}
