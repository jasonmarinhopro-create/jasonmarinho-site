import { describe, it, expect } from 'vitest'
import { trendText, initials, lastSevenDays, socialWeek, excerpt, affiliateEarnings, unknownOrigin, topPartners, healthTiles, pendingItems, pct } from './overview-hub'
import type { HealthCheck } from './health'

describe('Vue d’ensemble (cartes)', () => {
  it('évolution en mots', () => {
    expect(trendText(379, 386)).toBe('stable')
    expect(trendText(500, 400)).toBe('+25 % vs 7 jours d\'avant')
    expect(trendText(300, 400)).toBe('−25 % vs 7 jours d\'avant')
    expect(trendText(0, 0)).toBe('aucune visite')
  })
  it('initiales seulement', () => {
    expect(initials(['claire dupont', ' Émile', '', '42 rue'])).toEqual(['C', 'É', '?', '4'])
    expect(initials(['a', 'b', 'c', 'd', 'e'])).toHaveLength(4)
  })
  it('7 jours de Paris, aujourd’hui en dernier', () => {
    const d = lastSevenDays(new Date('2026-12-22T23:30:00Z')) // 00:30 le 23 à Paris
    expect(d).toHaveLength(7)
    expect(d[6]).toEqual({ day: '2026-12-23', short: 'mer', num: 23 })
    expect(d[0].day).toBe('2026-12-17')
    const ete = lastSevenDays(new Date('2026-03-31T10:00:00Z')) // passage à l'heure d'été le 29/03
    expect(ete.map(x => x.num)).toEqual([25, 26, 27, 28, 29, 30, 31])
  })
  it('publications par jour', () => {
    const w = socialWeek([
      { scheduled_at: '2026-12-22T08:00:00Z', status: 'done' },
      { scheduled_at: '2026-12-21T17:00:00Z', status: 'failed' },
      { scheduled_at: '2026-12-21T09:00:00Z', status: 'partial' },
      { scheduled_at: null, status: 'draft' },
      { scheduled_at: '2026-12-01T08:00:00Z', status: 'done' },
    ], new Date('2026-12-22T12:00:00Z'))
    expect(w[6]).toMatchObject({ day: '2026-12-22', done: 1, failed: 0, today: true })
    expect(w[5]).toMatchObject({ done: 1, failed: 2, today: false })
    expect(w[5].posts.map(p => [p.time, p.status])).toEqual([['10:00', 'partiel'], ['18:00', 'ko']])
  })
  it('détail d’une publication : réseaux et début du texte', () => {
    const w = socialWeek([{ scheduled_at: '2026-12-22T08:30:00Z', status: 'done', platforms: ['facebook', 'linkedin'], body: 'Bonjour\n\nles hôtes' }], new Date('2026-12-22T12:00:00Z'))
    expect(w[6].posts[0]).toEqual({ time: '09:30', platforms: 'Facebook, LinkedIn', excerpt: 'Bonjour les hôtes', status: 'ok' })
    expect(excerpt('un deux trois quatre cinq six', 15)).toBe('un deux trois…')
  })
  it('gains de l’affiliation : validé ou payé, en attente à part, refusé exclu', () => {
    const st = (en_attente: number, validee: number, refusee: number, payee: number) => ({ byStatus: { en_attente, validee, refusee, payee } })
    expect(affiliateEarnings(st(500, 3000, 900, 10000), null, st(0, 0, 0, 500))).toEqual({ earnedCents: 13500, pendingCents: 500 })
    expect(affiliateEarnings(null, null)).toBeNull()
  })
  it('origine inconnue', () => {
    expect(unknownOrigin([{ key: 'direct', count: 6 }, { key: 'sans', count: 1 }, { key: 'instagram', count: 2 }, { key: 'ia', count: 1 }]))
      .toEqual({ unknown: 7, total: 10, known: [{ key: 'instagram', count: 2 }, { key: 'ia', count: 1 }] })
  })
  it('partenaires les plus cliqués, noms lisibles', () => {
    expect(topPartners([{ partner: 'indy', count: 4 }, { partner: 'driing', count: 8 }, { partner: 'lodgify', count: 3 }, { partner: 'jd2m', count: 2 }, { partner: '', count: 9 }]))
      .toEqual([{ name: 'Driing', count: 8 }, { name: 'Indy', count: 4 }, { name: 'Lodgify', count: 3 }])
  })
  it('cases de santé', () => {
    const c = (level: HealthCheck['level']): HealthCheck => ({ key: level, title: level, level, summary: '', items: [] })
    expect(healthTiles([c('ok'), c('ok')])).toMatchObject({ ok: 2, total: 2, label: 'Tout fonctionne' })
    expect(healthTiles([c('ok'), c('warn')]).label).toBe('1 à surveiller')
    expect(healthTiles([c('alert'), c('warn')]).label).toBe('1 à régler')
  })
  it('ce qui attend, sans les zéros', () => {
    expect(pendingItems({ driing: 0, reports: 0, suggestions: 0, demandes: 0 })).toEqual([])
    expect(pendingItems({ driing: 2, reports: 1, suggestions: 0, demandes: 0 }).map(i => i.text))
      .toEqual(['2 demandes Driing à valider', '1 signalement à valider'])
  })
  it('part bornée', () => {
    expect(pct(7, 10)).toBe(70)
    expect(pct(3, 0)).toBe(0)
    expect(pct(12, 10)).toBe(100)
  })
})
