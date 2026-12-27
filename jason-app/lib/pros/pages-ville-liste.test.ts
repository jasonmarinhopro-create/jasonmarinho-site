import { describe, it, expect } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { injectProsIntoVillePages } from '../../../scripts/lib/inject-ville-pros.mjs'

// Jason, 27/12/2026 : 3 fiches puis « Voir les N autres » sur ordinateur, une ligne à glisser sur téléphone
function page(inscrits: number, nonRevendiques: number): string {
  const root = mkdtempSync(join(tmpdir(), 'ville-'))
  mkdirSync(join(root, 'photographe-lcd-paris'))
  const file = join(root, 'photographe-lcd-paris', 'index.html')
  writeFileSync(file, '<html><body><header></header><main></main></body></html>')
  const pros = [
    ...Array.from({ length: inscrits }, (_, i) => ({ ville: 'Paris', url: `/i${i}`, name: `Inscrit ${i}` })),
    ...Array.from({ length: nonRevendiques }, (_, i) => ({ ville: 'Paris', url: `/n${i}`, name: `Autre ${i}`, publicId: `id${i}`, etiquette: 'Fiche non revendiquée' })),
  ]
  injectProsIntoVillePages({ root, prefix: 'photographe-lcd', metier: 'photographe LCD', pros })
  return readFileSync(file, 'utf8')
}

describe('liste des pros sur une page de ville', () => {
  it('garde toutes les fiches dans la page et ajoute le bouton au-delà de 3', () => {
    const html = page(1, 10)
    expect(html.match(/class="vp-card"/g)).toHaveLength(11)
    expect(html).toContain('class="vp-plus"')
    expect(html).toContain('class="vp-all n3"')
    expect(html.indexOf('/i0')).toBeLessThan(html.indexOf('/n0'))
  })
  it('pas de bouton jusqu’à 3 fiches, pas de ligne à glisser pour une seule', () => {
    expect(page(1, 2)).not.toContain('class="vp-plus"')
    const seul = page(1, 0)
    expect(seul).toContain('class="vp-all n1"')
    expect(seul).not.toContain('class="vp-hint"')
  })
})
