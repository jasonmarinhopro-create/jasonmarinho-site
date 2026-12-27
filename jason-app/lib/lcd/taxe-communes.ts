// Tarifs de taxe de séjour votés par 64 communes (relevé officiel DGFiP,
// fabriqué par scripts/build-taxe-app.mjs). Une commune absente : l'hôte écrit
// son tarif, et les taxes additionnelles viennent de son département (elles
// sont votées à ce niveau, les mêmes dans toutes ses communes).
import brut from './data/taxe-communes.json'
import { TAXE_SEJOUR_2026, computeTaxeSejour, type CategorieTaxe } from './taxe-sejour'

export interface TaxeCommune { nom: string; dep: string; annee: number; nc: number; cdh: number; e1: number; e2: number; e3: number; e4: number; e5: number; plus: number }
export const TAXE_RELEVE = brut.releve
export const COMMUNES_TAXE = brut.communes as TaxeCommune[]
const IDF = ['75', '77', '78', '91', '92', '93', '94', '95']

const net = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function taxeCommune(nom: string | null | undefined, dep: string | null | undefined): TaxeCommune | null {
  if (!nom || !dep) return null
  const n = net(nom)
  return COMMUNES_TAXE.find(c => c.dep === dep && (net(c.nom) === n || net(c.nom).startsWith(`${n} `))) ?? null
}

/** Taxes additionnelles en %, et si elles sont sûres (relevées dans le département) */
export function additionnellesDe(dep: string | null | undefined): { plus: number; sur: boolean } {
  if (dep && IDF.includes(dep)) return { plus: 225, sur: true }
  const c = COMMUNES_TAXE.find(x => x.dep === dep)
  return c ? { plus: c.plus, sur: true } : { plus: TAXE_SEJOUR_2026.departementale * 100, sur: false }
}

/** Tarif voté pour une fiche : € par adulte et par nuit, ou % pour un logement non classé */
export function tarifVote(c: TaxeCommune, etoiles: number, chambreHotes: boolean): number {
  return chambreHotes ? c.cdh : etoiles >= 5 ? c.e5 : etoiles === 4 ? c.e4 : etoiles === 3 ? c.e3 : etoiles === 2 ? c.e2 : etoiles === 1 ? c.e1 : c.nc
}

export const categorieTaxe = (etoiles: number, chambreHotes: boolean): CategorieTaxe =>
  chambreHotes || etoiles === 1 || etoiles === 2 ? 'cdh12' : etoiles === 3 ? 'e3' : etoiles === 4 ? 'e4' : etoiles >= 5 ? 'e5' : 'nc'

const round2 = (n: number) => Math.round(n * 100 + 1e-9) / 100

/**
 * Ce que l'hôte demande au voyageur. Classé : `tarif` est le tarif taxes
 * comprises par adulte et par nuit, arrondi au centime comme sur la grille
 * officielle. Non classé : `tarif` est le taux voté (1 à 5).
 */
export function taxeADemander(i: { classe: boolean; tarif: number; plus: number; prixNuit: number; adultes: number; enfants: number; nuits: number }) {
  if (i.classe) {
    const parNuit = round2(i.tarif)
    return { parNuit, total: round2(parNuit * i.adultes * i.nuits), communale: null, ajoutee: null, plafonne: false }
  }
  const r = computeTaxeSejour({ categorie: 'nc', tarifCommune: 0, taux: i.tarif / 100, plafondCommune: TAXE_SEJOUR_2026.plafondMax, prixNuit: i.prixNuit, adultes: i.adultes, mineurs: i.enfants, nuits: i.nuits, departementale: false, ileDeFrance: false, additionnelles: i.plus })
  return { parNuit: r.totalParNuit, total: r.total, communale: r.communale, ajoutee: r.ajoutee, plafonne: r.plafonne }
}
/** Tarif taxes comprises d'un tarif voté */
export const avecTaxes = (tarif: number, plus: number) => round2(tarif * (1 + plus / 100))
