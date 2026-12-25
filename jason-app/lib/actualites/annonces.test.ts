import { describe, it, expect } from 'vitest'
import { existsSync } from 'fs'
import { join } from 'path'
import { annoncesPro } from './annonces-pro'
import { METIERS_JOURNAL } from './detail'
import { ANNONCES, COURRIER, annoncesDuJour } from './annonces'

describe('petites annonces du journal', () => {
  it.each([COURRIER, ...ANNONCES].filter(a => a.href.startsWith('/')).map(a => a.href.split('?')[0]))('la page %s existe', p => {
    expect(existsSync(join(__dirname, '..', '..', 'app', p, 'page.tsx'))).toBe(true)
  })
  it('sans doublon, courrier en tête, et change chaque jour', () => {
    const a = annoncesDuJour('2026-12-24', 4), b = annoncesDuJour('2026-12-25', 4)
    expect(a).toHaveLength(4)
    expect(a[0]).toBe(COURRIER)
    expect(new Set(a.map(x => x.id)).size).toBe(4)
    expect(a.map(x => x.id)).not.toEqual(b.map(x => x.id))
  })
})

describe('petites annonces des pros', () => {
  it.each(METIERS_JOURNAL)('%s : pages qui existent, sans doublon, fiche gardée en vue admin', m => {
    const a = annoncesPro(m, '2026-12-25')
    expect(new Set(a.map(x => x.id)).size).toBe(a.length)
    for (const x of a) expect(existsSync(join(__dirname, '..', '..', 'app', x.href, 'page.tsx'))).toBe(true)
    expect(annoncesPro(m, '2026-12-25', 'x1').every(x => x.href.endsWith('?id=x1'))).toBe(true)
  })
})
