// Trouver des voyageurs : nuits libres des quatre semaines et choix des nuits
// à remplir (25/12/2026). Pur, testé dans nuits.test.ts.
import { diffDays, shiftDay } from '@/lib/calendar/stays'

/** Nuits à remplir : jour d'arrivée et jour de départ */
export interface Nuits { du: string; au: string }
export const JOURS_AFFICHES = 28

const jourSemaine = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay()
/** Lundi de la semaine du jour donné */
export const lundiDe = (d: string) => shiftDay(d, -((jourSemaine(d) + 6) % 7))
export const joursAffiches = (today: string) => Array.from({ length: JOURS_AFFICHES }, (_, i) => shiftDay(lundiDe(today), i))

/** Nuits prises de `arrivee` à `depart` (jour du départ exclu), limitées à la période affichée */
export function nuitsPrises(stays: Array<{ arrivee: string; depart: string | null }>, today: string): string[] {
  const out = new Set<string>()
  for (const d of joursAffiches(today)) if (stays.some(s => s.arrivee <= d && d < (s.depart && s.depart > s.arrivee ? s.depart : shiftDay(s.arrivee, 1)))) out.add(d)
  return [...out]
}

/** Suites de nuits libres, à partir de demain (on ne remplit plus la nuit de ce soir par un message) */
export function periodesLibres(prises: string[], today: string): Nuits[] {
  const p = new Set(prises), out: Nuits[] = []
  let du: string | null = null
  const jours = joursAffiches(today)
  for (const d of jours) {
    const libre = d > today && !p.has(d)
    if (libre) du ??= d
    else if (du) { out.push({ du, au: d }); du = null }
  }
  if (du) out.push({ du, au: shiftDay(jours[jours.length - 1], 1) })
  return out
}

export const nbNuits = (n: Nuits) => diffDays(n.du, n.au)

/** Une suite courte est proposée entière ; une longue, sur son premier week-end (vendredi au lundi) */
export function propositionDans(p: Nuits): Nuits {
  if (nbNuits(p) <= 7) return p
  for (let d = p.du; diffDays(d, p.au) >= 3; d = shiftDay(d, 1)) if (jourSemaine(d) === 5) return { du: d, au: shiftDay(d, 3) }
  return { du: p.du, au: shiftDay(p.du, 3) }
}
/** Les nuits à remplir en premier : la première suite d'au moins 2 nuits, sinon la première */
export function propositionDuMoment(prises: string[], today: string): Nuits | null {
  const l = periodesLibres(prises, today)
  const p = l.find(x => nbNuits(x) >= 2) ?? l[0]
  return p ? propositionDans(p) : null
}

/** Touche sur le calendrier : toujours l'arrivée puis le départ. Une nuit isolée se prend en une fois. */
export function toucher(d: string, arrivee: string | null, prises: string[], today: string): { arrivee: string | null; sel: Nuits | null } {
  const periodes = periodesLibres(prises, today)
  if (arrivee) {
    const p = periodes.find(x => x.du <= arrivee && arrivee < x.au)
    if (p && d > arrivee && d <= p.au) return { arrivee: null, sel: { du: arrivee, au: d } }
  }
  const p = periodes.find(x => x.du <= d && d < x.au)
  if (!p) return { arrivee, sel: null }
  return nbNuits(p) === 1 ? { arrivee: null, sel: p } : { arrivee: d, sel: null }
}

/** Glissé d'un jour à l'autre, dans les deux sens : arrivée le premier, départ le dernier, sans passer sur une nuit prise */
export function glisser(de: string, a: string, prises: string[], today: string): Nuits | null {
  const p = periodesLibres(prises, today).find(x => x.du <= de && de < x.au)
  if (!p || de === a) return null
  const du = a < de ? (a < p.du ? p.du : a) : de
  const au = a < de ? de : a > p.au ? p.au : a
  return du < au ? { du, au } : null
}

const fr = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
const num = (d: string) => (d.slice(8) === '01' ? '1er' : String(Number(d.slice(8))))
/** « du 8 au 11 janvier », ou « du vendredi 8 au lundi 11 janvier » avec `jours` */
export function duAuCourt(n: Nuits, jours = false): string {
  const j = (d: string) => (jours ? `${fr(d, { weekday: 'long' })} ` : '')
  const memeMois = n.du.slice(0, 7) === n.au.slice(0, 7)
  return `du ${j(n.du)}${num(n.du)}${memeMois ? '' : ` ${fr(n.du, { month: 'long' })}`} au ${j(n.au)}${num(n.au)} ${fr(n.au, { month: 'long' })}`
}
export const nuitsTexte = (n: Nuits) => { const k = nbNuits(n); return `${k} nuit${k > 1 ? 's' : ''}` }
export const jourLong = (d: string) => fr(d, { weekday: 'long', day: 'numeric', month: 'long' })

/** « en semaine », « week-end » ou « escapade », selon les nuits choisies */
export function moment(n: Nuits): 'semaine' | 'weekend' | 'escapade' {
  const nuits = Array.from({ length: Math.min(nbNuits(n), 14) }, (_, i) => jourSemaine(shiftDay(n.du, i)))
  const we = nuits.filter(j => j === 5 || j === 6).length
  if (!we) return 'semaine'
  return nuits.length <= 3 ? 'weekend' : 'escapade'
}

/** « aujourd'hui », « hier », « il y a 6 jours » */
export function ilYA(d: string, today: string): string {
  const k = diffDays(d, today)
  return k <= 0 ? 'aujourd’hui' : k === 1 ? 'hier' : `il y a ${k} jours`
}
