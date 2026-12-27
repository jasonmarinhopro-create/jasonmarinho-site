import { describe, expect, it } from 'vitest'
import { comparerStatuts, etatTva, marches, moisParSaison, prixAffiche, prixGarde, simulerImpot } from './outils'

describe('impôt d’une année de location', () => {
  it('non classé : 30 % non imposés, tranche + 18,6 %', () => {
    const r = simulerImpot({ ca: 10000, classe: false, tmi: 0.11 })
    expect(r.base).toBe(7000)
    expect(r.total).toBeCloseTo(7000 * 0.296, 6)
    expect(r.depasse).toBe(false)
  })
  it('classé : 50 % non imposés', () => expect(simulerImpot({ ca: 10000, classe: true, tmi: 0 }).base).toBe(5000))
  it('rien à payer sous 305 €', () => expect(simulerImpot({ ca: 300, classe: false, tmi: 0.3 }).total).toBe(0))
  it('au-dessus de 23 000 €, les cotisations remplacent les 18,6 %', () => {
    expect(simulerImpot({ ca: 23000, classe: true, tmi: 0.11 }).urssaf).toBe(false)
    const r = simulerImpot({ ca: 30000, classe: true, tmi: 0.11 })
    expect(r.urssaf).toBe(true)
    expect(r.social).toBeCloseTo(15000 * 0.32, 6)
  })
  it('garde la base déjà connue du compte', () => expect(simulerImpot({ ca: 10000, classe: false, tmi: 0.11, base: 6200 }).base).toBe(6200))
})

describe('marches', () => {
  it('non classé', () => {
    expect(marches(19400, false)).toMatchObject({ rang: 1, prochain: 23000, encore: 3600 })
    expect(marches(15000, false).rang).toBe(0)
    expect(marches(90000, false)).toMatchObject({ rang: 3, prochain: null, encore: null })
  })
  it('classé : pas de marche à 15 000 €', () => expect(marches(19400, true)).toMatchObject({ seuils: [0, 23000, 83600], rang: 0, prochain: 23000 }))
})

describe('statuts, TVA, prix, saisons', () => {
  it('EI et société', () => {
    const r = comparerStatuts(40000, 0.3)
    expect(r.ei.net).toBeCloseTo(40000 * 0.68 * 0.7, 6)
    expect(r.societe.net).toBeCloseTo(40000 * 0.85 * 0.686, 6)
    expect(comparerStatuts(52500, 0).societe.is).toBeCloseTo(42500 * 0.15 + 2500, 6)
  })
  it('TVA', () => {
    expect(etatTva(200000, false)).toBe('exoneree')
    expect(etatTva(85000, true)).toBe('franchise')
    expect(etatTva(90000, true)).toBe('tolerance')
    expect(etatTva(93501, true)).toBe('due')
  })
  it('prix affiché et gardé', () => {
    expect(prixAffiche(95, 15.5)).toBe(112)
    expect(prixAffiche(95, 0, 140)).toBe(133)
    expect(prixGarde(112, 15.5)).toBeCloseTo(94.64, 2)
  })
  it('mois', () => expect(moisParSaison([4, 5, 7, 8, 9, 9, 14, 16, 9, 8, 5, 6])).toEqual({ basse: [0, 1, 10, 11], haute: [6, 7] }))
})
