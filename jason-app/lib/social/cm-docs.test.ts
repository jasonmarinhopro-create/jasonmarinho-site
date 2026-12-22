import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { parseVideos } from './cm-docs'

describe('parseVideos', () => {
  it('lit le programme du dépôt, chaque état a un libellé', () => {
    const v = parseVideos(readFileSync('../data/youtube/programme.json', 'utf8'))
    expect(v.length).toBeGreaterThan(3)
    for (const x of v) { expect(x.question).toBeTruthy(); expect(x.etatLabel).not.toBe(x.etat) }
  })
  it('rend une liste vide si le fichier manque ou est abîmé', () => {
    expect(parseVideos(null)).toEqual([])
    expect(parseVideos('{oups')).toEqual([])
  })
})
