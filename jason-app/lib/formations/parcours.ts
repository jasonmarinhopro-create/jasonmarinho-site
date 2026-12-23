// Parcours : plusieurs formations dans l'ordre pour atteindre un objectif
// (onglet Parcours, maquettes validées par Jason le 23/12/2026 : « les
// parcours, je trouve ça très bien »). La durée est calculée à partir des
// formations, jamais écrite à la main.

export interface Parcours {
  slug: string
  /** Nom ; `accent` = fin du nom, en jaune dans le bloc vert */
  titre: string
  accent: string
  pour: string
  formations: string[] // slugs dans l'ordre logique
}

export const PARCOURS: Parcours[] = [
  {
    slug: 'demarrer-en-lcd-30-jours', titre: 'De zéro à ton', accent: 'premier voyageur',
    pour: 'Tu te lances, ou tu prépares ton premier logement.',
    formations: ['fiscalite-reglementation-lcd-france-2026', 'optimiser-annonce-airbnb', 'mettre-le-bon-prix-lcd', 'gerer-lcd-automatisation'],
  },
  {
    slug: 'maximiser-tes-revenus', titre: 'Gagner plus avec', accent: 'le même logement',
    pour: 'Tu loues déjà, mais tu sens que tu laisses de l’argent sur la table.',
    formations: ['tarification-dynamique', 'annonce-directe', 'optimiser-annonce-airbnb', 'ecrire-avis-repondre-voyageurs', 'annonce-360'],
  },
  {
    slug: 'visibilite-directe', titre: 'Avoir tes', accent: 'propres réservations',
    pour: 'Tu veux moins dépendre d’Airbnb.',
    formations: ['google-my-business-lcd', 'reseaux-sociaux-lcd', 'annonce-directe', 'ecrire-avis-repondre-voyageurs'],
  },
  {
    slug: 'securite-conformite', titre: 'Louer', accent: 'l’esprit tranquille',
    pour: 'Tu veux être sûr que tout est en règle.',
    formations: ['fiscalite-reglementation-lcd-france-2026', 'securiser-reservations-eviter-mauvais-voyageurs', 'ecrire-avis-repondre-voyageurs'],
  },
  {
    slug: 'devenir-conciergerie', titre: 'Devenir', accent: 'conciergerie',
    pour: 'Tu veux gérer des logements pour d’autres.',
    formations: ['creer-conciergerie-lcd', 'audit-annonce', 'fiscalite-statut-conciergerie-tourisme', 'optimiser-annonce-airbnb', 'gerer-lcd-automatisation'],
  },
]

export function getParcoursBySlug(slug: string | null | undefined): Parcours | null {
  return PARCOURS.find(p => p.slug === slug) ?? null
}

interface Avancement { slug: string; done: number; lessons: number; progress: number }
const part = (f: Avancement | undefined) => (!f ? 0 : f.progress >= 100 ? 1 : f.lessons ? f.done / f.lessons : 0)

/** Parcours affiché en grand : celui choisi, sinon le plus avancé des parcours non terminés, sinon le premier. */
export function parcoursActuel(formations: Avancement[], choisi?: string | null): Parcours {
  const c = getParcoursBySlug(choisi)
  if (c) return c
  const by = new Map(formations.map(f => [f.slug, f]))
  let best: Parcours | null = null
  let max = 0
  for (const p of PARCOURS) {
    const avance = p.formations.reduce((n, s) => n + part(by.get(s)), 0) / p.formations.length
    if (avance < 1 && avance > max) { best = p; max = avance }
  }
  return best ?? PARCOURS.find(p => p.formations.some(s => part(by.get(s)) < 1)) ?? PARCOURS[0]
}

/** « 2h30 », « 3h », « 45 min » en minutes. */
export function minutesDe(duree: string): number {
  const h = duree.match(/(\d+)\s*h\s*(\d{1,2})?/)
  if (h) return Number(h[1]) * 60 + Number(h[2] ?? 0)
  return Number(duree.match(/(\d+)\s*min/)?.[1] ?? 0)
}

/** « 4 livres, environ 9 h » : heures arrondies. */
export function dureeParcours(durees: string[]): string {
  const h = Math.max(1, Math.round(durees.reduce((n, d) => n + minutesDe(d), 0) / 60))
  return `${durees.length} livre${durees.length > 1 ? 's' : ''}, environ ${h} h`
}
