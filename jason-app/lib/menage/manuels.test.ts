import { describe, it, expect } from 'vitest'
import { estJourManuel, joursManuels, verifierSaisie, type MenageManuel } from './manuels'

const m = (x: Partial<MenageManuel> = {}): MenageManuel => ({ id: 'a', date: '2026-12-26', heure: '11:00', hebdo: false, fin: null, faits: [], exclus: [], ...x })
const dates = (x: Partial<MenageManuel>, from: string, to: string) => joursManuels(m(x), from, to).map(j => j.date)

describe('ménages notés à la main', () => {
  it('un seul jour, dans la période ou non', () => {
    expect(joursManuels(m({ faits: ['2026-12-26'] }), '2026-12-23', '2027-01-05')).toEqual([{ date: '2026-12-26', done: true }])
    expect(dates({}, '2026-12-27', '2027-01-05')).toEqual([])
  })
  it('chaque semaine : même jour, y compris après le changement d’année et d’heure', () => {
    expect(dates({ hebdo: true }, '2026-12-23', '2027-01-05')).toEqual(['2026-12-26', '2027-01-02'])
    expect(dates({ hebdo: true }, '2027-03-20', '2027-04-03')).toEqual(['2027-03-20', '2027-03-27', '2027-04-03'])
    expect(dates({ hebdo: true }, '2026-12-01', '2026-12-25')).toEqual([])
  })
  it('jour retiré, série arrêtée, jour fait', () => {
    expect(dates({ hebdo: true, exclus: ['2027-01-02'] }, '2026-12-23', '2027-01-10')).toEqual(['2026-12-26', '2027-01-09'])
    expect(dates({ hebdo: true, fin: '2027-01-01' }, '2026-12-23', '2027-01-10')).toEqual(['2026-12-26'])
    expect(joursManuels(m({ hebdo: true, faits: ['2027-01-02'] }), '2026-12-26', '2027-01-02').map(j => j.done)).toEqual([false, true])
  })
  it('un jour hors de la série est refusé', () => {
    expect(estJourManuel(m({ hebdo: true }), '2027-01-02')).toBe(true)
    expect(estJourManuel(m({ hebdo: true }), '2027-01-03')).toBe(false)
  })
  it('saisie : nettoyée ou expliquée', () => {
    const s = { date: '2026-12-26', heure: '11:00', logement: '  Studio   Bellecour ', client: '', adresse: '', hebdo: false }
    expect(verifierSaisie(s)).toEqual({ ok: { ...s, logement: 'Studio Bellecour' } })
    expect(verifierSaisie({ ...s, logement: ' ' })).toHaveProperty('error')
    expect(verifierSaisie({ ...s, date: '' })).toHaveProperty('error')
    expect(verifierSaisie({ ...s, heure: '25:00' })).toHaveProperty('error')
  })
})
