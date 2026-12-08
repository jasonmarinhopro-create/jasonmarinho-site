import { describe, it, expect } from 'vitest'
import { nightsOf, blockedDays } from './blocked-days'

const ev = (start: string, end: string | null, title = 'Airbnb (Not available)', description: string | null = null, feed_color = '#C8486B') => ({ start_date: start, end_date: end, title, description, feed_color })

describe('blockedDays', () => {
  it('hachure les dates fermées, jour de départ exclu', () => {
    expect([...blockedDays([ev('2026-12-01', '2026-12-04')], '2026-11-29')]).toEqual(['2026-12-01', '2026-12-02', '2026-12-03'])
  })
  it('ignore le blocage automatique d’une nuit sur le jour même', () => {
    expect(blockedDays([ev('2026-11-29', '2026-11-30')], '2026-11-29').size).toBe(0)
  })
  it('ignore les vraies réservations et les sources masquées', () => {
    expect(blockedDays([ev('2026-12-01', '2026-12-03', 'Reserved', 'Reservation URL: x')], '2026-11-29').size).toBe(0)
    expect(blockedDays([ev('2026-12-01', '2026-12-03')], '2026-11-29', new Set(['#C8486B'])).size).toBe(0)
  })
  it('s’arrête à un an', () => {
    expect(blockedDays([ev('2027-11-25', '2028-12-01')], '2026-11-29').size).toBeLessThanOrEqual(6)
  })
  it('ne hachure pas les nuits d’une vraie réservation', () => {
    const covered = nightsOf([{ start: '2026-12-02', end: '2026-12-04' }])
    expect([...covered]).toEqual(['2026-12-02', '2026-12-03'])
    expect([...blockedDays([ev('2026-12-01', '2026-12-06')], '2026-11-29', new Set(), covered)]).toEqual(['2026-12-01', '2026-12-04', '2026-12-05'])
  })
})
