import { describe, it, expect } from 'vitest'
import { pctParrain, montantReduit, decisionRecompense, filleulsDeLaPeriode, etapeFilleul, nouveauCode, codeValide, texteBarre, filleulPayeEmail, couponParrain, estCouponParrain, euros } from './regles'

describe('réductions', () => {
  it('20 % par filleul, plafond 100 %', () => {
    expect([0, 1, 2, 5, 7].map(pctParrain)).toEqual([0, 20, 40, 100, 100])
  })
  it('filleul Standard à 63,98 €, Fondateur parrain : 20 % de 39,98 €', () => {
    expect(montantReduit(7998, 20)).toBe(6398)
    expect(euros(montantReduit(7998, 20))).toBe('63,98')
    expect(montantReduit(3998, 20)).toBe(3198)
    expect(montantReduit(3998, 100)).toBe(0)
  })
})

describe('récompense du parrain', () => {
  const ok = { montantPaye: 6398, memePaiement: false, parrainActif: true, dejaCettePeriode: 0 }
  it('accordée quand le filleul paie', () => { expect(decisionRecompense(ok)).toEqual({ recompense: 'accordee', pct: 20 }) })
  it('refusée sans paiement, même moyen de paiement, parrain inactif', () => {
    expect(decisionRecompense({ ...ok, montantPaye: 0 }).recompense).toBe('refusee')
    expect(decisionRecompense({ ...ok, memePaiement: true })).toEqual({ recompense: 'refusee', pct: 0, motif: 'meme_paiement' })
    expect(decisionRecompense({ ...ok, parrainActif: false }).motif).toBe('parrain_inactif')
  })
  it('plafond : au-delà de 5, rien de plus', () => {
    expect(decisionRecompense({ ...ok, dejaCettePeriode: 4 })).toEqual({ recompense: 'accordee', pct: 100 })
    expect(decisionRecompense({ ...ok, dejaCettePeriode: 5 })).toEqual({ recompense: 'plafond', pct: 100 })
  })
  it('compteur remis à zéro après le renouvellement (nouvelle fin de période)', () => {
    const rows = [
      { recompense: 'accordee', periode_fin: '2027-03-01T00:00:00Z' },
      { recompense: 'accordee', periode_fin: '2027-03-01T00:00:00Z' },
      { recompense: 'plafond', periode_fin: '2027-03-01T00:00:00Z' },
      { recompense: 'accordee', periode_fin: '2026-03-01T00:00:00Z' },
    ]
    expect(filleulsDeLaPeriode(rows, '2027-03-01T00:00:00Z')).toBe(2)
    expect(filleulsDeLaPeriode(rows, '2028-03-01T00:00:00Z')).toBe(0)
    expect(filleulsDeLaPeriode(rows, null)).toBe(0)
  })
})

describe('divers', () => {
  it('étapes du filleul', () => {
    expect(etapeFilleul({ statut: 'refuse', paye_at: 'x' }, true)).toBe('refuse')
    expect(etapeFilleul({ statut: 'inscrit', paye_at: null }, false)).toBe('inscrit')
    expect(etapeFilleul({ statut: 'inscrit', paye_at: null }, true)).toBe('fiche_complete')
    expect(etapeFilleul({ statut: 'inscrit', paye_at: 'x' }, false)).toBe('payant')
  })
  it('codes', () => {
    const c = nouveauCode(n => new Uint8Array(n).map((_, i) => i * 37))
    expect(c).toHaveLength(8)
    expect(codeValide(c)).toBe(true)
    expect(codeValide('AB')).toBe(false)
    expect(estCouponParrain(couponParrain(40))).toBe(true)
    expect(estCouponParrain('jason15')).toBe(false)
  })
  it('barre et e-mail', () => {
    expect(texteBarre(2)).toBe('2 / 5 filleuls · -40 % sur ton prochain renouvellement')
    expect(texteBarre(9)).toContain('-100 %')
    const m = filleulPayeEmail({ prenom: 'Alex', pct: 40, montantCentimes: 4799, normalCentimes: 7998, dateRenouvellement: '6 mars 2027', espaceUrl: 'https://e', desinscriptionUrl: 'https://d' })
    expect(m.subject).toBe('Bravo, -20 % de plus : ton prochain renouvellement passe à 47,99 €')
    expect(m.text).toContain('Plus que 3 filleuls pour une année offerte.')
    expect(m.html + m.text).not.toMatch(/—/)
  })
})
