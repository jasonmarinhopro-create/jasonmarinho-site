import { describe, it, expect } from 'vitest'
import { prixMinimum, noteAvecPrix, prixDepuisNote } from './prix-minimum'

describe('prix minimum', () => {
  it("retrouve l'exemple de la leçon", () => {
    expect(prixMinimum({ charges: 1000, nuits: 18, menage: 60, duree: 3 })).toEqual({ total: 93, charges: 56, menage: 20, frais: 17 })
  })
  it('les lignes font toujours le total', () => {
    for (const charges of [400, 950, 2500]) for (const nuits of [5, 17, 30]) for (const duree of [1, 7]) {
      const r = prixMinimum({ charges, nuits, menage: 85, duree })
      expect(r.charges + r.menage + r.frais).toBe(r.total)
    }
  })
  it('garde le prix dans la note sans effacer le reste', () => {
    const n = noteAvecPrix('Demander un devis', 93)
    expect(n).toBe('Mon prix minimum sur Airbnb : 93 € la nuit\nDemander un devis')
    expect(noteAvecPrix(n, 101)).toBe('Mon prix minimum sur Airbnb : 101 € la nuit\nDemander un devis')
    expect(prixDepuisNote(noteAvecPrix(n, 101))).toBe(101)
    expect(prixDepuisNote('rien')).toBeNull()
  })
})
