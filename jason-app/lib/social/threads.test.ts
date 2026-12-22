import { describe, it, expect } from 'vitest'
import { threadsMediaParams, toThreadsReply, buildThreadsAuthorizeUrl, THREADS_SCOPES, threadsExtras } from './threads'
import { checkThreads, threadsText, threadsSlot, threadsOptions, THREADS_MAX } from '../../../scripts/social/spec.mjs'

// 22/12/2026 : posts écrits pour Threads (pas une copie d'Instagram), un par jour ouvré.
describe('Threads : posts de la routine', () => {
  const ok = { reseau: 'threads', slug: 'menage-veille-noel', texte: 'Question aux hôtes : vous faites le ménage vous-même la veille de Noël, ou vous laissez faire votre équipe ? Moi je bloque la nuit du 24.', lien: 'https://guidhote.fr/blog/x' }

  it('texte valide, lien suivi ajouté à la fin', () => {
    expect(checkThreads(ok)).toEqual([])
    expect(threadsText(ok).endsWith('utm_source=threads&utm_medium=social&utm_campaign=menage-veille-noel')).toBe(true)
  })

  it('refuse trop long, emoji, plusieurs sujets, « -nous », champ inconnu', () => {
    expect(checkThreads({ ...ok, texte: 'a '.repeat(THREADS_MAX) }).join()).toMatch(/trop long/)
    expect(checkThreads({ ...ok, texte: ok.texte + ' 🙂' }).join()).toMatch(/emoji/)
    expect(checkThreads({ ...ok, texte: ok.texte + ' #airbnb #lcd' }).join()).toMatch(/un seul sujet/)
    expect(checkThreads({ ...ok, texte: ok.texte + ' Écris-nous.' }).join()).toMatch(/-nous/)
    expect(checkThreads({ ...ok, image: 'x' }).join()).toMatch(/champs inconnus/)
    expect(checkThreads({ ...ok, photo: 'pexels:cle' }).join()).toMatch(/photo seulement avec un visuel/)
    expect(checkThreads({ ...ok, visuel: { titre: 'Un titre *clé*' }, photo: 'pexels:boite a cles' })).toEqual([])
  })

  it('un créneau par jour ouvré à 7 h 30 UTC, jamais le week-end', () => {
    expect(threadsSlot(new Date('2026-12-22T10:00:00Z')).toISOString()).toBe('2026-12-23T07:30:00.000Z')
    expect(threadsSlot(new Date('2026-12-25T10:00:00Z')).toISOString()).toBe('2026-12-28T07:30:00.000Z')
    expect(threadsSlot(new Date('2026-12-22T10:00:00Z'), ['2026-12-23']).toISOString()).toBe('2026-12-24T07:30:00.000Z')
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
  })
})

describe('Threads : sujet et sondage', () => {
  it('validés, convertis en paramètres du conteneur', () => {
    const base = { reseau: 'threads', slug: 'sondage-menage', texte: 'Ménage entre deux séjours : tu le fais toi-même ou tu le confies ? Je veux savoir.' }
    expect(checkThreads({ ...base, sujet: 'Airbnb', sondage: ['Moi-même', 'Une équipe'] })).toEqual([])
    expect(checkThreads({ ...base, sondage: ['Un seul'] }).join()).toMatch(/sondage/)
    expect(checkThreads({ ...base, sujet: '#airbnb' }).join()).toMatch(/sujet/)
    const o = threadsOptions({ ...base, sujet: 'Airbnb', sondage: ['Moi-même', 'Une équipe'] })
    expect(threadsExtras(o)).toEqual({ topic_tag: 'Airbnb', poll_attachment: '{"option_a":"Moi-même","option_b":"Une équipe"}' })
    expect(threadsExtras(null)).toEqual({})
  })
})
