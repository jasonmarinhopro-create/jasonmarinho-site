import { expect, it } from 'vitest'
import { nouvelleAdresse } from './anciens-outils'
it('garde les anciennes adresses des outils', () => {
  expect(nouvelleAdresse('simulateurs', '', '#fiscal')).toBe('/dashboard/outils/impots')
  expect(nouvelleAdresse('simulateurs', '?tab=statut', '')).toBe('/dashboard/outils/impots#statut')
  expect(nouvelleAdresse('simulateurs', '', '#rentabilite')).toBe('/dashboard/investir')
  expect(nouvelleAdresse('simulateurs', '', '')).toBe('/dashboard/outils')
  expect(nouvelleAdresse('calculateurs', '?logement=abc', '')).toBe('/dashboard/outils/prix?logement=abc')
  expect(nouvelleAdresse('calculateurs', '?logement=abc', '#revenus')).toBe('/dashboard/outils/ville?logement=abc')
  expect(nouvelleAdresse('outils-impression', '?logement=abc', '#qr')).toBe('/dashboard/outils/affiche?logement=abc#qr')
})
