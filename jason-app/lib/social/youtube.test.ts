import { describe, it, expect } from 'vitest'
import { youtubeMeta, buildYouTubeAuthorizeUrl, YOUTUBE_SCOPES } from './youtube'

// 22/12/2026 : les Reels partent aussi en Shorts sur la chaîne YouTube.
describe('YouTube', () => {
  it('titre de 100 caractères au plus, avec #Shorts, sans < ni >', () => {
    const m = youtubeMeta('Ta vanne d’arrêt, <tu sais> où elle est ? '.repeat(4) + '\n\nLe détail.')
    expect(m.title.length).toBeLessThanOrEqual(100)
    expect(m.title).toMatch(/#Shorts$/)
    expect(m.title).not.toMatch(/[<>]/)
    expect(m.description).toContain('Le détail.')
  })
  it('accès hors ligne demandé (jeton de renouvellement)', () => {
    const u = new URL(buildYouTubeAuthorizeUrl('https://app.guidhote.fr/api/social/callback/youtube', 's'))
    expect(u.searchParams.get('access_type')).toBe('offline')
    expect(u.searchParams.get('scope')).toBe(YOUTUBE_SCOPES.join(' '))
  })
})
