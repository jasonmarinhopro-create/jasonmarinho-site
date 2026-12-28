import { describe, expect, it } from 'vitest'
import { conflit, messageConflit, type Occupe } from './conflit'

const angela: Occupe = { id: 's1', source: 'sejour', logement: 'Casa Do Pedreiro', start: '2026-12-31', end: '2027-01-03', qui: 'Angela' }
const airbnb: Occupe = { id: 'i1', source: 'ical', logement: 'Casa Do Pedreiro', start: '2027-01-10', end: '2027-01-12', qui: 'Réservation Airbnb' }
const l = [angela, airbnb]
const casa = (start: string, end: string, o = {}) => conflit(l, { logement: 'casa do pedreiro ', start, end, ...o })?.id ?? null

describe('conflit de dates', () => {
  it('refuse le jour d’arrivée, le milieu et un séjour qui englobe', () => {
    expect(casa('2026-12-31', '2027-01-01')).toBe('s1')
    expect(casa('2027-01-01', '2027-01-02')).toBe('s1')
    expect(casa('2026-12-28', '2027-01-08')).toBe('s1')
  })
  it('laisse partir le jour d’une arrivée et arriver le jour d’un départ', () => {
    expect(casa('2026-12-28', '2026-12-31')).toBeNull()
    expect(casa('2027-01-03', '2027-01-10')).toBeNull()
  })
  it('un autre logement reste libre', () => expect(conflit(l, { logement: 'Studio', start: '2027-01-01', end: '2027-01-02' })).toBeNull())
  it('un séjour modifié ne se gêne pas, ni sa copie importée', () => {
    expect(casa('2026-12-31', '2027-01-05', { sauf: { id: 's1', start: '2026-12-31', end: '2027-01-03' } })).toBeNull()
    expect(casa('2027-01-10', '2027-01-13', { sauf: { id: 's9', start: '2027-01-10', end: '2027-01-12' } })).toBeNull()
    expect(casa('2027-01-02', '2027-01-05', { sauf: { id: 's9', start: '2027-01-04', end: '2027-01-05' } })).toBe('s1')
  })
  it('le voyageur d’une réservation importée peut être ajouté', () => {
    expect(casa('2027-01-10', '2027-01-12')).toBe('i1')
    expect(casa('2027-01-10', '2027-01-12', { rattache: 'dates' })).toBeNull()
    expect(casa('2027-01-10', '2027-01-13', { rattache: 'dates' })).toBe('i1')
    expect(casa('2027-01-10', '2027-01-13', { rattache: 'arrivee' })).toBeNull()
  })
  it('dit qui et quand', () => expect(messageConflit(angela)).toBe('Casa Do Pedreiro est déjà pris du 31 décembre au 3 janvier (Angela). Choisis d’autres dates.'))
})
