import { describe, it, expect } from 'vitest'
import { formatDe, lignes, mesures, slugDe } from '../../../scripts/social/mesures.mjs'
import { insightValues } from './meta'
import { shareStatsPath } from './linkedin'

const maintenant = new Date('2026-12-24T12:00:00Z')
const cible = (platform: string, x = {}) => ({ platform, status: 'published', published_at: '2026-12-10T17:00:00Z', like_count: 2, comment_count: 1, view_count: 80, reach_count: 50, save_count: 1, share_count: 1, ...x })
const post = (slug: string, cibles: unknown[], f = 'cover.png') => ({ body: 'Accroche | du post\nsuite', media_urls: [`https://x/auto/2026-12-10-${slug}/abc/${f}`], social_post_targets: cibles })

describe('mesures pour apprendre', () => {
  it('reconnaît le format et le sujet', () => {
    expect(formatDe([])).toBe('texte')
    expect(formatDe(['https://x/auto/youtube-100-euros/a/video.mp4'])).toBe('guide')
    expect(slugDe(['https://x/auto/youtube-100-euros/a/video.mp4'])).toBe('100-euros')
    expect(slugDe(['https://x/auto/2026-12-10-linge/abc/reel.mp4'])).toBe('linge')
  })
  it('calcule le taux et compte les visites du bon réseau', () => {
    const [l] = lignes([post('linge', [cible('instagram')])], [{ utm_source: 'instagram', utm_campaign: 'linge' }, { utm_source: 'facebook', utm_campaign: 'linge' }], maintenant)
    expect(l).toMatchObject({ vus: 50, reactions: 5, taux: 10, visites: 1, age: 13 })
  })
  it('ne prend pas un chiffre absent pour zéro, ni un post programmé pour publié', () => {
    const l = lignes([post('a', [cible('facebook', { view_count: null, reach_count: null }), cible('youtube', { published_at: '2026-12-30T17:00:00Z' })])], [], maintenant)
    expect(l).toHaveLength(1)
    expect(l[0]).toMatchObject({ vus: null, taux: null })
  })
  it('écrit un fichier lisible, sans casser le tableau', () => {
    const md = mesures({ posts: [post('linge', [cible('instagram')])], visites: [{ utm_source: 'instagram', utm_medium: 'prive', utm_campaign: 'mp-photo' }], epingles: [{ slug: 'b', vues: 2, enregistrements: 0, clics: 0, cree_le: null }], maintenant })
    expect(md).toContain('| linge | 50 |')
    expect(md).toContain('Accroche / du post')
    expect(md).toContain('instagram · messages privés : 1')
  })
  it('lit les mesures de Meta et l’adresse des statistiques LinkedIn', () => {
    expect(insightValues({ data: [{ name: 'reach', values: [{ value: 12 }] }, { name: 'views', total_value: { value: 20 } }, { name: 'x' }] })).toEqual({ reach: 12, views: 20 })
    expect(shareStatsPath('urn:li:ugcPost:1', '9')).toContain('ugcPosts=List(urn%3Ali%3AugcPost%3A1)')
    expect(shareStatsPath('urn:li:share:1', '9')).toContain('&shares=List(')
  })
})
