import { it, expect } from 'vitest'
import { compareEnLigne } from './reprise'

it('compte les doublons et les absents, sans regarder trop loin', () => {
  const medias = [
    { id: '1', caption: 'Dégâts  après', timestamp: '2027-01-01T17:05:00+0000' },
    { id: '2', caption: 'Dégâts après', timestamp: '2027-01-01T17:00:00+0000' },
    { id: '3', caption: 'Vieux', timestamp: '2026-11-01T17:00:00+0000' },
  ]
  const base = [{ id: '1', legende: 'Dégâts après' }, { id: '9', legende: 'Jamais parti' }]
  expect(compareEnLigne(medias, base, Date.parse('2026-12-28T00:00:00Z'))).toEqual({ en_ligne: 2, en_base: 2, doublons: 1, absents_du_reseau: 1 })
})
