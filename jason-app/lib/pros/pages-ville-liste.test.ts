import { describe, it, expect } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { injectProsIntoVillePages } from '../../../scripts/lib/inject-ville-pros.mjs'
import { avecVoirPlus } from '../../../scripts/lib/annuaire-hote.mjs'
import { avecMasquage } from '../../../scripts/lib/non-revendiquees.mjs'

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

describe('liste courte des annuaires et pages région', () => {
  const carte = (i: number, nr: boolean) => `<a class="card pc"${nr ? ` data-fiche-non-revendiquee="n${i}"` : ''}>${i}</a>`
  const html = `<html><body><div class="grid">${Array.from({ length: 20 }, (_, i) => carte(i, i > 0)).join('')}</div></body></html>`
  it('garde toutes les cartes dans la page et ne s’ajoute qu’une fois', () => {
    const une = avecMasquage(avecVoirPlus(html))
    expect(une.match(/class="card pc"/g)).toHaveLength(20)
    expect(avecMasquage(avecVoirPlus(une))).toBe(une)
  })
  it('scripts valides', () => {
    const scripts = [...avecMasquage(avecVoirPlus(html)).matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])
    expect(scripts).toHaveLength(2)
    for (const s of scripts) expect(() => new Function(s)).not.toThrow()
  })
})
