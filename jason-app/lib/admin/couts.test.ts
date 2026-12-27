import { describe, it, expect } from 'vitest'
import { bilanMois, lireCout, type Cout } from './couts'
import { netOfSubscription } from './sales'

const cout = (nom: string, montant: number | null, periode: 'mois' | 'an' = 'mois'): Cout => ({ id: nom, nom, montant, periode, detail: null, conseil: null })

describe('bilan du mois', () => {
  it('abonnements, frais, cotisations, outils : même net qu’avant', () => {
    const b = bilanMois([{ annuel: 120, paiements: 1 }, { annuel: 120, paiements: 1 }], [cout('A', 10), cout('B', 24, 'an'), cout('C', null)])
    expect(b.rentre).toBe(20)
    expect(b.outils).toBe(12)
    expect(b.reste).toBeCloseTo((2 * netOfSubscription(120)) / 12 - 12, 1)
    expect(b.sansPrix).toEqual(['C'])
  })
  it('paiement chaque mois : 12 fois les frais fixes', () => {
    expect(bilanMois([{ annuel: 24, paiements: 12 }], []).stripe).toBeCloseTo((24 * 0.015 + 12 * 0.25) / 12, 2)
  })
  it('rien ne rentre, rien ne sort', () => expect(bilanMois([], [])).toMatchObject({ rentre: 0, reste: 0, sansPrix: [] }))
})

describe('saisie d’un coût', () => {
  it('virgule, euro, prix vide', () => {
    expect(lireCout({ nom: ' Serveur ', montant: '12,50 €', periode: 'an' })).toEqual({ ok: true, cout: { nom: 'Serveur', montant: 12.5, periode: 'an', detail: null } })
    expect(lireCout({ nom: 'X', montant: '' })).toMatchObject({ ok: true, cout: { montant: null, periode: 'mois' } })
  })
  it('refuse sans nom ou avec un prix illisible', () => {
    expect(lireCout({ nom: '', montant: '3' }).ok).toBe(false)
    expect(lireCout({ nom: 'X', montant: 'abc' }).ok).toBe(false)
    expect(lireCout({ nom: 'X', montant: '-3' }).ok).toBe(false)
  })
})
