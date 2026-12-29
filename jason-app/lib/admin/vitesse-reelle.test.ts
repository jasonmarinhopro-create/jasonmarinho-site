import { describe, it, expect } from 'vitest'
import { centile75, familleDePage, vitesseSiteCheck } from './vitesse-reelle'

const n = (nb: number, lcp_ms: number, path = '/', device = 'mobile') => Array.from({ length: nb }, () => ({ path, device, lcp_ms }))

describe('vitesse réelle du site', () => {
  it('75e centile', () => {
    expect(centile75([])).toBe(0)
    expect(centile75([4, 1, 3, 2])).toBe(3)
    expect(centile75([10])).toBe(10)
  })
  it('range les pages par famille', () => {
    expect(familleDePage('/')).toBe('Accueil')
    expect(familleDePage('/menage-lcd-lyon')).toBe('Pages de ville')
    expect(familleDePage('/devenir-hote-airbnb-colmar/')).toBe('Pages de ville')
    expect(familleDePage('/blog/un-article')).toBe('Blog')
    expect(familleDePage('/tarifs')).toBe('Autres pages')
  })
  it('trop peu de visites : aucun verdict', () => {
    const c = vitesseSiteCheck(n(5, 9000))
    expect(c.level).toBe('ok')
    expect(c.summary).toContain('5 visites sur les 20')
    expect(c.items).toEqual([])
  })
  it('site rapide', () => {
    const c = vitesseSiteCheck(n(40, 1800))
    expect(c.level).toBe('ok')
    expect(c.summary).toContain('1,8 s')
  })
  it('une famille lente est signalée même si l’ensemble va bien', () => {
    const c = vitesseSiteCheck([...n(200, 1500), ...n(25, 5200, '/blog/a', 'desktop')])
    expect(c.level).toBe('warn')
    expect(c.items.find(i => i.label === 'Blog')?.level).toBe('warn')
    expect(c.items.find(i => i.label === 'Accueil')?.level).toBe('ok')
  })
  it('ignore les mesures absurdes et les petits groupes', () => {
    const c = vitesseSiteCheck([...n(30, 2000), ...n(5, 0), ...n(3, 90_000), ...n(4, 9000, '/blog/a')])
    expect(c.items.some(i => i.label === 'Blog')).toBe(false)
  })
})
