import { describe, it, expect } from 'vitest'
import { hasHeaderTabs, hubTitle } from './hub-tabs'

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

describe('hubTitle', () => {
  it('donne le nom de l’espace, pas celui de l’onglet', () => {
    expect(hubTitle('/dashboard/calendrier/menage')).toBe('Calendrier')
    expect(hubTitle('/dashboard/apprendre/guide/statut')).toBe("S'informer")
    expect(hubTitle('/dashboard/admin/suivi')).toBe('QG demandes')
  })
  it('ne prend pas une leçon, une fiche membre ou les actualités d’un pro', () => {
    expect(hubTitle('/dashboard/formations')).toBe('Formations')
    expect(hubTitle('/dashboard/formations/optimiser-annonce')).toBeNull()
    expect(hubTitle('/dashboard/admin/membres/abc')).toBeNull()
    expect(hubTitle('/dashboard/ma-fiche-menage/actualites')).toBeNull()
  })
})
