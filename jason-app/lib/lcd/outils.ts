// Calculs des pages « Outils » (26/12/2026). Purs et testés. Les règles
// fiscales viennent toutes de fiscal-params.ts ; toujours des estimations.
import { FISCAL_PARAMS_2026 as P } from './fiscal-params'

export const SEUIL_URSSAF = P.ei.seuilLmp
export const LIMITE_NON_CLASSE = P.microBic.nonClasse.plafond
export const LIMITE_CLASSE = P.microBic.classe.plafond

/** Impôt d'une année de location au micro. `base` : montant imposé déjà connu (compte réel de l'hôte). */
export function simulerImpot({ ca, classe, tmi, base }: { ca: number; classe: boolean; tmi: number; base?: number | null }) {
  const r = classe ? P.microBic.classe : P.microBic.nonClasse
  // Abattement d'au moins 305 €, sans dépasser les recettes (art. 50-0 du CGI)
  const impose = base ?? Math.max(0, ca - Math.max(ca * r.abattement, Math.min(r.abattementMinimum, ca)))
  const urssaf = ca > SEUIL_URSSAF
  const taux = urssaf ? P.ei.tauxCotisationsTns : P.societe.prelevementsSociauxLmnp
  const impot = impose * tmi, social = impose * taux
  return { base: impose, impot, social, total: impot + social, urssaf, tauxSocial: taux, abattement: r.abattement, plafond: r.plafond, depasse: ca > r.plafond }
}

/** Les montants où les règles changent. Classé : la marche de 15 000 € n'existe pas. */
export function marches(ca: number, classe: boolean) {
  const seuils = classe ? [0, SEUIL_URSSAF, LIMITE_CLASSE] : [0, LIMITE_NON_CLASSE, SEUIL_URSSAF, LIMITE_CLASSE]
  const rang = seuils.filter((s, i) => i === 0 || ca > s).length - 1
  return { seuils, rang, prochain: seuils[rang + 1] ?? null, encore: seuils[rang + 1] !== undefined ? seuils[rang + 1] - ca : null }
}

/** Entreprise individuelle ou société (SASU, tout en dividendes), pour un bénéfice avant impôt */
export function comparerStatuts(benefice: number, tmi: number) {
  const cotisations = benefice * P.ei.tauxCotisationsTns
  const impotEi = (benefice - cotisations) * tmi
  const { seuilTauxReduit, tauxReduit, tauxNormal } = P.societe.is
  const is = Math.min(benefice, seuilTauxReduit) * tauxReduit + Math.max(0, benefice - seuilTauxReduit) * tauxNormal
  const flat = (benefice - is) * P.societe.flatTax
  return { ei: { cotisations, impot: impotEi, net: benefice - cotisations - impotEi }, societe: { is, dividendes: flat, net: benefice - is - flat } }
}

/** TVA d'une location, avec ou sans services d'hôtel (3 sur 4) */
export function etatTva(ca: number, services: boolean): 'exoneree' | 'franchise' | 'tolerance' | 'due' {
  return !services ? 'exoneree' : ca <= P.tva.seuilFranchise ? 'franchise' : ca <= P.tva.seuilTolerance ? 'tolerance' : 'due'
}

/** Prix à afficher pour garder `net` une fois la part de la plateforme retirée (`taux` en %) */
export const prixAffiche = (net: number, taux: number, saison = 100) => Math.round(net * saison / 100 / (1 - Math.min(90, taux) / 100))
/** Ce qui reste d'un prix affiché */
export const prixGarde = (affiche: number, taux: number) => affiche * (1 - Math.min(90, taux) / 100)

/** Mois calmes et mois forts d'une région, d'après la part de chaque mois dans l'année (en %) */
export function moisParSaison(part: number[]) {
  const moyen = part.reduce((a, b) => a + b, 0) / part.length
  return { basse: part.flatMap((p, i) => p < moyen * 0.75 ? [i] : []), haute: part.flatMap((p, i) => p > moyen * 1.25 ? [i] : []) }
}
