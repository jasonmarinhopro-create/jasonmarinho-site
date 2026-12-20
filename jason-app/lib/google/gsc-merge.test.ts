import { describe, expect, it } from 'vitest'
import { fusionnerProprietes, versAncienDomaine, versNouveauDomaine } from './gsc-merge'

const row = (keys: string[], clicks: number, impressions: number, position: number) => ({ keys, clicks, impressions, ctr: 0, position })

describe('gsc-merge', () => {
  it('réécrit les adresses entre les deux domaines', () => {
    expect(versNouveauDomaine('https://jasonmarinho.com/menage-lcd-lyon')).toBe('https://guidhote.fr/menage-lcd-lyon')
    expect(versNouveauDomaine('https://www.jasonmarinho.com/')).toBe('https://guidhote.fr/')
    expect(versNouveauDomaine('https://jasonmarinho.com.evil.fr/x')).toBe('https://jasonmarinho.com.evil.fr/x')
    expect(versAncienDomaine('https://guidhote.fr/annuaires/menage/x')).toBe('https://jasonmarinho.com/annuaires/menage/x')
    expect(versAncienDomaine('/photographe-lcd-')).toBe('/photographe-lcd-')
  })
  it('additionne une même page vue sous les deux domaines', () => {
    const out = fusionnerProprietes(
      [row(['https://guidhote.fr/menage-lcd-lyon'], 1, 300, 4)],
      [row(['https://jasonmarinho.com/menage-lcd-lyon'], 2, 100, 8)],
      0,
    )
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ keys: ['https://guidhote.fr/menage-lcd-lyon'], clicks: 3, impressions: 400, position: 5 })
    expect(out[0].ctr).toBeCloseTo(3 / 400)
  })
  it('additionne les jours et applique la limite après tri', () => {
    const out = fusionnerProprietes(
      [row(['2026-12-15'], 0, 40, 9)],
      [row(['2026-12-10'], 3, 50, 10), row(['2026-12-15'], 1, 10, 5)],
      -1,
      1,
    )
    expect(out).toEqual([{ keys: ['2026-12-10'], clicks: 3, impressions: 50, ctr: 3 / 50, position: 10 }])
  })
  it('ne touche que la clé page (recherche × page)', () => {
    const out = fusionnerProprietes([], [row(['jasonmarinho.com avis', 'https://jasonmarinho.com/'], 1, 2, 1)], 1)
    expect(out[0].keys).toEqual(['jasonmarinho.com avis', 'https://guidhote.fr/'])
  })
})
