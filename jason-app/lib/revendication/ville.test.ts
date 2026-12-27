import { describe, expect, it } from 'vitest'
import { slugFiche } from './ville'

describe('slugFiche', () => {
  it('range la fiche sur la page de sa ville, même avec le nom officiel complet', () => {
    expect(slugFiche('Chamonix-Mont-Blanc')).toBe('chamonix')
    expect(slugFiche('La Baule-Escoublac')).toBe('la-baule')
    expect(slugFiche('Le Touquet-Paris-Plage')).toBe('le-touquet')
    expect(slugFiche('Saint-Étienne')).toBe('saint-etienne')
    expect(slugFiche("Les Sables-d'Olonne")).toBe('les-sables-d-olonne')
  })
  it('garde le nom simplifié sans page de ville', () => {
    expect(slugFiche('Villeurbanne')).toBe('villeurbanne')
  })
})
