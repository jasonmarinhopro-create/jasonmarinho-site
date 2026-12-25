// Conseils par besoin de la page Partenaires (25/12/2026). Source commune :
// scripts/data/partenaires-besoins.mjs, copiée par scripts/build-partenaires.mjs.
import data from './partenaires-data.json'

export interface Conseil {
  nom: string; couleur: string; offre: string; pour: string; limite: string
  bouton: string; href: string; affilie: boolean; code?: string; avis?: string
}
export interface Besoin {
  icone: string; titre: string; question: string
  choix: Array<{ texte: string; conseil: string }>
  astuce?: string; source?: { nom: string; href: string }
}

export const CONSEILS = data.conseils as Record<string, Conseil>
export const BESOINS = data.besoins as Besoin[]
