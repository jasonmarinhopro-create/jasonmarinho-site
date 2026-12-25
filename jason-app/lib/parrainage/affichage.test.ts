import { describe, it, expect } from 'vitest'
import { messageInvitation, prixAvecFilleuls, prixCourt, titreParrainage, PRIX_STANDARD } from './affichage'

describe('parrainage : textes et prix de la page', () => {
  it('calcule le prix de chaque nombre de filleuls', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(n => prixAvecFilleuls(PRIX_STANDARD, n))).toEqual([7998, 6398, 4799, 3199, 1600, 0, 0])
  })
  it('écrit les prix ronds sans virgule', () => {
    expect(prixCourt(1600)).toBe('16\u00a0€')
    expect(prixCourt(4799)).toBe('47,99\u00a0€')
  })
  it('adapte le titre', () => {
    expect(titreParrainage(0)).toContain('Invite 5')
    expect(titreParrainage(1)).toBe('Un filleul, ton année baisse déjà')
    expect(titreParrainage(2)).toBe('Deux filleuls, ton année baisse déjà')
    expect(titreParrainage(7)).toContain('offerte')
  })
  it('limite la promesse à la première année Standard', () => {
    expect(messageInvitation('https://l/ABC')).toMatch(/première année Standard.*https:\/\/l\/ABC$/)
  })
})
