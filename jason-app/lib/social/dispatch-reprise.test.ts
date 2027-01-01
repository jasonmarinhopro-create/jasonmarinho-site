// Rejoue la publication du 01/01/2027 avec une base et un Instagram factices :
// le refus « Fatal », la reprise, puis la story, sans jamais de doublon.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

type Ligne = Record<string, unknown>
const tables: Record<string, Ligne[]> = {}
function requete(table: string) {
  let maj: Ligne | null = null
  const filtres: Array<(l: Ligne) => boolean> = []
  const fin = () => { const l = (tables[table] ?? []).filter(x => filtres.every(f => f(x))); if (maj) l.forEach(x => Object.assign(x, maj)); return l.map(x => ({ ...x })) }
  const q = {
    select: () => q,
    update: (v: Ligne) => { maj = v; return q },
    eq: (k: string, v: unknown) => { filtres.push(l => l[k] === v); return q },
    maybeSingle: async () => ({ data: fin()[0] ?? null }),
    then: (ok: (r: { data: Ligne[]; error: null }) => unknown) => Promise.resolve({ data: fin(), error: null }).then(ok),
  }
  return q
}
vi.mock('@/lib/supabase/service', () => ({ getServiceClient: () => ({ from: requete }) }))
vi.mock('@/lib/security/crypto', () => ({ decryptToken: () => 'jeton', encryptToken: (x: string) => x }))
vi.mock('@/lib/logger', () => ({ logger: () => ({ error: () => {}, warn: () => {}, info: () => {} }) }))

import { dispatchPost } from './dispatch'

// Instagram factice
let n = 0
let conteneurs: Record<string, { etat: string; legende?: string; story: boolean }> = {}
let feed: Array<{ id: string; caption?: string; timestamp: string }> = []
let stories: string[] = []
/** Réponse du prochain media_publish : refus net, ou refus alors que le média est parti. */
let pannes: Array<'refus' | 'parti' | 'acces'> = []
const rep = (ok: boolean, body: unknown) => ({ ok, status: ok ? 200 : 400, json: async () => body }) as Response
const faux = async (url: string, init?: RequestInit) => {
  const u = new URL(url); const chemin = u.pathname.replace(/^\/v[\d.]+\//, ''); const p = new URLSearchParams(String(init?.body ?? ''))
  if (chemin === 'ig/media' && init?.method === 'POST') { const id = `c${++n}`; conteneurs[id] = { etat: 'FINISHED', legende: p.get('caption') ?? undefined, story: p.get('media_type') === 'STORIES' }; return rep(true, { id }) }
  if (chemin === 'ig/media') return rep(true, { data: feed })
  if (chemin === 'ig/media_publish') {
    const c = conteneurs[p.get('creation_id')!]
    const panne = pannes.shift()
    if (panne === 'refus') return rep(false, { error: { message: 'Fatal', code: -1 } })
    if (panne === 'acces') return rep(false, { error: { message: 'Error validating access token', code: 190 } })
    if (c.etat === 'PUBLISHED') throw new Error('conteneur publié deux fois')
    c.etat = 'PUBLISHED'
    const id = `m${++n}`
    if (c.story) stories.push(id); else feed.push({ id, caption: c.legende, timestamp: new Date().toISOString() })
    return panne === 'parti' ? rep(false, { error: { message: 'Fatal' } }) : rep(true, { id })
  }
  return conteneurs[chemin] ? rep(true, { status_code: conteneurs[chemin].etat }) : rep(false, { error: { message: 'inconnu' } })
}
const cible = (p: string) => tables.social_post_targets.find(t => t.platform === p)!
const passage = async (minutes: number, opts?: { manuel: boolean }) => { vi.setSystemTime(new Date(Date.parse('2027-01-01T17:00:00Z') + minutes * 60_000)); await dispatchPost('p', opts) }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.stubGlobal('fetch', faux)
  n = 0; conteneurs = {}; feed = []; stories = []; pannes = []
  tables.social_posts = [{ id: 'p', status: 'scheduled', body: 'Dégâts', media_urls: ['https://x/1.jpg'], scheduled_at: '2027-01-01T17:00:00Z', created_at: '2026-12-31T10:40:00Z' }]
  tables.social_accounts = [{ id: 'a', platform: 'instagram', status: 'active', external_account_id: 'ig', access_token: 'x' }]
  tables.social_post_targets = [
    { id: '1', post_id: 'p', platform: 'instagram', status: 'pending', options: null, error: null, pending_media_id: null, external_post_id: null },
    { id: '2', post_id: 'p', platform: 'instagram_story', status: 'pending', media_override: ['https://x/a.png', 'https://x/b.png'], options: null, error: null, pending_media_id: null, external_post_id: null },
  ]
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('publication Instagram refusée', () => {
  it('« Fatal » puis accepté : post et story en ligne, une seule fois', async () => {
    pannes = ['refus']
    await passage(0)
    expect([cible('instagram').status, cible('instagram_story').status, tables.social_posts[0].status]).toEqual(['pending', 'pending', 'scheduled'])
    await passage(1) // trop tôt
    expect(feed).toHaveLength(0)
    await passage(5)
    await passage(10)
    expect([feed.length, stories.length, tables.social_posts[0].status]).toEqual([1, 2, 'done'])
    expect(cible('instagram_story').external_post_id).toBe(stories.join(','))
  })
  it('refus alors que le post est parti : compté en ligne, identifiant retrouvé', async () => {
    pannes = ['parti']
    await passage(0)
    expect([feed.length, cible('instagram').status, cible('instagram').external_post_id]).toEqual([1, 'published', feed[0].id])
  })
  it('story coupée entre deux écrans : reprend au bon écran', async () => {
    await passage(0)
    pannes = ['parti', 'refus']
    await passage(5)
    expect([stories.length, cible('instagram_story').status]).toEqual([1, 'pending'])
    await passage(10)
    expect([feed.length, stories.length, tables.social_posts[0].status]).toEqual([1, 2, 'done'])
  })
  it('accès expiré : échec tout de suite, story retenue, rien ne repart seul, puis Réessayer', async () => {
    pannes = ['acces']
    await passage(0)
    await passage(5)
    await passage(10)
    expect([feed.length, cible('instagram').status, cible('instagram_story').status, tables.social_posts[0].status]).toEqual([0, 'failed', 'failed', 'failed'])
    await passage(300, { manuel: true })
    await passage(305)
    expect([feed.length, stories.length, tables.social_posts[0].status]).toEqual([1, 2, 'done'])
  })
  it('panne qui dure : 4 essais, puis échec visible', async () => {
    pannes = Array(9).fill('refus')
    for (const m of [0, 5, 10, 15, 20, 30, 60, 65, 70, 200]) await passage(m)
    expect([9 - pannes.length, cible('instagram').status, cible('instagram_story').status]).toEqual([4, 'failed', 'failed'])
  })
})
