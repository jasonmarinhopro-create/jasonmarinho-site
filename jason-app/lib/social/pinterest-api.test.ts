import { describe, it, expect } from 'vitest'
import { buildPinterestAuthorizeUrl, slugOfPin, statsBySlug, toPinStat } from './pinterest'

describe('statistiques Pinterest', () => {
  it('demande la lecture seule', () => {
    const u = new URL(buildPinterestAuthorizeUrl('https://app.guidhote.fr/api/social/callback/pinterest', 'abc'))
    expect(u.searchParams.get('scope')).toBe('user_accounts:read,boards:read,pins:read')
    expect(u.searchParams.get('state')).toBe('abc')
  })
  it('retrouve l’article d’une épingle', () => {
    expect(slugOfPin('https://guidhote.fr/blog/gel-degat-des-eaux?utm_source=pinterest')).toBe('gel-degat-des-eaux')
    expect(slugOfPin('https://exemple.fr/blog/x')).toBeNull()
    expect(slugOfPin(null)).toBeNull()
  })
  it('lit les mesures depuis la création, sinon 90 jours, sinon zéro', () => {
    const l = 'https://guidhote.fr/blog/a'
    expect(toPinStat({ id: '1', link: l, pin_metrics: { '90d': { impression: 1 }, lifetime_metrics: { impression: 40, save: 3, pin_click: 5, clickthrough: 2 } } })).toMatchObject({ slug: 'a', vues: 40, enregistrements: 3, clics: 5, clics_site: 2 })
    expect(toPinStat({ id: '2', pin_metrics: { '90d': { IMPRESSION: 7, OUTBOUND_CLICK: 1 } } })).toMatchObject({ vues: 7, clics_site: 1 })
    expect(toPinStat({ id: '3', pin_metrics: null })).toMatchObject({ vues: 0, titre: '' })
  })
  it('additionne la même épingle sur deux tableaux', () => {
    const p = (id: string, vues: number) => toPinStat({ id, link: 'https://guidhote.fr/blog/a', pin_metrics: { lifetime_metrics: { impression: vues } } })
    expect(statsBySlug([p('1', 10), p('2', 5)]).get('a')?.vues).toBe(15)
  })
})
