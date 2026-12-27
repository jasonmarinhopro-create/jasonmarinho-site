import { expect, it } from 'vitest'
import { dansGroupe } from './groupes'
it('range les villes du comparatif', () => {
  expect(dansGroupe('75056', 'grandes')).toBe(true)
  expect(dansGroupe('64122', 'mer')).toBe(true)
  // Nice est une grande ville au bord de la mer
  expect(dansGroupe('06088', 'grandes') && dansGroupe('06088', 'mer')).toBe(true)
  expect(dansGroupe('75056', 'autres')).toBe(false)
  expect(dansGroupe('21231', 'autres')).toBe(true)
})
