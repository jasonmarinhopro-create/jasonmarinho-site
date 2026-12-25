import { describe, expect, it } from 'vitest'
import { isTaken, monthDays, splitName } from './saisie'

describe('isTaken', () => {
  const s = [{ logement: 'Studio ', start: '2026-12-25', end: '2026-12-28' }]
  it('voit un chevauchement, dans le bon logement seulement', () => {
    expect(isTaken(s, 'studio', '2026-12-27', '2026-12-29')).toBe(true)
    expect(isTaken(s, 'Loft', '2026-12-27', '2026-12-29')).toBe(false)
  })
  it('laisse arriver le jour d’un départ, et partir le jour d’une arrivée', () => {
    expect(isTaken(s, 'Studio', '2026-12-28', '2026-12-30')).toBe(false)
    expect(isTaken(s, 'Studio', '2026-12-23', '2026-12-25')).toBe(false)
  })
})

describe('splitName', () => {
  it('sépare le prénom du nom', () => {
    expect(splitName('  Marie  Petit Durand ')).toEqual({ prenom: 'Marie', nom: 'Petit Durand' })
    expect(splitName('Marie')).toEqual({ prenom: 'Marie', nom: '' })
  })
})

describe('monthDays', () => {
  it('commence le lundi et compte les jours', () => {
    const d = monthDays(2026, 11)
    expect(d.slice(0, 2)).toEqual([null, '2026-12-01'])
    expect(d[d.length - 1]).toBe('2026-12-31')
    expect(monthDays(2028, 1).filter(Boolean)).toHaveLength(29)
  })
})
