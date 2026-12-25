import { describe, expect, it } from 'vitest'
import * as source from '../../../scripts/data/partenaires-besoins.mjs'
import { BESOINS, CONSEILS } from './besoins'
import { PARTNERS } from './partenaires'

describe('conseils de la page Partenaires', () => {
  it('suit la source commune (sinon : node scripts/build-partenaires.mjs)', () => {
    expect(BESOINS).toEqual(source.BESOINS)
    expect(Object.keys(CONSEILS)).toEqual(Object.keys(source.CONSEILS))
    for (const [k, c] of Object.entries(source.CONSEILS as Record<string, object>)) {
      const { avis: _a, ...reste } = c as { avis?: string }
      expect(CONSEILS[k]).toMatchObject(reste)
    }
  })
  it('chaque choix mène à un conseil, et chaque partenaire affilié est proposé', () => {
    const vus = new Set(BESOINS.flatMap(b => b.choix.map(c => c.conseil)))
    for (const k of vus) expect(CONSEILS[k], k).toBeDefined()
    const noms = [...vus].map(k => CONSEILS[k].nom)
    for (const p of PARTNERS.filter(x => x.badge === 'affilie')) expect(noms).toContain(p.nom)
  })
  it('Driing passe en premier pour louer en direct, avec la mention de co-fondateur', () => {
    expect(BESOINS.find(b => b.titre === 'Louer en direct')?.choix[0].conseil).toBe('driing')
    expect(CONSEILS.driing.limite).toContain('co-fondateur')
    expect(CONSEILS.driing.affilie).toBe(false)
  })
  it('ni tiret cadratin, ni « nous », ni lien incomplet', () => {
    const t = JSON.stringify([BESOINS, CONSEILS])
    expect(t).not.toMatch(/—|\bnous\b|\bnotre\b/i)
    for (const c of Object.values(CONSEILS)) { expect(c.href).toMatch(/^https:\/\//); if (c.avis) expect(c.avis).toMatch(/^https:\/\/guidhote\.fr\//) }
  })
})
