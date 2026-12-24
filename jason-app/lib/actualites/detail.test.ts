import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { lireDetail, sansMotSeul } from './detail'
import { datesFixes, deuxiemeJourOuvreDeMai } from './dates-fixes'
import { CLE_COCHE } from './journal'

describe('détail d’une nouvelle', () => {
  it('garde ce qui est bon, ignore le reste', () => {
    const d = lireDetail({ accroche: ' A. ', chiffres: [{ valeur: '16 h', texte: 'arrivée' }, { valeur: 3 }], evolution: true, points: [{ titre: 'T', texte: 'x', icone: 'fusee' }, 'non'], etapes: ['Relis', '', 4] })
    expect(d).toMatchObject({ accroche: 'A.', chiffres: [{ valeur: '16 h', texte: 'arrivée' }], evolution: false, points: [{ titre: 'T', texte: 'x', icone: 'ok' }], etapes: ['Relis'], date: null })
  })
  it('vide ou faux : null', () => {
    for (const v of [null, undefined, 'x', [], {}, { points: 'x', date: 3 }]) expect(lireDetail(v)).toBeNull()
  })
  it('le dernier mot court n’est jamais seul', () => {
    expect(sansMotSeul('Tu as 7 jours.')).toBe('Tu as 7\u00a0jours.')
    expect(sansMotSeul('Mot')).toBe('Mot')
  })
  it('les 18 nouvelles de la migration sont lisibles en entier', () => {
    const sql = readFileSync(join(__dirname, '../../supabase/migrations/20261224_239_actualites_detail.sql'), 'utf8')
    const lignes = [...sql.matchAll(/'::uuid, '(.*)'::jsonb/g)].map(m => JSON.parse(m[1].replace(/''/g, "'")))
    expect(lignes).toHaveLength(18)
    for (const l of lignes) {
      const d = lireDetail(l)!
      expect(d.points).toEqual(l.points)
      expect(d.etapes).toEqual(l.etapes)
      expect(d.chiffres).toEqual(l.chiffres ?? [])
      expect([d.accroche, d.oui, d.non]).toEqual([l.accroche, l.oui, l.non])
      expect(d.date).toEqual(l.date ?? null)
    }
  })
})

describe('dates annuelles', () => {
  it('2e jour ouvré après le 1er mai', () => {
    expect(deuxiemeJourOuvreDeMai(2027)).toBe('2027-05-04') // donné par impots.gouv.fr
    expect(deuxiemeJourOuvreDeMai(2026)).toBe('2026-05-05')
  })
  it('triées, à venir, clés uniques et valides', () => {
    const l = datesFixes('2026-12-24')
    expect(l.map(d => d.date)).toEqual([...l.map(d => d.date)].sort())
    expect(new Set(l.map(d => d.cle)).size).toBe(l.length)
    expect(l.every(d => d.date >= '2026-12-24' && CLE_COCHE.test(`date:${d.cle}`))).toBe(true)
  })
})
