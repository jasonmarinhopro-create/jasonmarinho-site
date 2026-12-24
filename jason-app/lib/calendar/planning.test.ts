import { describe, expect, it } from 'vitest'
import { planRow, staysByLogement } from './planning'
import type { Stay } from './stays'

const S = (key: string, start: string, end: string, logement = 'Studio'): Stay => ({
  key, kind: 'sejour', id: key, who: key, logement, start, end, canal: 'direct', montant: null, voyageurId: null, guestMissing: false,
})

describe('planRow', () => {
  it('place du milieu de l’arrivée au milieu du départ', () => {
    const r = planRow([S('a', '2026-12-24', '2026-12-26')], '2026-12-23', 14)
    expect(r.bars[0]).toMatchObject({ x0: 1.5, x1: 3.5, row: 0, openStart: false, openEnd: false })
  })
  it('coupe aux bords et écarte ce qui est dehors', () => {
    const r = planRow([S('a', '2026-12-20', '2026-12-24'), S('b', '2026-12-28', '2027-01-20'), S('c', '2026-12-01', '2026-12-22'), S('d', '2027-01-10', '2027-01-12')], '2026-12-23', 7)
    expect(r.bars.map(b => [b.stay.key, b.x0, b.x1, b.openStart, b.openEnd])).toEqual([['a', 0, 1.5, true, false], ['b', 5.5, 7, false, true]])
  })
  it('un départ et une arrivée le même jour restent sur la même ligne', () => {
    const r = planRow([S('b', '2026-12-26', '2026-12-29'), S('a', '2026-12-23', '2026-12-26')], '2026-12-23', 14)
    expect(r).toMatchObject({ rows: 1, conflit: false })
  })
  it('signale deux séjours en même temps', () => {
    const r = planRow([S('a', '2026-12-23', '2026-12-26'), S('b', '2026-12-25', '2026-12-29')], '2026-12-23', 14)
    expect(r).toMatchObject({ rows: 2, conflit: true })
    expect(r.bars[1].row).toBe(1)
  })
  it('ne signale pas un chevauchement hors des jours affichés', () => {
    expect(planRow([S('a', '2027-02-01', '2027-02-05'), S('b', '2027-02-02', '2027-02-06')], '2026-12-23', 14)).toMatchObject({ rows: 1, conflit: false, bars: [] })
  })
})

it('range par logement, casse ignorée', () => {
  const m = staysByLogement([S('a', '2026-12-23', '2026-12-24', 'Studio '), S('b', '2026-12-23', '2026-12-24', 'studio'), S('c', '2026-12-23', '2026-12-24', '')])
  expect(m.get('studio')).toHaveLength(2)
  expect(m.get('')).toHaveLength(1)
})
