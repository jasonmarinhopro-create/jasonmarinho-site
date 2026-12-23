// Le logement choisi dans le menu (23/12/2026) : une seule règle pour toutes
// les pages. Calcul pur, testé dans scope.test.ts.
//
// Un séjour ne porte que le NOM du logement (sejours.logement) ; un contrat ou
// un événement du calendrier peut porter son identifiant. L'identifiant passe
// donc avant le nom quand il existe. Les noms sont uniques par compte
// (createLogement / updateLogement refusent un doublon).
import { normalizeIcalUrl, type LogementIcalRow } from '@/lib/menage/ical-occupations'

export interface LogementScope {
  /** null : nom vu dans un séjour ou un contrat, sans fiche logement */
  id: string | null
  nom: string
}

export const normNom = (s: string | null | undefined): string => (s ?? '').trim().toLowerCase()

/** null = pas de filtre : « Tous les logements », ou un seul logement au compte */
export function scopeOf(active: { propertyId: string; property: { nom: string } | null; allProperties: unknown[] }): LogementScope | null {
  if (!active.property || active.allProperties.length <= 1) return null
  return { id: active.propertyId.startsWith('virtual:') ? null : active.propertyId, nom: active.property.nom }
}

/** La ligne concerne-t-elle le logement choisi ? */
export function inScope(scope: LogementScope | null, row: { logement_id?: string | null; nom?: string | null }): boolean {
  if (!scope) return true
  if (row.logement_id && scope.id) return row.logement_id === scope.id
  return normNom(row.nom) === normNom(scope.nom)
}

export const logementUrls = (l: LogementIcalRow): string[] =>
  [l.ical_airbnb, l.ical_booking, l.ical_vrbo, l.ical_autre].map(normalizeIcalUrl).filter(Boolean)

/** Flux du logement choisi : ceux dont le lien est sur sa fiche */
export function feedsInScope<F extends { url: string | null }>(scope: LogementScope | null, logements: LogementIcalRow[], feeds: F[]): F[] {
  if (!scope) return feeds
  const urls = new Set(logements.filter(l => normNom(l.nom) === normNom(scope.nom)).flatMap(logementUrls))
  return feeds.filter(f => urls.has(normalizeIcalUrl(f.url)))
}

const ALNUM = /[\p{L}\p{N}]/u
/** Retire chaque `nom` écrit en mot entier dans `t`. Sans « lookbehind » : les
 *  iPhone d'avant iOS 16.4 ne le lisent pas, et ce code tourne dans le navigateur. */
function cutWord(t: string, nom: string): { hit: boolean; rest: string } {
  let hit = false, rest = '', i = 0
  for (let k = t.indexOf(nom); k !== -1; k = t.indexOf(nom, i)) {
    const end = k + nom.length
    const whole = !ALNUM.test(t[k - 1] ?? ' ') && !ALNUM.test(t[end] ?? ' ')
    rest += t.slice(i, k) + (whole ? ' ' : nom)
    hit = hit || whole
    i = end
  }
  return { hit, rest: rest + t.slice(i) }
}

/**
 * Le titre (« Ménage · Studio 2 ») parle-t-il de ce logement ? Avant, une
 * simple recherche du nom dans le titre : cocher le ménage de « Studio 2 »
 * cochait aussi celui de « Studio ». Les noms plus longs qui contiennent
 * celui-ci sont donc retirés du titre d'abord.
 */
export function titleNames(title: string | null | undefined, nom: string, tousLesNoms: Array<string | null | undefined> = []): boolean {
  const n = normNom(nom)
  if (!n) return false
  let t = normNom(title)
  const longer = Array.from(new Set(tousLesNoms.map(normNom))).filter(x => x.length > n.length && x.includes(n)).sort((a, b) => b.length - a.length)
  for (const l of longer) t = cutWord(t, l).rest
  return cutWord(t, n).hit
}

/** Un événement du calendrier concerne-t-il ce logement ? */
export function eventIsFor(e: { title: string | null; logement_id?: string | null }, l: { id?: string | null; nom: string }, tousLesNoms: Array<string | null | undefined> = []): boolean {
  if (e.logement_id && l.id) return e.logement_id === l.id
  return titleNames(e.title, l.nom, tousLesNoms)
}

/** Le logement dont parle un texte (saisie rapide, ancien événement), null si aucun ou plusieurs */
export function logementOfText<L extends { nom: string }>(text: string | null | undefined, logements: L[]): L | null {
  const noms = logements.map(l => l.nom)
  const hits = logements.filter(l => titleNames(text, l.nom, noms))
  return hits.length === 1 ? hits[0] : null
}

/**
 * Une réservation importée déjà saisie à la main ? Même arrivée ET même
 * logement. Si l'un des deux n'a pas de logement connu, la date suffit (comme
 * avant). Avec la date seule, deux arrivées le même jour dans deux logements
 * n'en faisaient plus qu'une.
 */
export function importAlreadyEntered(
  imported: { date: string; logement: string | null },
  entered: Array<{ date: string; logement: string | null }>,
  logementNoms: Array<string | null | undefined>,
): boolean {
  const known = new Set(logementNoms.map(normNom).filter(Boolean))
  const mine = normNom(imported.logement)
  return entered.some(e => e.date === imported.date
    && (normNom(e.logement) === mine || !known.has(mine) || !known.has(normNom(e.logement))))
}

/** Voyageurs venus (ou attendus) dans le logement choisi, avec tout leur
 *  historique : la fiche est celle de la personne. Ceux qui n'ont encore aucun
 *  séjour restent visibles, ils n'ont pas de logement. */
export function voyageursInScope<V extends { sejours: Array<{ logement: string | null }> }>(scope: LogementScope | null, list: V[]): V[] {
  return scope ? list.filter(v => v.sejours.length === 0 || v.sejours.some(s => inScope(scope, { nom: s.logement }))) : list
}
