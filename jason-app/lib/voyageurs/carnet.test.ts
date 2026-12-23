import { describe, expect, it } from 'vitest'
import { flagSeen, todoContact, todoFlagged, todoNationality, groupByMoment, missingNationality, momentOf, regulars, searchVoyageurs, sortVoyageurs, statusOf, whenLabel, type Voyageur } from './carnet'

const T = '2026-12-23'
const sj = (a: string, d: string, montant: number | null = 100) => ({ id: a, logement: 'Studio', date_arrivee: a, date_depart: d, montant })
const v = (id: string, o: Partial<Voyageur> = {}): Voyageur => ({
  id, prenom: id, nom: 'Test', email: null, telephone: null, notes: null, tags: null, source: null, bloque: null,
  checkin_expected_count: null, nationalite: null, updated_at: '2026-01-01', sejours: [], motifs: [], ...o,
})

describe('moment du séjour', () => {
  it('en cours, puis à venir, puis passé', () => {
    const past = sj('2026-01-01', '2026-01-03'), next = sj('2026-12-28', '2027-01-01'), here = sj('2026-12-20', T)
    expect(momentOf([past, next, here], T)).toEqual({ moment: 'place', sejour: here })
    expect(momentOf([past, next], T).sejour).toBe(next)
    expect(momentOf([past], T).moment).toBe('passe')
    expect(momentOf([], T)).toEqual({ moment: 'aucun', sejour: null })
  })
  it('un départ et un retour le même jour : le dernier arrivé', () => {
    expect(momentOf([sj('2026-12-20', T), sj(T, '2026-12-26')], T).sejour?.date_arrivee).toBe(T)
  })
  it('libellés', () => {
    expect(whenLabel([sj(T, '2026-12-26')], T)).toEqual({ main: "Arrive aujourd'hui", sub: "Studio · jusqu'au 26 déc." })
    expect(whenLabel([sj('2026-12-20', T)], T).main).toBe("Part aujourd'hui")
    expect(whenLabel([sj('2026-12-28', '2026-12-29')], T)).toEqual({ main: 'Arrive lun. 28 déc.', sub: 'Studio · 1 nuit' })
    expect(whenLabel([sj('2025-07-02', '2025-07-05')], T).main).toBe('Séjour en juillet 2025')
    expect(whenLabel([], T).main).toBe('Pas encore de séjour')
  })
})

describe('à régler', () => {
  const next = [sj('2026-12-28', '2026-12-30')]
  it('sans contact : seulement avant ou pendant le séjour, jamais une fois passé', () => {
    expect(todoContact(v('a', { sejours: next }), T)).toBe(true)
    expect(todoContact(v('a', { sejours: [sj('2025-01-01', '2025-01-03')] }), T)).toBe(false)
    expect(todoContact(v('a', { sejours: next, telephone: '06' }), T)).toBe(false)
    expect(todoContact(v('a', { sejours: next, aRegler: { contact: 'impossible' } }), T)).toBe(false)
  })
  it('nationalité passée, signalement vu puis nouveau motif', () => {
    expect(todoNationality(v('a', { sejours: next, aRegler: { nationalite: 'inconnue' } }), T)).toBe(false)
    const f = v('a', { motifs: ['b', 'a'] }), seen = flagSeen(f)
    expect(todoFlagged({ ...f, aRegler: { signale: seen } })).toBe(false)
    expect(todoFlagged({ ...f, motifs: ['a', 'b', 'c'], aRegler: { signale: seen } })).toBe(true)
  })
})

describe('carnet', () => {
  const list = [
    v('vide'), v('ancien', { sejours: [sj('2025-01-01', '2025-01-04')] }), v('recent', { sejours: [sj('2026-11-01', '2026-11-04')] }),
    v('loin', { sejours: [sj('2027-02-01', '2027-02-04')] }), v('bientot', { sejours: [sj('2026-12-28', '2026-12-30')] }), v('ici', { sejours: [sj('2026-12-22', '2026-12-26')] }),
  ]
  it('rangé par séjour, total des groupes exact même coupé', () => {
    const s = sortVoyageurs(list, 'sejour', T)
    expect(s.map(x => x.id)).toEqual(['ici', 'bientot', 'loin', 'recent', 'ancien', 'vide'])
    expect(groupByMoment(s, T, 4).map(g => [g.moment, g.items.length, g.total])).toEqual([['place', 1, 1], ['venir', 2, 2], ['passe', 1, 2]])
  })
  it('recherche sans accent, par tag et par numéro', () => {
    const l = [v('Léa', { telephone: '+33 6 12 34 56 78', tags: ['Vélo'] }), v('Tom')]
    expect(searchVoyageurs(l, 'lea')).toHaveLength(1)
    expect(searchVoyageurs(l, 'velo')).toHaveLength(1)
    expect(searchVoyageurs(l, '61234')).toHaveLength(1)
    expect(searchVoyageurs(l, '  ')).toHaveLength(2)
  })
  it('statut, nationalité manquante et habitués', () => {
    const four = [1, 2, 3, 4].map(n => sj(`2026-0${n}-01`, `2026-0${n}-03`))
    expect(statusOf(v('a', { sejours: four }))).toBe('fidele')
    expect(statusOf(v('a', { sejours: four, bloque: true, motifs: ['degradation'] }))).toBe('signale')
    expect(missingNationality(list[5], T)).toBe(true)
    expect(missingNationality(list[1], T)).toBe(false)
    expect(regulars([v('b', { sejours: four.slice(2) }), v('a', { sejours: four }), v('c', { sejours: four, bloque: true }), v('d')]).map(x => x.id)).toEqual(['a', 'b'])
  })
})
