import { describe, expect, it } from 'vitest'
import { changeLArgent } from './stripe-argent-tag'

describe('changeLArgent', () => {
  it('un paiement ou un abonnement qui bouge fait relire Stripe', () => {
    for (const t of ['checkout.session.completed', 'payment_intent.succeeded', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'invoice.payment_failed']) expect(changeLArgent(t)).toBe(true)
  })
  it('le reste ne change rien', () => {
    for (const t of ['account.updated', 'payment_intent.canceled', 'payment_intent.amount_capturable_updated']) expect(changeLArgent(t)).toBe(false)
  })
})
