import { describe, it, expect } from 'vitest'
import { threadsMediaParams, toThreadsReply, buildThreadsAuthorizeUrl, THREADS_SCOPES } from './threads'
import { threadsCaption, shortenText, THREADS_MAX } from '../../../scripts/social/spec.mjs'

// 22/12/2026 : Threads reprend les posts Instagram en version courte.
describe('Threads : texte du post', () => {
  const spec = { slug: 'creux-janvier', lien: 'https://guidhote.fr/blog/creux-janvier', hashtags: ['#airbnb'],
    legende: `Janvier arrive. #lcd\n\n${'Premier conseil détaillé. '.repeat(15)}\n\n${'Deuxième conseil. '.repeat(10)}` }

  it('500 caractères au plus, lien suivi cliquable, sans hashtags', () => {
    const t = threadsCaption(spec)
    expect(t.length).toBeLessThanOrEqual(THREADS_MAX)
    expect(t).toContain('utm_source=threads')
    expect(t).not.toMatch(/#\w/)
    expect(t.startsWith('Janvier arrive.')).toBe(true)
  })

  it('coupe par paragraphe, sinon par phrase, sinon au mot', () => {
    expect(shortenText('Un.\n\nDeux deux.\n\nTrois trois trois.', 16)).toBe('Un.\n\nDeux deux.')
    expect(shortenText('Phrase une ici. Phrase deux bien plus longue que la place.', 30)).toBe('Phrase une ici.')
    expect(shortenText('motlong '.repeat(10).trim(), 20)).toMatch(/…$/)
  })
})

describe('Threads : API', () => {
  it('vidéo ou image selon le fichier', () => {
    expect(threadsMediaParams('https://x/reel.mp4')).toEqual({ media_type: 'VIDEO', video_url: 'https://x/reel.mp4' })
    expect(threadsMediaParams('https://x/1.png')).toEqual({ media_type: 'IMAGE', image_url: 'https://x/1.png' })
  })

  it('une réponse au post n’a pas de parent, une réponse à une réponse oui', () => {
    expect(toThreadsReply({ id: 'r1', text: 'Merci', username: 'anna', replied_to: { id: 'post' } }, 'post').parentId).toBeNull()
    expect(toThreadsReply({ id: 'r2', text: 'Oui', replied_to: { id: 'r1' } }, 'post').parentId).toBe('r1')
  })

  it('demande la publication, les réponses et les statistiques', () => {
    const u = new URL(buildThreadsAuthorizeUrl('https://app.guidhote.fr/api/social/callback/threads', 'abc'))
    expect(u.searchParams.get('scope')).toBe(THREADS_SCOPES.join(','))
    expect(u.searchParams.get('state')).toBe('abc')
    expect(THREADS_SCOPES).toContain('threads_content_publish')
  })
})
