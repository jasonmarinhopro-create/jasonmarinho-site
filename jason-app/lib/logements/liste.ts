// Beaucoup de logements (conciergeries, 23/12/2026) : ordre, recherche et
// regroupement par propriétaire. Calcul pur, testé dans liste.test.ts.
//
// Un hôte de 2 à 4 logements ne voit rien de tout ça : la vue Mois lui donne
// déjà une ligne par logement. À partir de 5, elle ne peut plus (MAX_FIXED_LANES).
export const BEAUCOUP = 5
/** Au-delà, une liste de noms ne se lit plus d'un coup d'œil : on la range et on y cherche */
export const RECHERCHE_DES = 8

export interface LogementListe { id: string; nom: string; proprietaire?: string | null; adresse?: string | null }

/** Sans accents ni majuscules */
export const plat = (s: string | null | undefined): string =>
  (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** Alphabétique, « Studio 2 » avant « Studio 10 » */
export const parNom = (a: { nom: string }, b: { nom: string }): number =>
  a.nom.localeCompare(b.nom, 'fr', { numeric: true, sensitivity: 'base' })

/** Chaque mot tapé doit se trouver dans le nom, le propriétaire ou l'adresse.
 *  Les logements dont le nom commence par la recherche passent devant. */
export function chercher<L extends LogementListe>(liste: L[], q: string): L[] {
  const mots = plat(q).split(/\s+/).filter(Boolean)
  const tri = [...liste].sort(parNom)
  if (mots.length === 0) return tri
  const rang = (l: L) => (plat(l.nom).startsWith(plat(q)) ? 0 : plat(l.nom).includes(plat(q)) ? 1 : 2)
  const texte = (l: L) => `${plat(l.nom)} | ${plat(l.proprietaire)} | ${plat(l.adresse)}`
  // Les mots à la suite d'abord (« M. Petit 3 » ne ramène pas « Studio 34 ») ;
  // sinon n'importe où (« studio nice »)
  const suite = tri.filter(l => texte(l).includes(mots.join(' ')))
  return (suite.length ? suite : tri.filter(l => mots.every(m => texte(l).includes(m))))
    .sort((a, b) => rang(a) - rang(b) || parNom(a, b))
}

export interface Groupe<L> { proprietaire: string | null; logements: L[] }

/** Un groupe par propriétaire, « sans propriétaire » en dernier. Un seul groupe
 *  sans titre quand personne n'est renseigné. */
export function parProprietaire<L extends LogementListe>(liste: L[]): Groupe<L>[] {
  const m = new Map<string, Groupe<L>>()
  for (const l of [...liste].sort(parNom)) {
    const k = plat(l.proprietaire)
    const g = m.get(k)
    if (g) g.logements.push(l)
    else m.set(k, { proprietaire: l.proprietaire?.trim() || null, logements: [l] })
  }
  return Array.from(m.values()).sort((a, b) =>
    a.proprietaire === null ? 1 : b.proprietaire === null ? -1 : a.proprietaire.localeCompare(b.proprietaire, 'fr', { numeric: true, sensitivity: 'base' }))
}
