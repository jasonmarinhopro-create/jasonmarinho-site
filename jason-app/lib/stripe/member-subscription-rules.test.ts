import { describe, it, expect } from 'vitest'
import { decideMemberFix } from './member-subscription-rules'
import { STRIPE_PLANS } from '@/lib/constants/stripe-plans'

const P = STRIPE_PLANS.STANDARD_FOUNDING_YEARLY
const row = { id: 'u1', plan: 'standard', stripe_subscription_id: 'sub_1', stripe_subscription_status: 'active', stripe_price_id: P }

describe('decideMemberFix', () => {
  it('tout concorde : rien', () => {
    expect(decideMemberFix(row, { status: 'active', priceId: P })).toBeNull()
  })
  it('actif chez Stripe mais pas dans la base : accès rendu', () => {
    expect(decideMemberFix({ ...row, plan: 'decouverte', stripe_subscription_status: 'incomplete' }, { status: 'active', priceId: P }))
      .toEqual({ plan: 'standard', stripe_subscription_status: 'active', stripe_price_id: P })
  })
  it('résilié chez Stripe : retour en Découverte', () => {
    expect(decideMemberFix(row, { status: 'canceled', priceId: P })).toEqual({ plan: 'decouverte', stripe_subscription_id: null, stripe_subscription_status: 'canceled', stripe_price_id: null })
  })
  it('impayé : statut recopié, offre gardée', () => {
    expect(decideMemberFix(row, { status: 'past_due', priceId: P })).toEqual({ stripe_subscription_status: 'past_due' })
  })
  it('tarif inconnu : rien d\'automatique', () => {
    expect(decideMemberFix({ ...row, plan: 'decouverte' }, { status: 'active', priceId: 'price_inconnu' })).toBeNull()
  })
})
