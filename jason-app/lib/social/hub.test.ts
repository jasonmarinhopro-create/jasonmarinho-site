import { describe, it, expect } from 'vitest'
import { socialHealth, parseReport, mondayOf } from './hub'

const now = new Date('2026-12-22T10:00:00Z')
const acc = (platform: string, exp: string | null = null) => ({ platform, status: 'active', display_name: null, token_expires_at: exp })
const soon = { id: 'p', status: 'scheduled', scheduled_at: '2026-12-22T17:00:00Z', platforms: ['facebook'], targets: [] }

describe('état de la page Réseaux sociaux', () => {
  it('tout fonctionne', () => {
    const h = socialHealth([soon], [acc('facebook')], ['facebook'], now)
    expect(h.ok).toBe(true)
    expect(h.scheduled).toBe(1)
    expect(h.until).toBe('2026-12-22T17:00:00Z')
  })
  it('signale un échec récent, un accès qui expire et un réseau absent', () => {
    const failed = { id: 'f', status: 'partial', scheduled_at: '2026-12-21T17:00:00Z', platforms: ['instagram'], targets: [{ platform: 'instagram', status: 'failed' }] }
    const h = socialHealth([soon, failed], [acc('linkedin', '2026-12-27T00:00:00Z')], ['linkedin', 'threads'], now)
    expect(h.ok).toBe(false)
    expect(h.issues.map(i => i.text)).toEqual([
      '1 publication en échec sur Instagram ces 3 derniers jours',
      'L’accès LinkedIn expire dans 4 jours : reconnecte le compte',
      'Threads n’est pas connecté',
    ])
  })
  it('rien de programmé pour bientôt', () => {
    expect(socialHealth([], [], [], now).issues[0].text).toBe('Rien de programmé pour les 2 prochains jours')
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
