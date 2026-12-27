import { describe, it, expect } from 'vitest'
import { lireCout, parMois } from './couts'

it('ramène un coût annuel au mois', () => { expect(parMois({ montant: 24, periode: 'an' })).toBe(2); expect(parMois({ montant: null, periode: 'mois' })).toBe(0) })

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
