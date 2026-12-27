import { citySlugOf, slugifyCity } from '@/lib/visibility/city-page'

/**
 * Ville d'une fiche : celle de sa page quand elle existe (« Chamonix-Mont-Blanc »
 * va sur /…-chamonix), sinon le nom simplifié. Sans cela, la fiche n'apparaît
 * sur aucune page et son lien « voir la page de la ville » mène à une page absente.
 */
export function slugFiche(ville: string): string {
  return citySlugOf(ville) ?? slugifyCity(ville)
}
