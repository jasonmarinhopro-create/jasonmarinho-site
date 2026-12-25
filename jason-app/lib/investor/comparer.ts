// Comparateur de villes : le même logement partout, au prix moyen de chaque
// commune (25/12/2026). Pur et testé.
import { financer, revenus, type Bien, type Marche, type Situation } from './calcul'

export const SURFACES = [25, 42, 62, 82] as const
export interface VilleComparee {
  m: Marche; prix: number; loyersAn: number | null; pret: number
  /** Loyers moins commission et ménage, en % de la mensualité : 100 = le logement paie son prêt */
  couvre: number | null
  reste: number | null; lld: number | null; resteLld: number | null; dansBudget: boolean | null
}

export function comparer(marches: Marche[][], taille: number, surface: number, s: Situation | null, budgetMax: number | null): VilleComparee[] {
  return marches.flatMap(q => {
    const m = q[taille]
    if (!m.prixM2) return []
    const prix = Math.round(m.prixM2 * surface / 1000) * 1000
    const b: Bien = { id: m.insee, nom: m.nom, ville: m.nom, code_insee: m.insee, type: 'appartement', chambres: taille, surface, dpe: null, prix, travaux: 0, charges: null, prix_nuit: null, nuits_an: null, loyer_lld: null, points: {}, vise: false, logement_id: null }
    const r = revenus(b, s, m), f = financer(b, s, m), net = r ? r.loyers - r.commission - r.menage : null
    return [{
      m, prix, loyersAn: r?.an ?? null, pret: f.mensualite, reste: r?.reste ?? null, lld: f.lld, resteLld: f.resteLld,
      couvre: net === null ? null : f.mensualite > 0 ? net / f.mensualite * 100 : 999,
      dansBudget: budgetMax === null ? null : prix <= budgetMax,
    }]
  }).sort((a, z) => Number(z.dansBudget ?? true) - Number(a.dansBudget ?? true) || (z.reste ?? -1e9) - (a.reste ?? -1e9))
}
