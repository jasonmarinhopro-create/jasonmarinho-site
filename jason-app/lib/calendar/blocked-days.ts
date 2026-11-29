// Jours bloqués à hachurer dans le Calendrier (29/11/2026, maquette validée par
// Jason, d'après le calendrier de Driing). Un blocage iCal (« Not available »,
// « CLOSED », « Blocked ») sans vraie réservation = dates fermées par l'hôte
// sur Airbnb ou Booking. Écartés : le blocage automatique d'une nuit qu'Airbnb
// pose chaque matin sur le jour même (bruit, cf. isRealReservation), et tout
// ce qui est au-delà d'un an (Airbnb ferme les dates à plus de 12 mois).
// La date de fin iCal est le jour de départ (exclue).
import { isBlockedIcalEvent } from '@/lib/ical/blocked'

export interface IcalLike { start_date: string; end_date: string | null; title: string; description: string | null; feed_color: string }

const addDays = (d: string, n: number) => {
  const [y, m, dd] = d.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, dd + n))
  return t.toISOString().slice(0, 10)
}

export function blockedDays(events: IcalLike[], today: string, hiddenSources: Set<string> = new Set()): Set<string> {
  const out = new Set<string>()
  const limit = addDays(today, 366)
  for (const e of events) {
    if (hiddenSources.has(e.feed_color)) continue
    if (!isBlockedIcalEvent(e.title, e.description)) continue
    const end = e.end_date && e.end_date > e.start_date ? e.end_date : addDays(e.start_date, 1)
    const nights = Math.round((Date.parse(end) - Date.parse(e.start_date)) / 86400000)
    if (e.start_date === today && nights <= 1) continue
    for (let d = e.start_date, i = 0; d < end && d <= limit && i < 400; d = addDays(d, 1), i++) out.add(d)
  }
  return out
}
