import { describe, expect, it } from 'vitest'
import { barres, conseils, ecart, periodeChemin, rienEncore, surTelephone } from './chemin'
import { addDays } from './rules'

const serie = (debut: string, n: number, v = 1) => Array.from({ length: n }, (_, i) => ({ key: addDays(debut, i), cur: v, prev: null }))
const base = { visiteurs: 9, demandes: 0, facebook: 0, presque: null, mobiles: 6, ecrans: 9, enLigne: true, photographe: false }

describe('periodeChemin', () => {
  it('4 semaines entières, finies aujourd’hui, sans trou avec celles d’avant', () => {
    const p = periodeChemin('28j', '2026-12-25')
    expect([p.start, p.end, p.prevStart, p.prevEnd]).toEqual(['2026-11-28', '2026-12-25', '2026-10-31', '2026-11-27'])
  })
  it('Google finit deux jours plus tôt', () => expect(periodeChemin('28j', '2026-12-25', true).end).toBe('2026-12-23'))
})

describe('barres', () => {
  it('les 4 barres additionnées donnent le total', () => {
    const b = barres(serie('2026-11-28', 28, 2), '28j', null)
    expect(b.map(x => x.valeur)).toEqual([14, 14, 14, 14])
    expect(b.map(x => x.court).slice(2)).toEqual(['La semaine dernière', 'Cette semaine'])
    expect(b[0].label).toBe('Du 28 novembre au 4 décembre')
  })
  it('13 barres sur 3 mois', () => expect(barres(serie('2026-09-26', 91), '3m', null)).toHaveLength(13))
  it('rien avant la première mesure', () => {
    const mois = ['2026-08-01', '2026-09-01', '2026-10-01'].map(key => ({ key, cur: 3, prev: null }))
    expect(barres(mois, '12m', '2026-09-19').map(b => b.cle)).toEqual(['2026-09-01', '2026-10-01'])
    expect(barres(serie('2026-09-01', 28), '28j', '2026-09-19')).toHaveLength(2)
  })
  it('sans série', () => expect(barres(null, '28j', null)).toEqual([]))
})

describe('mots', () => {
  it('écart', () => {
    expect(ecart(188, 141)).toBe('47 de plus qu\'avant')
    expect(ecart(1, 3)).toBe('2 de moins qu\'avant')
    expect(ecart(3, 3)).toBe('autant qu\'avant')
    expect(ecart(3, null)).toBeNull()
  })
  it('téléphone', () => {
    expect(surTelephone(2, 4)).toBeNull()
    expect(surTelephone(6, 9)).toBe('6 visiteurs sur 9')
    expect(surTelephone(132, 188)).toBe('7 visiteurs sur 10')
  })
})

describe('conseils', () => {
  it('peu de visites : groupe, téléphone, lien', () => expect(conseils(base).map(c => c.cle)).toEqual(['groupe', 'telephone', 'lien']))
  it('des demandes : répondre d’abord, puis Google', () =>
    expect(conseils({ ...base, demandes: 8, facebook: 34, presque: { query: 'ménage airbnb arcachon', place: 11 } }).map(c => c.cle)).toEqual(['repondre', 'google', 'telephone']))
  it('beaucoup de visites sans demande : le prix', () => expect(conseils({ ...base, visiteurs: 20 })[0].cle).toBe('prix'))
  it('fiche hors ligne : pas de lien à envoyer', () => expect(conseils({ ...base, enLigne: false }).map(c => c.cle)).toEqual(['groupe']))
  it('accord au singulier', () => {
    const t = (mobiles: number) => conseils({ ...base, mobiles, ecrans: 5 }).find(c => c.cle === 'telephone')!.texte
    expect(t(1)).toContain('1 visiteur sur 5 la regarde sur')
    expect(t(3)).toContain('3 visiteurs sur 5 la regardent sur')
  })
})

it('rienEncore : seulement une fiche récente sans aucun chiffre', () => {
  const d = (ageDays: number, v: number) => ({ fiche: { ageDays }, metrics: { visitors: { value: v }, clicks: { value: 0 }, demandes: { value: 0 }, google: { value: null } } }) as never
  expect(rienEncore(d(4, 0))).toBe(true)
  expect(rienEncore(d(4, 1))).toBe(false)
  expect(rienEncore(d(200, 0))).toBe(false)
})
