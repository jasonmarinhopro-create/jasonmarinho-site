// Calculs des études de revenus enrichies (29/12/2026). Purs : mêmes règles et
// mêmes données que « Mon achat » dans l'app (lib/investor), pour que le site et
// l'app donnent le même résultat.
//   loyers : Carte des loyers 2025 (ANIL), charges comprises ; prix au m2 : DVF ;
//   ménage d'un T2 et durée d'un séjour : Inside Airbnb 09/2026 et Eurostat 2025.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../jason-app/lib/investor/data')
const lire = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'))
const communes = lire('communes.json'), saisons = lire('saisons.json'), nuits = lire('nuits.json')

export const R = { commission: 0.186, frais: 0.08, taux: 3.7, assurance: 0.3, duree: 25, apport: 0.2, surface: 40, prelevements: 0.186 }

const dedans = (c, insee) => insee === '75056' ? /^751\d\d$/.test(c) : insee === '13055' ? /^132\d\d$/.test(c) : insee === '69123' ? /^6938\d$/.test(c) : c === insee

/** Loyer et prix d'achat au m2, pondérés par la population pour Paris, Lyon et Marseille */
export function commune(insee, prixConnu) {
  const l = communes.filter(x => dedans(x[0], insee)), poids = x => x[6] || 1, pop = l.reduce((t, x) => t + poids(x), 0)
  if (!l.length) throw new Error('commune inconnue : ' + insee)
  const moy = i => l.reduce((t, x) => t + x[i] * poids(x), 0) / pop
  return { loyerM2: moy(2), prixM2: prixConnu ?? moy(5), parts: l.map(x => ({ code: x[0], loyerM2: x[2], prixM2: x[5] })) }
}

export function mensualite(capital) {
  const n = R.duree * 12, r = R.taux / 1200
  return capital * r / (1 - (1 + r) ** -n) + capital * R.assurance / 1200
}

/** Ville hors de France : ni loyer ni prix d'achat officiels comparables, seulement ce qu'il reste après frais */
export function horsFrance({ adr, revenu, sejour }) {
  const menageSejour = nuits.menage['1'], n = Math.round(revenu / adr), plateforme = revenu * R.commission, menage = n / sejour * menageSejour
  const parNuit = adr * (1 - R.commission) - menageSejour / sejour
  return { n, plateforme, menage, menageSejour, sejour, reste: revenu - plateforme - menage, parNuit, parts: [], plafond: j => j * parNuit }
}

/** b = ligne d'engine.js, t2 = estimation d'un T2, insee, region = code des saisons */
export function rentabilite({ adr, revenu, insee, region, sejour: propre, prix }) {
  const c = commune(insee, prix), sejour = propre ?? saisons[region].sejour, menageSejour = nuits.menage['1']
  const n = Math.round(revenu / adr), plateforme = revenu * R.commission, menage = n / sejour * menageSejour
  const reste = revenu - plateforme - menage, parNuit = adr * (1 - R.commission) - menageSejour / sejour
  const loyer = Math.round(c.loyerM2 * R.surface / 10) * 10, loyerAn = loyer * 12
  const achat = Math.round(c.prixM2 * R.surface / 1000) * 1000, total = achat * (1 + R.frais)
  const mens = mensualite(total * (1 - R.apport))
  // Meublé classé au micro-BIC : la moitié des recettes, à la tranche de 30 % et aux prélèvements sociaux
  const impot = revenu * 0.5 * (0.3 + R.prelevements)
  return { n, plateforme, menage, menageSejour, sejour, reste, resteMois: reste / 12, impot, net: reste - impot, parNuit, loyer, loyerAn, seuil: Math.ceil(loyerAn / parNuit), achat, prixM2: c.prixM2, loyerM2: c.loyerM2, total, apport: total * R.apport, mens, solde: reste / 12 - mens, parts: c.parts, plafond: j => j * parNuit }
}
