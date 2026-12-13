// Règles pures du rattrapage des abonnements des membres (testées).
import { planFromPriceId } from '@/lib/constants/stripe-plans'

export interface MemberRow {
  id: string
  plan: string | null
  stripe_subscription_id: string | null
  stripe_subscription_status: string | null
  stripe_price_id: string | null
}

export type MemberFix = Record<string, string | null>

/** Ce qu'il faut corriger dans le profil, ou null si tout concorde */
export function decideMemberFix(row: MemberRow, stripe: { status: string; priceId: string }): MemberFix | null {
  const { status, priceId } = stripe
  // Résilié chez Stripe : même effet que le message « subscription.deleted »
  if (status === 'canceled' || status === 'incomplete_expired') {
    if (row.plan === 'decouverte' && row.stripe_subscription_status === status) return null
    return { plan: 'decouverte', stripe_subscription_id: null, stripe_subscription_status: 'canceled', stripe_price_id: null }
  }
  // Actif chez Stripe : le membre doit avoir son offre
  if (status === 'active') {
    const plan = planFromPriceId(priceId)
    if (plan === 'decouverte') return null // tarif inconnu : rien d'automatique
    if (row.plan === plan && row.stripe_subscription_status === 'active' && row.stripe_price_id === priceId) return null
    return { plan, stripe_subscription_status: 'active', stripe_price_id: priceId }
  }
  // Autres états (impayé, en essai...) : statut recopié, offre inchangée
  if (row.stripe_subscription_status === status) return null
  return { stripe_subscription_status: status }
}
