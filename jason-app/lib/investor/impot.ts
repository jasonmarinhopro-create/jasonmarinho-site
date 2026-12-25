// Impôt d'un bien loué à la nuit, première année (25/12/2026). Pur et testé.
// Micro-BIC et réel comparés, avec le plafond d'amortissement des meublés de
// tourisme voté pour 2027 (art. 39 C du CGI, texte adopté le 18/12/2026,
// Conseil constitutionnel saisi) : à revoir quand la loi sera publiée.
import { FISCAL_PARAMS_2026 as P } from '@/lib/lcd/fiscal-params'
import { financer, REGLES, revenus, type Bien, type Marche, type Scenario, type Situation } from './calcul'

export const AMORT = {
  /** Part du prix sans le terrain, qui ne s'amortit pas : repère prudent */
  bati: 0.8,
  taux: 0.015, plafond: 5000,
  /** Travaux et meubles étalés sur 10 ans */
  travaux: 10,
} as const
export const TRANCHES = [0, 11, 30, 41, 45] as const

/** Intérêts et capital payés pendant l'année n (1 = la première) */
export function annee(capital: number, taux: number, duree: number, n = 1) {
  const r = taux / 1200, mois = duree * 12
  if (capital <= 0 || n > duree) return { interets: 0, capital: 0 }
  const m = r === 0 ? capital / mois : capital * r / (1 - (1 + r) ** -mois)
  let reste = capital, interets = 0, rendu = 0
  for (let k = 1; k <= n * 12; k++) {
    const i = reste * r, c = m - i
    reste -= c
    if (k > (n - 1) * 12) { interets += i; rendu += c }
  }
  return { interets, capital: rendu }
}

export interface Regime { base: number; impot: number; possible: boolean }

export function apresImpot(b: Bien, s: Situation | null, m: Marche | null, o: { tranche: number; classe: boolean; scenario?: Scenario }) {
  const r = revenus(b, s, m, o.scenario ?? 'moyen')
  if (!r) return null
  const f = financer(b, s, m), taux = s?.taux ?? REGLES.taux, duree = s?.duree ?? REGLES.dureeMax
  const pret = annee(f.pret, taux, duree), assurance = f.pret * REGLES.assurance / 100
  // Au-delà de 23 000 € de recettes en courte durée : cotisations sociales au lieu des 18,6 %
  const cotisations = r.an > P.ei.seuilLmp
  const social = cotisations ? P.ei.tauxCotisationsTns : P.societe.prelevementsSociauxLmnp
  const impot = (base: number) => Math.round(base * (o.tranche / 100 + social))

  const regime = o.classe ? P.microBic.classe : P.microBic.nonClasse
  const baseMicro = Math.max(0, r.an - Math.max(r.an * regime.abattement, Math.min(regime.abattementMinimum, r.an)))
  const micro: Regime = { base: baseMicro, impot: impot(baseMicro), possible: r.an <= regime.plafond }

  const exploitation = (r.commission + r.menage + r.charges) * 12
  const avant = r.an - exploitation - pret.interets - assurance
  const amortissement = Math.min(b.prix * AMORT.bati * AMORT.taux, AMORT.plafond) + b.travaux / AMORT.travaux
  // L'amortissement ne crée pas de déficit
  const baseReel = Math.max(0, avant - amortissement)
  const reel: Regime = { base: baseReel, impot: impot(baseReel), possible: true }

  const choix = micro.possible && micro.impot <= reel.impot ? 'micro' as const : 'reel' as const
  const paye = choix === 'micro' ? micro.impot : reel.impot, mois = Math.round(paye / 12)
  return {
    r, f, micro, reel, choix, cotisations, plafondMicro: regime.plafond, abattement: regime.abattement,
    detail: { exploitation, interets: pret.interets + assurance, amortissement, avant },
    impot: paye, impotMois: mois, reste: r.reste - mois,
    capitalMois: Math.round(pret.capital / 12),
    brut: f.total > 0 ? r.an / f.total * 100 : 0,
    net: f.total > 0 ? (r.an - exploitation) / f.total * 100 : 0,
  }
}
