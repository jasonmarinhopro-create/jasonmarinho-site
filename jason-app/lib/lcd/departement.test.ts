import { expect, it } from 'vitest'
import { departementDe } from './departement'
it('lit le département d’une adresse', () => {
  expect(departementDe('12 rue Neuve, 69001 Lyon')).toBe('69')
  expect(departementDe('Ajaccio 20000')).toBe('2A')
  expect(departementDe('20200 Bastia')).toBe('2B')
  expect(departementDe('97400 Saint-Denis')).toBe('974')
  expect(departementDe('Rua Augusta 24, 1100-053 Lisboa')).toBeNull()
  expect(departementDe(null)).toBeNull()
})
