import { describe, it, expect } from 'vitest'
import { isUnpaidFiche, subscriptionAction } from './paid'

describe('fiche pro payée ou non', () => {
  it('attente de paiement', () => {
    expect(isUnpaidFiche({ status: 'pending_payment', stripe_subscription_status: null })).toBe(true)
    expect(isUnpaidFiche({ status: 'pending_payment', stripe_subscription_status: 'incomplete' })).toBe(true)
    expect(isUnpaidFiche({ status: 'active', stripe_subscription_status: 'incomplete' })).toBe(true)
    expect(isUnpaidFiche({ status: 'active', stripe_subscription_status: 'incomplete_expired' })).toBe(true)
  })
  it('payée ou déjà payée une fois : jamais supprimable comme une inscription abandonnée', () => {
    expect(isUnpaidFiche({ status: 'active', stripe_subscription_status: 'active' })).toBe(false)
    expect(isUnpaidFiche({ status: 'active', stripe_subscription_status: 'past_due' })).toBe(false)
    expect(isUnpaidFiche({ status: 'active', stripe_subscription_status: null })).toBe(false)
    expect(isUnpaidFiche({ status: 'hidden', stripe_subscription_status: 'incomplete' })).toBe(false)
  })
  it('activation seulement une fois payé', () => {
    expect(subscriptionAction('pending_payment', 'incomplete')).toBe('ignorer')
    expect(subscriptionAction('pending_payment', 'active')).toBe('activer')
    expect(subscriptionAction('approved_pending_payment', 'trialing')).toBe('activer')
    expect(subscriptionAction('active', 'incomplete')).toBe('remettre_en_attente')
    expect(subscriptionAction('active', 'past_due')).toBe('suivre')
    expect(subscriptionAction('hidden', 'active')).toBe('ignorer')
  })
})

describe('abonnementDeblocage (fiche gratuite qui débloque ses demandes)', () => {
  it('payé : Standard, déblocage une seule fois', async () => {
    const { abonnementDeblocage } = await import('./paid')
    expect(abonnementDeblocage('gratuit', 'active')).toEqual({ tier: 'standard', debloquer: true })
    expect(abonnementDeblocage('standard', 'active')).toEqual({ tier: 'standard', debloquer: false })
  })
  it('pas encore payé : rien ne change (jamais cachée) ; arrêté : retour en Gratuit', async () => {
    const { abonnementDeblocage } = await import('./paid')
    expect(abonnementDeblocage('gratuit', 'incomplete')).toBeNull()
    expect(abonnementDeblocage('standard', 'canceled')).toEqual({ tier: 'gratuit', debloquer: false })
    expect(abonnementDeblocage('standard', 'unpaid')).toEqual({ tier: 'gratuit', debloquer: false })
  })
  it('e-mail de paiement confirmé : nombre de demandes, sans tiret cadratin', async () => {
    const { deblocageTexte } = await import('./offre-emails-texte')
    expect(deblocageTexte(2).intro).toContain('Tes 2 demandes verrouillées sont débloquées')
    expect(deblocageTexte(1).intro).toContain('Ta demande verrouillée est débloquée')
    expect(deblocageTexte(0).intro).toContain('pas de demande verrouillée')
    expect(Object.values(deblocageTexte(3)).join(' ')).not.toMatch(/—/)
  })
})
