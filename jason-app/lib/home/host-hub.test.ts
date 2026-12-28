import { describe, it, expect } from 'vitest'
import { nuitPrise, weekRows, weekDays, levelFor, barHeights, nextIncome , freeRanges, rangeLabel } from './host-hub'

describe('weekRows', () => {
  const today = '2026-12-22'
  it('place un séjour du milieu de l’arrivée au milieu du départ', () => {
    const { rows } = weekRows([{ id: 'a', logement: 'Studio', arrivee: '2026-12-22', depart: '2026-12-25', label: 'Martin', canal: 'direct' }], ['Studio'], [], today)
    const b = rows[0].bars[0]
    expect(b.left).toBeCloseTo((0.5 / 7) * 100)
    expect(b.width).toBeCloseTo((3 / 7) * 100)
    expect(b.openStart).toBe(false)
  })
  it('coupe un séjour commencé avant et ignore ceux hors semaine', () => {
    const { rows } = weekRows([
      { id: 'a', logement: 'T2', arrivee: '2026-12-19', depart: '2026-12-23', label: 'x', canal: 'booking' },
      { id: 'b', logement: 'T2', arrivee: '2027-01-10', depart: '2027-01-12', label: 'y', canal: 'airbnb' },
      { id: 'c', logement: 'T2', arrivee: '2026-12-10', depart: '2026-12-22', label: 'z', canal: 'airbnb' },
    ], ['T2'], [], today)
    expect(rows[0].bars.map(b => b.id)).toEqual(['a', 'c'])
    expect(rows[0].bars[0].left).toBe(0)
    expect(rows[0].bars[0].openStart).toBe(true)
  })
  it('range les logements inconnus dans leur propre ligne, sans tenir compte de la casse', () => {
    const { rows } = weekRows([
      { id: 'a', logement: 'studio ', arrivee: '2026-12-23', depart: '2026-12-24', label: 'x', canal: 'direct' },
      { id: 'b', logement: null, arrivee: '2026-12-23', depart: null, label: 'y', canal: 'autre' },
    ], ['Studio'], [{ date: '2026-12-24', logement: 'Studio', time: '11:00' }], today)
    expect(rows.map(r => r.logement)).toEqual(['Studio', 'Autre logement'])
    expect(rows[0].menages[0].left).toBeCloseTo((2.5 / 7) * 100)
  })
  it('cache les lignes en trop en gardant les plus occupées', () => {
    const logs = ['A', 'B', 'C']
    const { rows, hidden } = weekRows([{ id: 'x', logement: 'C', arrivee: '2026-12-23', depart: '2026-12-24', label: 'x', canal: 'direct' }], logs, [], today, 7, 2)
    expect(hidden).toBe(1)
    expect(rows[0].logement).toBe('C')
  })
  it('donne les 7 jours', () => {
    expect(weekDays(today)).toEqual(['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28'])
  })
})

describe('levelFor', () => {
  it('suit les seuils de la page Formations', () => {
    expect(levelFor(0)).toEqual({ name: 'Curieux', next: 'Apprenti', remaining: 5 })
    expect(levelFor(7)).toEqual({ name: 'Apprenti', next: 'Confirmé', remaining: 13 })
    expect(levelFor(200)).toEqual({ name: 'Maître hôte', next: null, remaining: 0 })
  })
})

describe('barHeights et nextIncome', () => {
  it('rapporte les colonnes à la plus haute', () => {
    expect(barHeights([0, 50, 100, 1])).toEqual([0, 50, 100, 4])
    expect(barHeights([0, 0])).toEqual([0, 0])
  })
  it('trouve le prochain loyer', () => {
    expect(nextIncome([
      { date: '2026-12-20', brut: 100 }, { date: '2027-01-05', brut: 300 },
      { date: '2026-12-28', brut: 450 }, { date: '2026-12-24', brut: 50, horsRevenus: true },
    ], '2026-12-22')).toEqual({ amount: 450, date: '2026-12-28' })
    expect(nextIncome([], '2026-12-22')).toBeNull()
  })
})

describe('freeRanges', () => {
  const stays = [
    { logement: 'Studio', arrivee: '2026-12-22', depart: '2026-12-25' },
    { logement: 'studio ', arrivee: '2026-12-28', depart: '2027-01-02' },
    { logement: 'Autre', arrivee: '2026-12-25', depart: '2026-12-28' },
  ]
  it('donne les périodes libres du logement demandé', () => {
    expect(freeRanges(stays, 'Studio', '2026-12-22', 14)).toEqual([
      { from: '2026-12-25', to: '2026-12-28' },
      { from: '2027-01-02', to: '2027-01-05' },
    ])
  })
  it('rien de libre : liste vide', () => {
    expect(freeRanges(stays, 'Studio', '2026-12-22', 3)).toEqual([])
  })
  it('écrit la période en français', () => {
    expect(rangeLabel('2026-12-25', '2026-12-28')).toBe('du 25 au 28 décembre')
    expect(rangeLabel('2026-12-28', '2027-01-01')).toBe('du 28 décembre au 1er janvier')
  })
})

describe('nuitPrise', () => {
  it('prise de l’arrivée à la dernière nuit, libre le jour du départ', () => {
    const b = [{ arrivee: '2026-12-31', depart: '2027-01-03' }]
    expect(['2026-12-30', '2026-12-31', '2027-01-02', '2027-01-03'].map(d => nuitPrise(b, d))).toEqual([false, true, true, false])
  })
})
