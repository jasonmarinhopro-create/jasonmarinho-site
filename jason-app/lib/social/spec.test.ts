import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { MUSIQUES, checkSpec, checkStories, captions, nextSlot, storySlot } from '../../../scripts/social/spec.mjs'

const ok = {
  slug: 'taxe-de-sejour-3-erreurs',
  format: 'carrousel',
  slides: [
    { type: 'couverture', titre: 'Taxe de séjour : *3 erreurs*' },
    { type: 'point', titre: 'Oublier le registre', texte: 'Texte.' },
    { type: 'liste', titre: 'À faire', items: ['Un', 'Deux'] },
  ],
  legende: 'Trois erreurs que je vois souvent chez les hôtes qui débutent. Laquelle tu as déjà faite ?',
  hashtags: ['#airbnb', '#locationcourteduree'],
  lien: 'https://guidhote.fr/blog/taxe-de-sejour',
}

describe('fichier de publication des réseaux', () => {
  it('accepte un fichier correct', () => {
    expect(checkSpec(ok)).toEqual([])
  })
  it('refuse les écarts à la charte', () => {
    expect(checkSpec({ ...ok, legende: ok.legende + ' — fin' })).toContain('tiret cadratin interdit')
    expect(checkSpec({ ...ok, legende: ok.legende + ' 🔥' })).toContain('emoji interdit')
    expect(checkSpec({ ...ok, lien: 'https://exemple.com' })).toContain('le lien doit pointer vers guidhote.fr')
    expect(checkSpec({ ...ok, maintenant: true })).toEqual([])
    expect(checkSpec({ ...ok, maintenant: 'oui' })).toContain('maintenant : true ou absent')
    expect(checkSpec({ ...ok, format: 'story' }).length).toBeGreaterThan(0)
    expect(checkSpec({ ...ok, slides: ok.slides.slice(1) })).toContain('la première diapositive doit être une couverture')
    expect(checkSpec({ ...ok, photo: 'img/absente.jpg' }, { exists: () => false })).toContain('photo introuvable (img/… ou pexels:…)')
  })
  it('photos Pexels, photo par diapositive et couverture jaune (19/11/2026)', () => {
    expect(checkSpec({ ...ok, photo: 'pexels:annecy lac hiver' })).toEqual([])
    expect(checkSpec({ ...ok, photo: 'pexels:' })).toContain('photo introuvable (img/… ou pexels:…)')
    expect(checkSpec({ ...ok, photo: 'https://exemple.fr/a.jpg' })).toContain('photo introuvable (img/… ou pexels:…)')
    const slides = [{ ...ok.slides[0], style: 'jaune' }, { ...ok.slides[1], photo: 'pexels:clés porte' }, ok.slides[2]]
    expect(checkSpec({ ...ok, slides })).toEqual([])
    expect(checkSpec({ ...ok, slides: [ok.slides[0], { ...ok.slides[1], style: 'jaune' }] }).length).toBeGreaterThan(0)
    expect(checkStories({ format: 'stories', slug: 'demande-a1b2c3d4', maintenant: true, frames: [{ type: 'couverture', titre: 'A', photo: 'pexels:123' }, { type: 'astuce', texte: 'B' }] })).toEqual([])
  })
  it('story : accroche courte, ou désactivée', () => {
    expect(checkSpec({ ...ok, story: { texte: 'La 3e, *presque tout le monde* la fait' } })).toEqual([])
    expect(checkSpec({ ...ok, story: false })).toEqual([])
    expect(checkSpec({ ...ok, story: { texte: 'x'.repeat(91) } }).some(e => e.startsWith('story'))).toBe(true)
    expect(checkSpec({ ...ok, story: 'oui' }).some(e => e.startsWith('story'))).toBe(true)
  })
  it('légendes : lien Facebook en premier commentaire, lien en bio sur Instagram', () => {
    const c = captions(ok)
    expect(c.facebook).not.toContain('https://')
    expect(c.fbComment).toContain('utm_source=facebook')
    expect(c.fbComment).toContain('utm_campaign=taxe-de-sejour-3-erreurs')
    expect(c.instagram).not.toContain('https://')
    expect(c.instagram).toContain('lien est dans la bio')
    expect(c.instagram.endsWith('#airbnb #locationcourteduree')).toBe(true)
  })
  it('créneau : 17 h UTC, au moins 2 h d’avance, un post par jour', () => {
    // 4 posts par semaine : lundi, mercredi, vendredi, dimanche (24/10/2026 = samedi)
    expect(nextSlot(new Date('2026-10-26T08:00:00Z')).toISOString()).toBe('2026-10-26T17:00:00.000Z')
    expect(nextSlot(new Date('2026-10-24T08:00:00Z')).toISOString()).toBe('2026-10-25T17:00:00.000Z')
    expect(nextSlot(new Date('2026-10-26T15:30:00Z')).toISOString()).toBe('2026-10-28T17:00:00.000Z')
    expect(nextSlot(new Date('2026-10-26T08:00:00Z'), ['2026-10-26', '2026-10-28']).toISOString()).toBe('2026-10-30T17:00:00.000Z')
  })
  it('stories : 11 h UTC, le jour demandé, une série par jour', () => {
    expect(storySlot(new Date('2026-10-27T07:40:00Z')).toISOString()).toBe('2026-10-27T11:00:00.000Z')
    expect(storySlot(new Date('2026-10-27T10:45:00Z')).toISOString()).toBe('2026-10-28T11:00:00.000Z')
    expect(storySlot(new Date('2026-10-27T07:40:00Z'), ['2026-10-27']).toISOString()).toBe('2026-10-28T11:00:00.000Z')
    expect(storySlot(new Date('2026-10-27T07:40:00Z'), [], '2026-10-29').toISOString()).toBe('2026-10-29T11:00:00.000Z')
  })
  it('stories : écrans vérifiés', () => {
    const st = { format: 'stories', slug: 'chiffre-du-jour', frames: [{ type: 'chiffre', valeur: '37 %', label: 'des voyageurs…' }, { type: 'question', titre: 'Et toi ?' }] }
    expect(checkStories(st)).toEqual([])
    expect(checkStories({ ...st, frames: [] }).length).toBeGreaterThan(0)
    expect(checkStories({ ...st, frames: [{ type: 'reel', titre: 'x' }] }).length).toBeGreaterThan(0)
    expect(checkStories({ ...st, jour: '27/10' })).toContain('jour : AAAA-MM-JJ')
    expect(checkSpec({ ...ok, story: { texte: 'Accroche', frames: [{ type: 'astuce', texte: 'Une astuce' }] } })).toEqual([])
    expect(checkSpec({ ...ok, story: { frames: [1, 2, 3, 4].map(() => ({ type: 'astuce', texte: 'x' })) } }).some(e => e.startsWith('story'))).toBe(true)
  })
})

