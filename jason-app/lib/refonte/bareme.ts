// Barème de l'analyse gratuite, copié du site (l'image de l'app ne contient pas
// la racine du dépôt). regles.test.ts vérifie que les deux fichiers sont identiques.
import moteur from './analyse-annonce-regles.js'

export interface Faits {
  complet: true; titre: string; description: string
  photos: { total: number; paysage: number; legendes: number; pieces: string[] }
  equipements: { presents: string[]; absents: string[] }
  note: number | null; avis: number | null
}
export interface Note { score: number; sections: Array<{ id: string; label: string; score: number; max: number }> }

export const noter = (f: Faits): Note => moteur.analyser(f) as Note
export const EQUIPEMENTS = moteur.EQUIPEMENTS.map(({ id, label }) => ({ id, label }))
