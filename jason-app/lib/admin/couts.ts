// Ventes de l'admin (26/12/2026, Jason : « une petite partie vente, peut-être
// garder mes coûts ») : ce qui rentre, ce qu'il paie, ce qui reste, par mois.
// Calcul pur, testé. Les montants des outils sont en base (admin_couts),
// jamais dans le code : le dépôt est public.
import { COTISATIONS_ESTIMATE, STRIPE_FIXED, STRIPE_PCT } from './sales'

export interface Cout {
  id: string
  nom: string
  /** null : prix pas encore donné */
  montant: number | null
  periode: 'mois' | 'an'
  detail: string | null
  /** Une piste pour payer moins, affichée dans « Où économiser » */
  conseil: string | null
}

/** Un abonnement : son prix sur un an, et le nombre de paiements par carte dans l'année */
export interface Abonnement { annuel: number; paiements: number }

export interface BilanMois { rentre: number; stripe: number; cotisations: number; outils: number; reste: number; sansPrix: string[] }

export const parMois = (c: Pick<Cout, 'montant' | 'periode'>) => (c.montant ?? 0) / (c.periode === 'an' ? 12 : 1)
const r2 = (n: number) => Math.round(n * 100) / 100

export function bilanMois(abos: Abonnement[], couts: Cout[]): BilanMois {
  const annuel = abos.reduce((s, a) => s + a.annuel, 0)
  const stripe = abos.reduce((s, a) => s + a.annuel * STRIPE_PCT + a.paiements * STRIPE_FIXED, 0)
  // Même estimation qu'avant : sur ce qui reste après Stripe
  const cotisations = (annuel - stripe) * COTISATIONS_ESTIMATE
  const outils = couts.reduce((s, c) => s + parMois(c), 0)
  return {
    rentre: r2(annuel / 12), stripe: r2(stripe / 12), cotisations: r2(cotisations / 12), outils: r2(outils),
    reste: r2((annuel - stripe - cotisations) / 12 - outils),
    sansPrix: couts.filter(c => c.montant === null).map(c => c.nom),
  }
}

/** Saisie d'un coût : erreur en clair, sinon la ligne propre */
export function lireCout(x: { nom?: unknown; montant?: unknown; periode?: unknown; detail?: unknown }): { ok: true; cout: Omit<Cout, 'id' | 'conseil'> } | { ok: false; erreur: string } {
  const nom = typeof x.nom === 'string' ? x.nom.trim().slice(0, 80) : ''
  if (!nom) return { ok: false, erreur: 'Donne un nom à ce coût.' }
  const brut = typeof x.montant === 'string' ? x.montant.replace(/[\s€]/g, '').replace(',', '.') : ''
  const montant = brut === '' ? null : Number(brut)
  if (montant !== null && (!Number.isFinite(montant) || montant < 0 || montant > 100_000)) return { ok: false, erreur: 'Le prix doit être un nombre, par exemple 21,60.' }
  return { ok: true, cout: { nom, montant: montant === null ? null : r2(montant), periode: x.periode === 'an' ? 'an' : 'mois', detail: (typeof x.detail === 'string' ? x.detail.trim().slice(0, 120) : '') || null } }
}
