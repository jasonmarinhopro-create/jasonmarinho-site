import { describe, it, expect } from 'vitest'
import { socialHealth, parseReport, mondayOf } from './hub'

const now = new Date('2026-12-22T10:00:00Z')
const acc = (platform: string, exp: string | null = null) => ({ platform, status: 'active', display_name: null, token_expires_at: exp })
const soon = { id: 'p', status: 'scheduled', scheduled_at: '2026-12-22T17:00:00Z', platforms: ['facebook'], targets: [] }
// Calendrier du lundi 21 et du mardi 22 respecté
const passe = (id: string, scheduled_at: string, ...platforms: string[]) => ({ id, status: 'done', scheduled_at, platforms, targets: [] })
const calendrier = [passe('a', '2026-12-21T17:00:00Z', 'facebook'), passe('b', '2026-12-22T07:30:00Z', 'threads'), passe('c', '2026-12-22T08:00:00Z', 'linkedin'), passe('d', '2026-12-22T11:00:00Z', 'instagram_story')]

describe('état de la page Réseaux sociaux', () => {
  it('tout fonctionne', () => {
    const h = socialHealth([soon, ...calendrier], [acc('facebook')], ['facebook'], now)
    expect(h.ok).toBe(true)
    expect(h.scheduled).toBe(1)
    expect(h.until).toBe('2026-12-22T17:00:00Z')
  })
  it('signale un échec récent, un accès qui expire et un réseau absent', () => {
    const failed = { id: 'f', status: 'partial', scheduled_at: '2026-12-21T17:00:00Z', platforms: ['instagram'], targets: [{ platform: 'instagram', status: 'failed' }] }
    const h = socialHealth([soon, failed, ...calendrier], [acc('linkedin', '2026-12-27T00:00:00Z')], ['linkedin', 'threads'], now)
    expect(h.ok).toBe(false)
    expect(h.issues.map(i => i.text)).toEqual([
      '1 publication en échec sur Instagram ces 3 derniers jours',
      'L’accès LinkedIn expire dans 4 jours : reconnecte le compte',
      'Threads n’est pas connecté',
    ])
  })
  it('rien de programmé : chaque créneau manqué est nommé', () => {
    expect(socialHealth([soon], [], [], now).issues.map(i => i.text)).toContain('Il manque la story prévue mardi 22 à 12 h')
  })
  it('alerte du 02/01/2027 : l’échec reste rouge, le calendrier respecté ne dit rien', () => {
    const nuit = new Date('2027-01-01T23:20:00Z')
    const posts = [
      passe('t', '2027-01-01T07:30:00Z', 'threads'),
      { id: 'x', status: 'partial', scheduled_at: '2027-01-01T17:00:00Z', platforms: ['facebook', 'instagram'], targets: [{ platform: 'instagram', status: 'published' }, { platform: 'instagram_story', status: 'failed' }] },
      { id: 'y', status: 'scheduled', scheduled_at: '2027-01-04T07:30:00Z', platforms: ['threads'], targets: [] },
    ]
    expect(socialHealth(posts, [], [], nuit).issues).toEqual([{ level: 'error', text: '1 publication en échec sur les stories Instagram ces 3 derniers jours' }])
    posts[1].targets[1].status = 'published'
    expect(socialHealth(posts, [], [], nuit).ok).toBe(true)
  })
  it('un envoi refusé qui va être retenté se voit, en orange', () => {
    const p = { id: 'r', status: 'scheduled', scheduled_at: '2026-12-22T09:55:00Z', platforms: ['instagram'], targets: [{ platform: 'instagram', status: 'pending', error: 'Fatal' }] }
    expect(socialHealth([soon, p, ...calendrier], [], [], now).issues).toEqual([{ level: 'warn', text: 'Envoi refusé sur Instagram : nouvel essai automatique en cours' }])
  })
})

describe('rapport du dimanche', () => {
  const md = '# Rapport\n\n## 4. Décisions pour la semaine qui vient\n\n1. Mercredi : le post pros,\n   avec la fiche gratuite.\n2. Accroches plus courtes.\n\n## 5. Ce dont j’ai besoin de Jason\n\nRien cette semaine.\n'
  it('lit les décisions (sur plusieurs lignes) et ignore « Rien »', () => {
    expect(parseReport(md)).toEqual({ decisions: ['Mercredi : le post pros, avec la fiche gratuite.', 'Accroches plus courtes.'], besoins: [] })
  })
})

it('lundi de la semaine', () => {
  expect(mondayOf(new Date(2026, 11, 27, 15)).getDate()).toBe(21)
})

import { planPins } from './hub'
it('épingles : calendrier puis la suite projetée sur les jours ouvrés', () => {
  const ordre = [{ slug: 'a', accroche: 'A', sous: '' }, { slug: 'b', accroche: 'B', sous: '' }, { slug: 'c', accroche: 'C', sous: '' }, { slug: 'x', accroche: 'X', sous: '' }]
  const p = planPins({ a: '2026-12-24' }, ordre, { x: 'saison passée' }, '2026-12-24')
  expect(p.map(x => [x.slug, x.day, !!x.projected])).toEqual([['a', '2026-12-24', false], ['b', '2026-12-25', true], ['c', '2026-12-28', true]])
  expect(planPins({}, ordre, {}, '2026-12-26')[0].day).toBe('2026-12-28')
})
