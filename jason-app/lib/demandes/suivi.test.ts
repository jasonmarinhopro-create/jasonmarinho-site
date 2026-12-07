import { describe, it, expect } from 'vitest'
import { parcoursDemandes, plusGrossePerte, repartitionNotes, delaiTxt, type LigneSuivi } from './suivi'

const now = new Date('2026-12-07T12:00:00Z')
const base: LigneSuivi = { created_at: '2026-12-01T12:00:00Z', status: 'envoyee', sent_to: [], relance_hote_at: null, hote_reponse: null, hote_reponse_at: null, host_closed_at: null }

describe('parcoursDemandes', () => {
  it('compte chaque étape à partir des mêmes lignes', () => {
    const rows: LigneSuivi[] = [
      { ...base, sent_to: [{ id: 'p1', contact_id: 'c1' }], relance_hote_at: '2026-12-03T12:00:00Z', hote_reponse: 'trouve', hote_reponse_at: '2026-12-03T16:00:00Z' },
      { ...base, sent_to: [{ id: 'p2', contact_id: 'c2' }], relance_hote_at: '2026-12-03T12:00:00Z', hote_reponse: 'pas_encore', hote_reponse_at: '2026-12-04T12:00:00Z' },
      { ...base, sent_to: [{ id: 'p3', contact_id: 'c3' }], relance_hote_at: '2026-12-03T12:00:00Z' },
      { ...base, status: 'sans_pro' },
      { ...base, created_at: '2026-12-07T00:00:00Z', sent_to: [{ id: 'p1', contact_id: 'c4' }] },
      { ...base, created_at: '2026-10-01T00:00:00Z', status: 'close', sent_to: [{ id: 'p1', contact_id: 'c5' }] },
    ]
    const statuts = new Map([['c1', 'repondue'], ['c2', 'nouvelle'], ['c5', 'gagnee']])
    const p = parcoursDemandes(rows, statuts, 1, now)
    expect(p.etapes.map(e => e.n)).toEqual([6, 5, 2, 3, 2, 1, 1])
    expect(p.recues30).toBe(5)
    expect(p.sansPro).toBe(1)
    expect(p.relancesAVenir).toBe(1)
    expect(p.reponses).toEqual({ trouve: 1, pas_encore: 1, plus_besoin: 0, sans_reponse: 1 })
    expect(p.delaiReponseH).toBe(14)
  })
  it('sans demande : tout à zéro, pas de délai', () => {
    const p = parcoursDemandes([], new Map(), 0, now)
    expect(p.etapes.every(e => e.n === 0)).toBe(true)
    expect(p.delaiReponseH).toBeNull()
  })
})

describe('plusGrossePerte', () => {
  it('ignore les étapes de moins de 3 et prend la plus forte chute', () => {
    const e = [{ cle: 'a', label: 'A', n: 10 }, { cle: 'b', label: 'B', n: 8 }, { cle: 'c', label: 'C', n: 2 }, { cle: 'd', label: 'D', n: 0 }]
    expect(plusGrossePerte(e)?.vers.cle).toBe('c')
    expect(plusGrossePerte([{ cle: 'a', label: 'A', n: 2 }, { cle: 'b', label: 'B', n: 0 }])).toBeNull()
  })
})

it('repartitionNotes et delaiTxt', () => {
  expect(repartitionNotes([5, 5, 4, 1])).toEqual([{ note: 5, n: 2 }, { note: 4, n: 1 }, { note: 3, n: 0 }, { note: 2, n: 0 }, { note: 1, n: 1 }])
  expect(delaiTxt(null)).toBe('-')
  expect(delaiTxt(0.5)).toBe('moins d’une heure')
  expect(delaiTxt(14)).toBe('14 h')
  expect(delaiTxt(72)).toBe('3 jours')
})
