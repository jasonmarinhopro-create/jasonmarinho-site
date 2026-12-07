import { describe, it, expect } from 'vitest'
import { abonnementAArreter, avertissementFiche } from './fiches-du-compte-regles'

describe('abonnementAArreter', () => {
  it('annule tout abonnement qui n’est pas déjà terminé', () => {
    for (const s of ['active', 'trialing', 'past_due', 'unpaid', 'incomplete', null]) expect(abonnementAArreter(s), String(s)).toBe(true)
    expect(abonnementAArreter('canceled')).toBe(false)
    expect(abonnementAArreter('incomplete_expired')).toBe(false)
  })
})

describe('avertissementFiche', () => {
  it('annonce le retrait et l’arrêt sans remboursement', () => {
    expect(avertissementFiche({ nom: 'Net Clair', metier: 'équipe de ménage', abonnementId: 'sub_1', abonnementStatut: 'active' }))
      .toBe('Ta fiche équipe de ménage « Net Clair » sera retirée de l’annuaire et son abonnement arrêté tout de suite, sans remboursement de la période en cours.')
  })
  it('sans abonnement en cours : seulement le retrait', () => {
    expect(avertissementFiche({ nom: 'Studio', metier: 'photographe', abonnementId: 'sub_1', abonnementStatut: 'canceled' }))
      .toBe('Ta fiche photographe « Studio » sera retirée de l’annuaire.')
    expect(avertissementFiche({ nom: '', metier: 'photographe', abonnementId: null, abonnementStatut: null }))
      .toBe('Ta fiche photographe sera retirée de l’annuaire.')
  })
})
