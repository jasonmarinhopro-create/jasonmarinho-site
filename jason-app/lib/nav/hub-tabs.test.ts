import { describe, it, expect } from 'vitest'
import { hasHeaderTabs } from './hub-tabs'

describe('hasHeaderTabs', () => {
  it('reconnaît les espaces à onglets et leurs sous-pages', () => {
    expect(hasHeaderTabs('/dashboard/calendrier')).toBe(true)
    expect(hasHeaderTabs('/dashboard/calendrier/menage')).toBe(true)
    expect(hasHeaderTabs('/dashboard/finances/revenus')).toBe(true)
    expect(hasHeaderTabs('/dashboard/apprendre/guide/statut')).toBe(true)
  })
  it('ignore les autres pages et les préfixes trompeurs', () => {
    expect(hasHeaderTabs('/dashboard')).toBe(false)
    expect(hasHeaderTabs('/dashboard/apprendre/formations')).toBe(false)
    expect(hasHeaderTabs('/dashboard/calendriers')).toBe(false)
  })
})
