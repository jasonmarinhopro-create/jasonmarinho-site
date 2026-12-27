import { additionnellesDe, avecTaxes, categorieTaxe, tarifVote, taxeCommune } from './taxe-communes'
import { TAXE_SEJOUR_2026 } from './taxe-sejour'

/** Tarif proposé pour un logement : celui écrit par l'hôte, sinon celui voté par la commune, sinon le plafond national */
export function tarifDeDepart(l: { pays: string; ville: string | null; dep: string | null; etoiles: number; chambreHotes: boolean; taxe: { v: number; mode: 'euro' | 'pct' } | null } | null, etoiles = l?.etoiles ?? 0) {
  const chambre = l?.chambreHotes ?? false, etranger = !!l && l.pays !== 'FR', add = additionnellesDe(l?.dep)
  const ecrit = l?.taxe && etoiles === l.etoiles ? l.taxe : null
  // Un pourcentage écrit sur un logement classé n'a plus de sens, et l'inverse non plus
  const classe = etranger || (ecrit ? ecrit.mode === 'euro' : etoiles > 0 || chambre)
  const c = l && !etranger ? taxeCommune(l.ville, l.dep) : null
  const base = { classe, plus: c?.plus ?? add.plus, plusSur: !!c || add.sur, commune: c }
  if (ecrit) return { ...base, tarif: ecrit.v, d: 'ecrit' as const }
  if (etranger) return { ...base, tarif: 0, d: 'vide' as const }
  if (c) { const v = tarifVote(c, etoiles, chambre); return { ...base, tarif: classe ? avecTaxes(v, c.plus) : v, d: 'commune' as const } }
  const plafond = TAXE_SEJOUR_2026.categories.find(x => x.id === categorieTaxe(etoiles, chambre))?.plafond ?? 0
  return { ...base, tarif: classe ? avecTaxes(plafond, add.plus) : TAXE_SEJOUR_2026.tauxMax * 100, d: 'plafond' as const }
}
