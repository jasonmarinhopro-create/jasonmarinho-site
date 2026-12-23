// Chiffres et mise en page de Mes réservations (23/12/2026). Calcul pur.
import { diffDays, shiftDay } from '@/lib/calendar/stays'

export interface ResaLike { date_arrivee: string; date_depart: string; montant: number | null }

const nights = (r: ResaLike) => Math.max(0, diffDays(r.date_arrivee, r.date_depart))

/** Chiffres de la période choisie. Le prix moyen ne compte que les réservations
 *  au montant connu : Airbnb et Booking ne le transmettent pas. */
export function periodStats(list: ResaLike[]) {
  const priced = list.filter(r => r.montant != null)
  const revenue = priced.reduce((t, r) => t + (r.montant ?? 0), 0)
  const pricedNights = priced.reduce((t, r) => t + nights(r), 0)
  return {
    total: list.length,
    nights: list.reduce((t, r) => t + nights(r), 0),
    revenue,
    avg: pricedNights > 0 ? Math.round(revenue / pricedNights) : null,
    unknown: list.length - priced.length,
  }
}

/** Ce qui se passe maintenant (carte verte) */
export function nowStats<T extends ResaLike>(list: T[], today: string) {
  const in7 = shiftDay(today, 6)
  return {
    arrive: list.filter(r => r.date_arrivee === today).length,
    part: list.filter(r => r.date_depart === today).length,
    surPlace: list.filter(r => r.date_arrivee < today && r.date_depart > today).length,
    arrivees7: list.filter(r => r.date_arrivee >= today && r.date_arrivee <= in7).length,
    next: list.filter(r => r.date_arrivee >= today).sort((a, b) => a.date_arrivee.localeCompare(b.date_arrivee))[0] ?? null,
  }
}

/** Position d'un séjour sur la ligne de son mois d'arrivée, en pour cent */
export function trackOf(r: ResaLike) {
  const ym = r.date_arrivee.slice(0, 7)
  const len = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate()
  const first = `${ym}-01`
  const x0 = diffDays(first, r.date_arrivee) + 0.5
  const open = r.date_depart.slice(0, 7) > ym
  const x1 = open ? len : Math.max(x0 + 0.5, diffDays(first, r.date_depart) + 0.5)
  return { left: (x0 / len) * 100, width: ((x1 - x0) / len) * 100, open, len }
}
