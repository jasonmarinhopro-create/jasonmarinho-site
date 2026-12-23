import { describe, it, expect } from 'vitest'
import { canalOf, contractTodos, lanesOf, layoutWeek, menageDone, nextMoves, shiftDay, diffDays, type BarItem, type Stay } from './stays'

const it0 = (key: string, start: string, end: string, lane = 0, span: 'stay' | 'days' = 'stay'): BarItem => ({ key, start, end, lane, span })
const W = ['2026-12-21', '2026-12-21', '2026-12-27'] as const

describe('dates', () => {
  it('compte les jours sans être gêné par les mois ni l’heure d’été', () => {
    expect(diffDays('2026-12-30', '2027-01-02')).toBe(3)
    expect(diffDays('2027-03-27', '2027-03-29')).toBe(2)
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('canalOf', () => {
  it('reconnaît les plateformes et garde le repli demandé', () => {
    expect(canalOf('Booking.com')).toBe('booking')
    expect(canalOf('abritel')).toBe('vrbo')
    expect(canalOf(null)).toBe('direct')
    expect(canalOf('agenda perso', 'autre')).toBe('autre')
  })
})

describe('layoutWeek', () => {
  it('va du milieu de l’arrivée au milieu du départ', () => {
    const { bars } = layoutWeek([it0('a', '2026-12-22', '2026-12-25')], ...W)
    expect(bars[0]).toMatchObject({ x0: 1.5, x1: 4.5, row: 0, openStart: false, openEnd: false })
  })
  it('un départ et une arrivée le même jour tiennent sur la même ligne', () => {
    const { bars, rows } = layoutWeek([it0('a', '2026-12-19', '2026-12-23'), it0('b', '2026-12-23', '2026-12-27')], ...W)
    expect(bars.map(b => b.row)).toEqual([0, 0])
    expect(bars[0]).toMatchObject({ x0: 0, x1: 2.5, openStart: true })
    expect(rows).toBe(1)
  })
  it('n’en cache aucun quand plusieurs séjours se chevauchent', () => {
    const { bars, rows } = layoutWeek(['a', 'b', 'c', 'd'].map(k => it0(k, '2026-12-21', '2026-12-26')), ...W)
    expect(new Set(bars.map(b => b.row)).size).toBe(4)
    expect(rows).toBe(4)
  })
  it('un événement prend sa journée entière et une ligne libre', () => {
    const { bars } = layoutWeek([it0('s', '2026-12-21', '2026-12-26'), it0('rdv', '2026-12-23', '2026-12-23', 0, 'days')], ...W)
    expect(bars[1]).toMatchObject({ x0: 2, x1: 3, row: 1 })
  })
  it('s’arrête aux bornes du mois', () => {
    const { bars } = layoutWeek([it0('a', '2026-12-29', '2027-01-03')], '2026-12-28', '2026-12-28', '2026-12-31')
    expect(bars[0]).toMatchObject({ x0: 1.5, x1: 4, openEnd: true })
  })
  it('un séjour d’un seul jour reste visible', () => {
    const { bars } = layoutWeek([it0('a', '2026-12-22', '2026-12-22')], ...W)
    expect(bars[0]).toMatchObject({ x0: 1, x1: 2 })
  })
})

describe('lanesOf', () => {
  it('garde une ligne par logement jusqu’à 4', () => {
    const f = lanesOf(['Studio', 'Loft', 'studio '])
    expect([f('STUDIO'), f('Loft'), f('Inconnu')]).toEqual([0, 1, 0])
    expect(lanesOf(['a', 'b', 'c', 'd', 'e'])('e')).toBe(0)
  })
})

const stay = (key: string, start: string, end: string): Stay => ({ key, kind: 'sejour', id: key, who: key, logement: 'Studio', start, end, canal: 'direct', montant: null, voyageurId: null, guestMissing: false })

describe('nextMoves', () => {
  it('donne départs puis arrivées, dans l’ordre, sans le jour choisi', () => {
    const r = nextMoves([stay('a', '2026-12-20', '2026-12-25'), stay('b', '2026-12-25', '2026-12-28'), stay('c', '2026-12-23', '2027-02-01')], '2026-12-23')
    expect(r.map(m => `${m.stay.key} ${m.type}`)).toEqual(['a part', 'b arrive', 'b part'])
  })
})

describe('contractTodos', () => {
  const s = { start: '2026-12-25', end: '2026-12-28' }
  it('suit les délais avant l’arrivée et après le départ', () => {
    expect(contractTodos(s, {}, '2026-12-19').map(t => t.key)).toEqual(['contrat_signe'])
    expect(contractTodos(s, { contrat_signe: true }, '2026-12-23').map(t => t.key)).toEqual(['solde_recu', 'instructions_envoyees'])
    expect(contractTodos(s, {}, '2026-12-26')).toEqual([])
    expect(contractTodos(s, {}, '2026-12-29').map(t => t.key)).toEqual(['avis_demande'])
    expect(contractTodos(s, {}, '2027-01-02')).toEqual([])
  })
})

describe('menageDone', () => {
  it('demande la marque [FAIT], le jour et le logement', () => {
    const ev = [{ category: 'menage', date: '2026-12-23', title: 'Ménage · Studio du Port', description: '[FAIT]' }]
    expect(menageDone(ev, '2026-12-23', 'studio du port')).toBe(true)
    expect(menageDone(ev, '2026-12-24', 'studio du port')).toBe(false)
    expect(menageDone([{ ...ev[0], description: null }], '2026-12-23', 'studio du port')).toBe(false)
  })
  it('ne coche pas « Studio » quand « Studio 2 » est fait', () => {
    const ev = [{ category: 'menage', date: '2026-12-23', title: 'Ménage · Studio 2', description: '[FAIT]' }]
    expect(menageDone(ev, '2026-12-23', 'Studio', ['Studio', 'Studio 2'])).toBe(false)
    expect(menageDone(ev, '2026-12-23', 'Studio 2', ['Studio', 'Studio 2'])).toBe(true)
  })
})
