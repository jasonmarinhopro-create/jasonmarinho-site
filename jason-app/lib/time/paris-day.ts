// Jour de Paris (AAAA-MM-JJ) d'un instant, en calcul rapide (13/12/2026).
// Avant : `toLocaleDateString(..., { timeZone: 'Europe/Paris' })` à chaque
// appel, qui fabrique un convertisseur de date complet. Appelé une fois par
// visite du site (des centaines de milliers de fois), il occupait le
// processeur du serveur OVH 163 s sur 185 pendant l'ouverture de l'admin.
// Ici : un seul convertisseur, et un résultat gardé par heure UTC (le
// décalage de Paris est toujours d'un nombre entier d'heures).
const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' })
const parHeure = new Map<number, string>()

export function parisDayOf(instant: string | number | Date): string {
  const ms = typeof instant === 'number' ? instant : instant instanceof Date ? instant.getTime() : Date.parse(instant)
  if (!Number.isFinite(ms)) return 'Invalid Date'
  const h = Math.floor(ms / 3_600_000)
  let jour = parHeure.get(h)
  if (jour === undefined) {
    jour = FMT.format(ms)
    if (parHeure.size > 50_000) parHeure.clear()
    parHeure.set(h, jour)
  }
  return jour
}

/** Compare deux dates ISO de la base comme du texte (bien plus rapide que localeCompare) */
export const compareIso = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)
