import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { anneeVille } from './apres-frais'
import { revenus, type Bien } from './calcul'
import { communeParNom, marcheDe } from './marche'

describe('une ville sur une année', () => {
  it('donne les mêmes chiffres que Mon achat', () => {
    const m = marcheDe('69123', 1)!, v = anneeVille(m)!
    const b: Bien = { id: '', nom: '', ville: '', code_insee: '69123', type: 'appartement', chambres: 1, surface: 42, dpe: null, prix: 200000, travaux: 0, charges: null, prix_nuit: null, nuits_an: null, loyer_lld: null, points: {}, vise: false, logement_id: null }
    const r = revenus(b, null, m)!
    expect(v.an).toBe(r.an)
    expect(Math.abs(v.reste / 12 - (r.loyers - r.commission - r.menage))).toBeLessThan(2)
  })
  it('retrouve une commune par son nom et son département', () => {
    expect(communeParNom('Lyon', '69')).toBe('69123')
    expect(communeParNom('Paris', '75')).toBe('75056')
    expect(communeParNom('Saint-Denis', '93')).toBe('93066')
    expect(communeParNom('Nulle Part', '69')).toBeNull()
    expect(communeParNom('Lyon', null)).toBeNull()
  })
})
