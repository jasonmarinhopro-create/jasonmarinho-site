import { describe, it, expect } from 'vitest'
import { proposerMessageLien, CATEGORIES } from './liens'

describe('proposerMessageLien', () => {
  it('chaque catégorie donne un texte propre, au vouvoiement, sans tiret cadratin ni « nous »', () => {
    for (const categorie of Object.keys(CATEGORIES)) {
      const m = proposerMessageLien({ categorie })
      expect(m.objet.length).toBeGreaterThan(10)
      expect(m.texte).toContain('Bien à vous,')
      expect(`${m.objet} ${m.texte}`).not.toMatch(/—|\bnous\b|\bnotre\b|\btu\b/i)
    }
  })
})
