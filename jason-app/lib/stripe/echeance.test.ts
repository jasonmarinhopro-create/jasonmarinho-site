import { describe, it, expect } from 'vitest'
import { echeanceDe } from './echeance'

const T = Date.parse('2027-10-04T00:00:00Z') / 1000
describe('echeanceDe', () => {
  it('renouvellement, ancienne et nouvelle forme', () => {
    expect(echeanceDe({ items: { data: [{ current_period_end: T }] } })).toEqual({ finLe: null, renouvelleLe: '2027-10-04T00:00:00.000Z' })
    expect(echeanceDe({ current_period_end: T }).renouvelleLe).toBe('2027-10-04T00:00:00.000Z')
  })
  it('résiliation programmée : plus de renouvellement', () => {
    expect(echeanceDe({ cancel_at_period_end: true, current_period_end: T })).toEqual({ finLe: '2027-10-04T00:00:00.000Z', renouvelleLe: null })
    expect(echeanceDe({ cancel_at: T }).finLe).toBe('2027-10-04T00:00:00.000Z')
    expect(echeanceDe({})).toEqual({ finLe: null, renouvelleLe: null })
  })
})
