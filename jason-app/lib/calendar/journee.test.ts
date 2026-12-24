import { describe, expect, it } from 'vitest'
import { journee } from './journee'

const S = (key: string, logement: string, start: string, end: string) => ({ key, who: key, logement, start, end, canal: 'direct' })
const M = (id: string, logementName: string, o: { date?: string; sameDay?: boolean; done?: boolean } = {}) => ({ id, logementName, date: '2026-12-23', sameDay: false, done: false, ...o })
const D = '2026-12-23'

describe('journee', () => {
  const j = journee(
    [S('a', 'Studio 10', '2026-12-20', D), S('b', 'Studio 2', '2026-12-19', D), S('c', 'Studio 2', D, '2026-12-27'), S('d', 'Villa', '2026-12-22', '2026-12-28'), S('e', 'Loft', D, '2026-12-24')],
    [M('m1', 'Studio 10'), M('m2', 'studio 2'), M('m3', 'Cabane', { sameDay: true, done: true }), M('m4', 'Villa', { date: '2026-12-28' })], D)
  it('ne garde que ce qui bouge ce jour-là', () => {
    expect(j.departs.map(s => s.key)).toEqual(['b', 'a'])
    expect(j.arrivees.map(s => s.key)).toEqual(['e', 'c'])
  })
  it('met les ménages pressés devant et les ménages faits à la fin', () => {
    expect(j.menages.map(m => [m.id, m.sameDay])).toEqual([['m2', true], ['m1', false], ['m3', true]])
  })
  it('dit si le logement est prêt pour l’arrivée', () => {
    expect(j.arrivees.map(s => s.menage)).toEqual([null, 'a-faire'])
    expect(journee([S('c', 'Studio 2', D, '2026-12-27')], [M('m2', 'Studio 2', { done: true })], D).arrivees[0].menage).toBe('fait')
  })
})
