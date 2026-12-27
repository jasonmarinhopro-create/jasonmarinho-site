// Périodes de la page Trafic & SEO (26/12/2026) : des semaines complètes, du
// lundi au dimanche, jamais une semaine en cours comparée à une semaine
// entière. Google a 2 jours de retard : une semaine n'apparaît qu'une fois
// connue des deux côtés (le mardi suivant). Pur et testé.
import { addDays, GSC_LAG_DAYS, type Period } from './rules'

export type Duree = 'semaine' | 'mois'
export const DUREES: Array<{ key: Duree; label: string }> = [
  { key: 'semaine', label: 'La semaine' },
  { key: 'mois', label: '4 semaines' },
]

/** Anciennes adresses comprises (7j, 28j, 30j, 3m, 90j, tout) */
export function parseDuree(v: string | null | undefined): Duree {
  return v === 'mois' || v === '28j' || v === '30j' || v === '3m' || v === '90j' || v === 'tout' ? 'mois' : 'semaine'
}

export function semainesCompletes(duree: Duree, today: string): Period {
  const connu = addDays(today, -GSC_LAG_DAYS)
  const jour = new Date(`${connu}T12:00:00Z`).getUTCDay() // 0 = dimanche
  const end = addDays(connu, -jour)
  const days = duree === 'mois' ? 28 : 7
  const start = addDays(end, -(days - 1))
  return { key: duree === 'mois' ? '28j' : '7j', days, start, end, prevStart: addDays(start, -days), prevEnd: addDays(start, -1) }
}

/** Décalage de Paris à midi ce jour-là, en heures (1 en hiver, 2 en été) */
function decalageParis(day: string): number {
  const h = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(new Date(`${day}T12:00:00Z`))
  return Number(h) - 12
}
export const debutJourParis = (day: string) => `${day}T00:00:00+0${decalageParis(day)}:00`
export const finJourParis = (day: string) => `${day}T23:59:59+0${decalageParis(day)}:00`

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
/** « du 14 au 20 décembre », « du 30 novembre au 27 décembre » */
export function periodeEnClair(p: Pick<Period, 'start' | 'end'>): string {
  const [, m1, j1] = p.start.split('-').map(Number), [, m2, j2] = p.end.split('-').map(Number)
  const jour = (j: number) => (j === 1 ? '1er' : String(j))
  return m1 === m2 ? `du ${jour(j1)} au ${j2} ${MOIS[m2 - 1]}` : `du ${jour(j1)} ${MOIS[m1 - 1]} au ${jour(j2)} ${MOIS[m2 - 1]}`
}
