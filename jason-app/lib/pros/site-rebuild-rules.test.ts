import { describe, it, expect } from 'vitest'
import { rebuildDecision } from './site-rebuild-rules'

const now = Date.parse('2026-11-04T12:00:00Z')
describe('regroupement des reconstructions', () => {
  it('reconstruit tout de suite si rien n’est parti depuis une heure', () => {
    expect(rebuildDecision({ requested_at: null, triggered_at: null }, now, 'request')).toBe('now')
    expect(rebuildDecision({ requested_at: null, triggered_at: '2026-11-04T10:59:00Z' }, now, 'request')).toBe('now')
  })
  it('met en attente si une reconstruction vient de partir', () => {
    expect(rebuildDecision({ requested_at: null, triggered_at: '2026-11-04T11:10:00Z' }, now, 'request')).toBe('queue')
  })
  it('le passage suivant envoie l’attente, seulement une fois le délai passé', () => {
    expect(rebuildDecision({ requested_at: '2026-11-04T11:58:40Z', triggered_at: '2026-11-04T11:58:30Z' }, now, 'flush')).toBe('queue')
    expect(rebuildDecision({ requested_at: '2026-11-04T11:58:40Z', triggered_at: '2026-11-04T10:55:00Z' }, now, 'flush')).toBe('now')
    expect(rebuildDecision({ requested_at: null, triggered_at: '2026-11-04T10:55:00Z' }, now, 'flush')).toBe('none')
  })
  it('une seule reconstruction par heure : 59 minutes après, on attend encore', () => {
    expect(rebuildDecision({ requested_at: '2026-11-04T11:30:00Z', triggered_at: '2026-11-04T11:01:00Z' }, now, 'flush')).toBe('queue')
    expect(rebuildDecision({ requested_at: null, triggered_at: '2026-11-04T11:01:00Z' }, now, 'request')).toBe('queue')
  })
})
