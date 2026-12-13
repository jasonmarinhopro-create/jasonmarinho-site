import { describe, it, expect } from 'vitest'
import { parisDayOf } from './paris-day'

const ref = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })

describe('parisDayOf', () => {
  it('identique à la conversion complète, heures d\'été et d\'hiver', () => {
    for (const iso of ['2026-07-01T21:59:59Z', '2026-07-01T22:00:00Z', '2026-12-31T22:59:59.999Z', '2026-12-31T23:00:00Z', '2026-03-29T00:30:00Z', '2026-03-29T01:30:00Z', '2026-10-25T00:30:00Z', '2026-10-25T01:30:00Z', '2026-12-13T16:40:34.123+00:00']) {
      expect(parisDayOf(iso)).toBe(ref(iso))
      expect(parisDayOf(Date.parse(iso))).toBe(ref(iso))
    }
  })
  it('balayage de 2 ans, toutes les 7 minutes', () => {
    for (let ms = Date.parse('2026-01-01T00:00:00Z'); ms < Date.parse('2028-01-01T00:00:00Z'); ms += 7 * 60_000 * 97) {
      expect(parisDayOf(ms)).toBe(new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }))
    }
  })
  it('rapide', () => {
    const t = performance.now()
    for (let i = 0; i < 200_000; i++) parisDayOf(1_797_000_000_000 + (i % 5000) * 60_000)
    expect(performance.now() - t).toBeLessThan(500)
  })
})