describe('musique des Reels (19/11/2026)', () => {
  it('une piste connue, false, ou rien', () => {
    expect(checkSpec({ ...ok, format: 'reel', musique: 'elan' })).toEqual([])
    expect(checkSpec({ ...ok, format: 'reel', musique: false })).toEqual([])
    expect(checkSpec({ ...ok, format: 'reel', musique: 'rock' }).some(e => e.startsWith('musique'))).toBe(true)
  })
  it('chacune son tour, nom imposé sauf s’il vient de servir', async () => {
    const { musiqueDuReel } = await import('../../../scripts/social/render.mjs')
    const pistes = MUSIQUES.map(m => `${m}.m4a`), util: Record<string, string> = {}, ordre: string[] = []
    for (let i = 0; i < 16; i++) {
      const n = /([a-z]+)\.m4a$/.exec(musiqueDuReel({ slug: `reel-${i}` }, pistes, util)!)![1]
      util[n] = new Date(Date.UTC(2027, 0, i + 1)).toISOString(); ordre.push(n)
    }
    expect(new Set(ordre.slice(0, 8)).size).toBe(8)
    expect(new Set(ordre.slice(8)).size).toBe(8)
    expect(musiqueDuReel({ slug: 'a', musique: 'groove' }, pistes)).toMatch(/groove\.m4a$/)
    expect(musiqueDuReel({ slug: 'a', musique: 'elan' }, pistes)).toMatch(/soleil\.m4a$/)
    expect(musiqueDuReel({ slug: 'a', musique: 'groove' }, pistes, { groove: '2027-01-02', soleil: '2027-01-01' })).not.toMatch(/groove/)
    expect(musiqueDuReel({ slug: 'a', musique: false }, pistes)).toBeNull()
    expect(musiqueDuReel({ slug: 'a' }, [])).toBeNull()
  })
  it('chaque morceau annoncé existe', () => { for (const m of MUSIQUES) expect(existsSync(`../data/social/musique/${m}.m4a`), m).toBe(true) })
})
