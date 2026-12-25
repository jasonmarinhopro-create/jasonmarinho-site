import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { annee, apresImpot } from './impot'
import { marcheDe, marchesDe, villesComparables } from './marche'
import type { Bien } from './calcul'

const B: Bien = { id: 'b', nom: 'T2', ville: 'Carcassonne', code_insee: '11069', type: 'appartement', chambres: 1, surface: 42, dpe: 'D', prix: 62000, travaux: 6000, charges: 130, prix_nuit: 100, nuits_an: 100, loyer_lld: null, points: {}, vise: true, logement_id: null }
const m = marcheDe('11069', 1)

describe('échéancier', () => {
  it('les capitaux annuels remboursent tout le prêt', () => {
    const t = Array.from({ length: 20 }, (_, i) => annee(100000, 3.7, 20, i + 1))
    expect(t.reduce((a, x) => a + x.capital, 0)).toBeCloseTo(100000, 0)
    expect(t[0].interets).toBeGreaterThan(t[19].interets)
    expect(annee(12000, 0, 10)).toEqual({ interets: 0, capital: 1200 })
  })
})

describe('impôt', () => {
  it('micro non classé : 30 % d’abattement, puis tranche et 18,6 %', () => {
    const x = apresImpot(B, null, m, { tranche: 30, classe: false })!
    expect(x.micro).toMatchObject({ base: 7000, impot: Math.round(7000 * 0.486), possible: true })
    expect(apresImpot(B, null, m, { tranche: 30, classe: true })!.micro.base).toBe(5000)
  })
  it('garde le régime le moins cher, et la somme tombe juste', () => {
    const x = apresImpot(B, null, m, { tranche: 30, classe: false })!
    expect(x.impot).toBe(Math.min(x.micro.impot, x.reel.impot))
    expect(x.reste).toBe(x.r.reste - x.impotMois)
  })
  it('au-dessus du plafond, le micro est écarté ; au-delà de 23 000 €, cotisations', () => {
    const x = apresImpot({ ...B, prix_nuit: 160 }, null, m, { tranche: 0, classe: false })!
    expect(x.micro.possible).toBe(false); expect(x.choix).toBe('reel'); expect(x.cotisations).toBe(false)
    expect(apresImpot({ ...B, prix_nuit: 240 }, null, m, { tranche: 0, classe: true })!.cotisations).toBe(true)
  })
  it('amortissement plafonné à 5 000 € par an, et jamais de base négative', () => {
    const x = apresImpot({ ...B, prix: 900000, travaux: 0 }, null, m, { tranche: 30, classe: false })!
    expect(x.detail.amortissement).toBe(5000); expect(x.reel.base).toBe(0)
  })
})

describe('villes entières', () => {
  it('Paris, Lyon et Marseille : entre leur arrondissement le moins et le plus cher', () => {
    for (const [c, a] of [['75056', '75101'], ['69123', '69381'], ['13055', '13201']]) {
      const v = marcheDe(c, 1)!
      expect(v.prixM2).toBeGreaterThan(1500); expect(v.nuit?.prix).toBe(marcheDe(a, 1)!.nuit?.prix)
    }
    expect(marcheDe('69123', 1)!.nom).toBe('Lyon')
  })
  it('comparateur : prix partout, une seule fois par ville', () => {
    const v = villesComparables()
    expect(v.length).toBeGreaterThan(30)
    expect(new Set(v.map(x => x[0].insee)).size).toBe(v.length)
    expect(v.every(x => x.length === 4 && x.every(y => y.nuit && y.prixM2))).toBe(true)
    expect(marchesDe('00000')).toBeNull()
  })
})
