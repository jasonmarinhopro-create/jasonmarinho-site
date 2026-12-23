// Liens iCal des fiches logement : ce qui est acceptable, à qui appartient un
// lien, quels flux débrancher (23/12/2026). Calcul pur, testé dans links.test.ts.
// Le lien enregistré sur la fiche est la seule vérité « ce flux = ce logement ».
import { normalizeIcalUrl, type LogementIcalRow } from '@/lib/menage/ical-occupations'
import { logementUrls } from '@/lib/logements/scope'

export type IcalColumn = 'ical_airbnb' | 'ical_booking' | 'ical_vrbo' | 'ical_autre'
export const ICAL_COLUMNS: IcalColumn[] = ['ical_airbnb', 'ical_booking', 'ical_vrbo', 'ical_autre']
export const ICAL_COLUMN_LABEL: Record<IcalColumn, string> = { ical_airbnb: 'Airbnb', ical_booking: 'Booking', ical_vrbo: 'Vrbo', ical_autre: 'autre' }

/** Message d'erreur, ou null si le lien est acceptable */
export function icalUrlError(raw: string): string | null {
  const url = raw.trim()
  if (!/^(https?|webcal):\/\//i.test(url)) return 'Un lien de calendrier commence par https:// (ou webcal://).'
  let host = ''
  try { host = new URL(normalizeIcalUrl(url)).hostname.toLowerCase() } catch { return "Ce lien n'est pas valide." }
  // Jamais d'adresse interne : c'est le serveur qui va lire ce lien
  const internal = !host.includes('.') || /^[\d.]+$/.test(host) || host.includes(':') || /\.(local|internal|localhost|lan|home)$/.test(host)
  return internal ? "Ce lien n'est pas valide." : null
}

/** Case de la fiche où ranger le lien, d'après son adresse */
export function icalColumnOf(url: string): IcalColumn {
  let host = ''
  try { host = new URL(normalizeIcalUrl(url)).hostname.toLowerCase() } catch { /* lien illisible */ }
  if (host.includes('airbnb')) return 'ical_airbnb'
  if (host.includes('booking')) return 'ical_booking'
  if (host.includes('vrbo') || host.includes('abritel') || host.includes('homeaway')) return 'ical_vrbo'
  return 'ical_autre'
}

/** Autre logement qui utilise déjà ce lien */
export function linkOwner<L extends LogementIcalRow & { id: string }>(url: string, logements: L[], exceptId?: string | null): L | null {
  const k = normalizeIcalUrl(url)
  return logements.find(l => l.id !== exceptId && logementUrls(l).includes(k)) ?? null
}

/** Flux à débrancher : leur lien vient d'être retiré et n'est plus sur aucune fiche */
export function feedsToUnplug<F extends { url: string | null }>(feeds: F[], removed: Array<string | null | undefined>, logementsApres: LogementIcalRow[]): F[] {
  const gone = new Set(removed.map(normalizeIcalUrl).filter(Boolean))
  const kept = new Set(logementsApres.flatMap(logementUrls))
  return feeds.filter(f => { const k = normalizeIcalUrl(f.url); return gone.has(k) && !kept.has(k) })
}
