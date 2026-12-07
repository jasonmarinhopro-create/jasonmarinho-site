import { describe, it, expect, vi } from 'vitest'
vi.mock('server-only', () => ({}))
vi.mock('@/lib/supabase/service', () => ({ getServiceClient: () => ({}) }))
import { relancesEnPause } from './reglages'

describe('pause des relances', () => {
  const now = new Date('2026-12-07T09:07:00Z')
  it('aucune pause sans réglage', () => expect(relancesEnPause(null, now)).toBe(false))
  it('en pause avant la date', () => expect(relancesEnPause('2026-12-08T08:00:00Z', now)).toBe(true))
  it('reprend après la date', () => expect(relancesEnPause('2026-12-07T08:00:00Z', now)).toBe(false))
  it('valeur illisible : pas de pause', () => expect(relancesEnPause('demain', now)).toBe(false))
})
