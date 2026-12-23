// Petites règles partagées par la liste et la fiche de Mes réservations.
import { canalOf, diffDays, type Canal } from '@/lib/calendar/stays'
import type { Reservation } from './types'

/** Réservation Airbnb ou Booking synchronisée : ni nom, ni contact, ni déclaration */
export const needsGuest = (r: Reservation, today: string) => r.source === 'ical' && r.date_depart >= today
/** Réservation directe saisie, sans contrat : à créer depuis la fiche voyageur */
export const needsContract = (r: Reservation, today: string) =>
  r.source === 'sejour' && r.platform === 'direct' && !!r.voyageur_id
  && (!r.contract_status || r.contract_status === 'nouveau') && r.date_depart >= today

export const canal = (r: Reservation): Canal => canalOf(r.platform)
export const nightsOf = (r: Reservation) => Math.max(0, diffDays(r.date_arrivee, r.date_depart))
export const frDate = (d: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
export const euros = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`
const days = (n: number) => `${n} jour${n > 1 ? 's' : ''}`

export function whenOf(r: Reservation, today: string): string {
  if (r.date_depart < today) return 'Terminé'
  if (r.date_arrivee === today) return "Arrive aujourd'hui"
  if (r.date_depart === today) return "Part aujourd'hui"
  if (r.date_arrivee < today) return 'Sur place'
  const n = diffDays(today, r.date_arrivee)
  return n === 1 ? 'Arrive demain' : `Dans ${days(n)}`
}

export function contractLabel(s: string) {
  const m: Record<string, string> = { signe: 'Signé', en_attente: 'En attente de signature', nouveau: 'Pas encore créé', brouillon: 'Brouillon', annule: 'Annulé', non_requis: 'Géré par la plateforme' }
  return m[s] ?? s
}
export function paymentLabel(s: string) {
  const m: Record<string, string> = { paid: 'Payé', pending: 'En attente', failed: 'Échoué', succeeded: 'Encaissé', requires_payment_method: 'À payer', requires_confirmation: 'À confirmer', processing: 'En cours', canceled: 'Annulé' }
  return m[s] ?? s
}

export function alertsOf(r: Reservation, today: string): string[] {
  const out: string[] = []
  const n = diffDays(today, r.date_arrivee)
  if (r.source === 'contract' && r.contract_status && r.contract_status !== 'signe' && n >= 0 && n <= 7) out.push(`Contrat non signé alors que l'arrivée est ${n === 0 ? "aujourd'hui" : `dans ${days(n)}`}.`)
  // Statuts enregistrés par l'app : 'pending' | 'paid' | 'failed' (webhook Stripe)
  if (r.payment_status === 'failed') out.push('Paiement en ligne échoué : relance le voyageur.')
  if (r.payment_status === 'pending') out.push('Loyer pas encore payé en ligne : relance le voyageur.')
  if (r.source !== 'ical' && n > 0 && n <= 3 && !r.voyageur_email && !r.voyageur_phone) out.push('Aucun contact enregistré : pense à demander ses coordonnées.')
  if (r.date_depart < today && r.contract_status === 'signe' && r.payment_status === 'paid') out.push('Séjour terminé et payé. Pense à demander un avis.')
  return out
}
