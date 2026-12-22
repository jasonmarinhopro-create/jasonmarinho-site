import { describe, it, expect } from 'vitest'
import { freshAcquisition, shouldReplaceAcquisition } from './rules'

const now = new Date('2026-12-22T12:00:00Z')
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString()

describe('provenance gardée 30 jours', () => {
  it('oublie une provenance de plus de 30 jours ou sans date', () => {
    expect(freshAcquisition({ ref: 'www.google.com', at: daysAgo(10) }, now)).not.toBeNull()
    expect(freshAcquisition({ ref: 'www.google.com', at: daysAgo(31) }, now)).toBeNull()
    expect(freshAcquisition({ ref: 'www.google.com' }, now)).toBeNull()
  })

  it('garde la première origine connue quand la personne revient sans origine', () => {
    const google = { ref: 'www.google.com', landing: '/', at: daysAgo(2) }
    expect(shouldReplaceAcquisition(google, { landing: '/auth/register' }, now)).toBe(false)
    expect(shouldReplaceAcquisition(google, { ref: 'chatgpt.com', landing: '/' }, now)).toBe(false)
  })

  it('une origine connue remplace une arrivée sans origine, un lien suivi remplace le reste', () => {
    const direct = { landing: '/', at: daysAgo(1) }
    expect(shouldReplaceAcquisition(direct, { source: 'instagram', landing: '/x' }, now)).toBe(true)
    expect(shouldReplaceAcquisition({ ref: 'www.google.com', at: daysAgo(1) }, { source: 'facebook', campaign: 'fb-groupe-1' }, now)).toBe(true)
    expect(shouldReplaceAcquisition(null, { landing: '/' }, now)).toBe(true)
    expect(shouldReplaceAcquisition({ ref: 'www.google.com', at: daysAgo(40) }, { landing: '/' }, now)).toBe(true)
    expect(shouldReplaceAcquisition(direct, null, now)).toBe(false)
  })
})
