import { describe, expect, it } from 'vitest'
import { COMMUNES_TAXE, additionnellesDe, avecTaxes, tarifVote, taxeADemander, taxeCommune } from './taxe-communes'

describe('taxe de séjour par commune', () => {
  it('retrouve la commune par son nom et son département', () => {
    expect(taxeCommune('Colmar', '68')?.e3).toBe(1.68)
    expect(taxeCommune('chamonix', '74')?.nom).toBe('Chamonix-Mont-Blanc')
    expect(taxeCommune('Nîmes', '30')).not.toBeNull()
    expect(taxeCommune('Colmar', '67')).toBeNull()
    expect(taxeCommune('Lyon', null)).toBeNull()
  })
  it('donne le total publié par la DGFiP (Colmar 3 étoiles : 1,68 voté, 1,85 à collecter)', () => {
    const c = taxeCommune('Colmar', '68')!
    expect(avecTaxes(tarifVote(c, 3, false), c.plus)).toBe(1.85)
    expect(avecTaxes(1.7, 225)).toBe(5.53)
  })
  it('même département, mêmes taxes additionnelles', () => {
    const parDep = new Map<string, Set<number>>()
    for (const c of COMMUNES_TAXE) parDep.set(c.dep, (parDep.get(c.dep) ?? new Set()).add(c.plus))
    for (const [dep, s] of parDep) expect(s.size, dep).toBe(1)
    expect(additionnellesDe('92')).toEqual({ plus: 225, sur: true })
    expect(additionnellesDe('64').plus).toBe(44)
    expect(additionnellesDe('23')).toEqual({ plus: 10, sur: false })
  })
  it('non classé : 95 € la nuit, 2 adultes, 3 nuits à Lyon', () => {
    const r = taxeADemander({ classe: false, tarif: 5, plus: 10, prixNuit: 95, adultes: 2, enfants: 0, nuits: 3 })
    expect(r.communale).toBe(14.25)
    expect(r.total).toBe(15.68)
  })
  it('les enfants ne paient pas mais comptent dans le partage du prix', () => {
    const base = { classe: false, tarif: 5, plus: 10, prixNuit: 100, adultes: 2, nuits: 1 }
    expect(taxeADemander({ ...base, enfants: 2 }).total).toBeLessThan(taxeADemander({ ...base, enfants: 0 }).total)
  })
  it('classé : le total est le tarif affiché multiplié', () => {
    expect(taxeADemander({ classe: true, tarif: 1.85, plus: 0, prixNuit: 0, adultes: 2, enfants: 1, nuits: 4 }).total).toBe(14.8)
  })
})
