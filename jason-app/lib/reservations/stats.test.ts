import { describe, it, expect } from 'vitest'
import { nowStats, periodStats, trackOf } from './stats'

const r = (a: string, d: string, montant: number | null = null) => ({ date_arrivee: a, date_depart: d, montant })

describe('periodStats', () => {
  it('le prix moyen ignore les montants inconnus', () => {
    expect(periodStats([r('2026-12-01', '2026-12-05', 400), r('2026-12-10', '2026-12-20')]))
      .toEqual({ total: 2, nights: 14, revenue: 400, avg: 100, unknown: 1 })
    expect(periodStats([]).avg).toBeNull()
  })
})

describe('nowStats', () => {
  it('sépare arrivées, départs et voyageurs sur place', () => {
    const s = nowStats([r('2026-12-19', '2026-12-23'), r('2026-12-23', '2026-12-27'), r('2026-12-21', '2026-12-26'), r('2026-12-29', '2027-01-02'), r('2026-12-30', '2027-01-02')], '2026-12-23')
    expect(s).toMatchObject({ arrive: 1, part: 1, surPlace: 1, arrivees7: 2 })
    expect(s.next?.date_arrivee).toBe('2026-12-23')
  })
})

describe('trackOf', () => {
  it('place le séjour sur le mois et signale celui qui continue', () => {
    const t = trackOf(r('2026-12-29', '2027-01-03'))
    expect(t.open).toBe(true)
    expect(t.left + t.width).toBeCloseTo(100)
    expect(trackOf(r('2027-02-01', '2027-02-03')).len).toBe(28)
  })
})
