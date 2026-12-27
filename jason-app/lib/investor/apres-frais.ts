// Ce que laisse un logement après la plateforme et le ménage, au prix moyen
// d'une commune (Outils, Une ville, 26/12/2026). Mêmes règles que Mon achat.
import { REGLES, type Marche } from './calcul'

export interface AnneeVille { insee: string; nom: string; prix: number; nuits: number; an: number; plateforme: number; menage: number; reste: number; prudent: number; releve: boolean; nuitsRelevees: boolean; achatM2: number | null }

export function anneeVille(m: Marche): AnneeVille | null {
  if (!m.nuit) return null
  const prix = m.nuit.prix, nuits = m.nuits[1], an = prix * nuits
  const plateforme = an * REGLES.commission, menage = nuits / m.saison.sejour * m.menage
  return { insee: m.insee, nom: m.nom, prix, nuits, an, plateforme, menage, reste: an - plateforme - menage, prudent: prix * m.nuits[0], releve: m.nuit.releve, nuitsRelevees: m.nuitsRelevees, achatM2: m.prixM2 }
}
