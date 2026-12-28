// Pas deux réservations les mêmes nuits dans un logement (28/12/2026, Jason :
// « je peux créer une réservation alors qu'il y a déjà une autre réservation »).
// Calcul pur, testé dans conflit.test.ts ; lectures dans conflit-load.ts.
export interface Occupe {
  id: string
  source: 'sejour' | 'contrat' | 'ical'
  logement: string
  start: string
  /** Jour du départ */
  end: string
  /** Prénom, ou « Réservation Airbnb » */
  qui: string | null
}
export interface Demande {
  logement: string
  start: string
  end: string
  /** Séjour modifié : il ne se gêne pas lui-même, ni sa copie dans un calendrier importé */
  sauf?: { id: string; start: string; end: string } | null
  /** Voyageur ajouté sur une réservation déjà importée (Airbnb, Booking) : ce n'est pas une deuxième réservation */
  rattache?: 'dates' | 'arrivee' | null
}

const norm = (n: string) => n.trim().toLowerCase().replace(/\s+/g, ' ')
const touche = (a: { start: string; end: string }, b: { start: string; end: string }) => a.start < b.end && a.end > b.start

/** Première réservation qui tombe sur ces nuits. Le jour d'un départ reste libre pour une arrivée. */
export function conflit(occupes: Occupe[], d: Demande): Occupe | null {
  return occupes
    .filter(o => {
      if (norm(o.logement) !== norm(d.logement) || !touche(o, d)) return false
      if (d.sauf && ((o.source === 'sejour' && o.id === d.sauf.id) || (o.source === 'ical' && touche(o, d.sauf)))) return false
      if (o.source === 'ical' && d.rattache && o.start === d.start && (d.rattache === 'arrivee' || o.end === d.end)) return false
      return true
    })
    .sort((a, b) => a.start.localeCompare(b.start))[0] ?? null
}

const jour = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
export function messageConflit(o: Occupe): string {
  const de = `du ${jour(o.start)} au ${jour(o.end)}`
  return o.source === 'ical'
    ? `${o.logement} est déjà pris ${de} (${o.qui ?? 'calendrier importé'}). Choisis d’autres dates. Si cette réservation est annulée, synchronise ton calendrier.`
    : `${o.logement} est déjà pris ${de}${o.qui ? ` (${o.qui})` : ''}. Choisis d’autres dates.`
}
