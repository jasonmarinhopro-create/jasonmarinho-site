import { describe, expect, it } from 'vitest'
import { situationLogement, resume30, trenteNuits, nuits14 } from './situation'

const s = (nom: string, arrive: string, depart: string) => ({ nom, arrive, depart })
describe('situationLogement', () => {
  it('voyageur présent', () => {
    expect(situationLogement([s('Paul', '2026-12-30', '2027-01-02'), s('Tom', '2026-12-24', '2026-12-27')], '2026-12-25')).toBe('Tom, jusqu’au 27 décembre')
  })
  it('le jour du départ, la nuit est libre', () => {
    expect(situationLogement([s('Tom', '2026-12-24', '2026-12-27'), s('Paul', '2026-12-30', '2027-01-02')], '2026-12-27')).toBe('Libre ce soir. Paul, le 30 décembre')
  })
  it('rien de prévu', () => {
    expect(situationLogement([s('Tom', '2026-12-01', '2026-12-04')], '2026-12-25')).toBe('Libre, rien de prévu')
  })
})

describe('trenteNuits', () => {
  // 25/12/2026 est un vendredi : week-ends des 25/12, 1/1, 8/1, 15/1, 22/1
  const t = '2026-12-25'
  it('compte tout libre', () => expect(trenteNuits([], t)).toEqual({ louees: 0, weekendsLibres: 5 }))
  it('une seule nuit prise suffit à occuper le week-end', () => expect(trenteNuits([{ arrive: '2026-12-26', depart: '2026-12-27' }], t)).toEqual({ louees: 1, weekendsLibres: 4 }))
  it('le jour du départ reste libre', () => expect(trenteNuits([{ arrive: '2026-12-28', depart: '2027-01-01' }], t)).toEqual({ louees: 4, weekendsLibres: 5 }))
  it('ne compte pas deux fois deux séjours qui se chevauchent', () => expect(trenteNuits([{ arrive: '2026-12-20', depart: '2026-12-27' }, { arrive: '2026-12-26', depart: '2026-12-28' }], t).louees).toBe(3))
  it('un vendredi en dernière nuit ne compte pas', () => expect(trenteNuits([], '2026-12-24').weekendsLibres).toBe(4))
  it('écrit la phrase', () => {
    expect(resume30([], t)).toBe('Aucune nuit louée sur 30, 5 week-ends libres')
    expect(resume30([{ arrive: '2026-12-01', depart: '2027-03-01' }], t)).toBe('30 nuits louées sur 30, aucun week-end libre')
  })
})

it('nuits14 : la nuit du départ est libre et le mois change', () => {
  const n = nuits14([{ arrive: '2026-12-30', depart: '2027-01-02' }], '2026-12-29')
  expect(n).toHaveLength(14)
  expect(n.slice(0, 5)).toEqual([{ jour: 29, prise: false }, { jour: 30, prise: true }, { jour: 31, prise: true }, { jour: 1, prise: true }, { jour: 2, prise: false }])
})
