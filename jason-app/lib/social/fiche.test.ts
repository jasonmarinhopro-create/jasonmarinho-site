import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { insecables, parseFiche } from './fiche'

describe('parseFiche', () => {
  it('lit chaque fiche du dépôt sans rien perdre', () => {
    const dir = '../data/youtube/fiches'
    for (const f of readdirSync(dir)) {
      const raw = readFileSync(`${dir}/${f}`, 'utf8'), brut = JSON.parse(insecables(raw)), lue = parseFiche(raw)
      expect(lue?.slug).toBe(f.replace('.json', ''))
      expect(lue).toEqual({ calcul: [], ...brut })
    }
  })
  it('rend null si la fiche manque ou est abîmée', () => {
    for (const x of [null, '{oups', '{}', '{"slug":"abc","points":[]}']) expect(parseFiche(x)).toBeNull()
  })
  it('écarte une source qui n’est pas en https', () => {
    const f = parseFiche(JSON.stringify({ slug: 'abc', points: [{ titre: 'a', simple: 'b', sources: [{ nom: 'x', url: 'javascript:alert(1)' }] }] }))
    expect(f?.points[0].sources).toEqual([])
  })
})
