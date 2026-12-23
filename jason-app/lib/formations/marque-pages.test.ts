import { describe, it, expect } from 'vitest'
import { FORMATION_CONTENT_MAP } from '@/app/dashboard/admin/formations/[slug]/contentMap'
import { MARQUE_PAGES, SCENE_KEYS, marquePagesDe, sceneSvg } from './marque-pages'

const lecons = (slug: string) => (FORMATION_CONTENT_MAP[slug] as { modules: Array<{ lessons: Array<{ id: number }> }> }).modules.flatMap(m => m.lessons.map(l => l.id))

describe('marque-pages des formations', () => {
  it('chaque formation a les siens', () => {
    expect(Object.keys(MARQUE_PAGES).sort()).toEqual(Object.keys(FORMATION_CONTENT_MAP).sort())
  })
  it.each(Object.keys(MARQUE_PAGES))('%s', slug => {
    const m = MARQUE_PAGES[slug]
    expect(m.length).toBe(6)
    expect(marquePagesDe(slug, lecons(slug)).length, 'leçons existantes').toBe(6)
    expect(new Set(m.map(x => x.scene)).size, 'une scène par marque-page').toBe(6)
    expect(new Set(m.map(x => x.lecon)).size, 'une leçon par marque-page').toBe(6)
    for (const x of m) {
      expect(x.titre.length, x.titre).toBeLessThanOrEqual(17)
      for (const mot of x.titre.split(' ')) expect(mot.length, mot).toBeLessThanOrEqual(11)
      expect(x.phrase.length, x.phrase).toBeLessThanOrEqual(95)
      expect(x.titre + x.phrase).not.toMatch(/—/)
    }
  })
  it('les leçons disparues sont retirées', () => {
    expect(marquePagesDe('mettre-le-bon-prix-lcd', [1, 2]).map(x => x.lecon)).toEqual([1, 2])
    expect(marquePagesDe('inconnue', [1])).toEqual([])
  })
  it('toutes les scènes se dessinent dans les six papiers', () => {
    for (const k of SCENE_KEYS) for (let i = 0; i < 6; i++) expect(sceneSvg(k, i)).not.toMatch(/undefined|NaN/)
  })
})
