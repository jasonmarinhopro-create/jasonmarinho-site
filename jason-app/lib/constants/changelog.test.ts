import { describe, it, expect } from 'vitest'
import { CHANGELOG, changelogFor, FIGEES_APRES, isFormationAnnouncement } from './changelog'

describe('changelogFor', () => {
  it('garde tout par défaut', () => {
    expect(changelogFor(false)).toBe(CHANGELOG)
    expect(changelogFor(undefined)).toBe(CHANGELOG)
  })
  it('compte mis à part : aucune nouveauté récente ni annonce de formation, liste jamais vide', () => {
    const hidden = changelogFor(true)
    expect(hidden.some(isFormationAnnouncement)).toBe(false)
    expect(hidden.every(e => e.date < FIGEES_APRES)).toBe(true)
    expect(hidden.length).toBeGreaterThan(0)
  })
})
