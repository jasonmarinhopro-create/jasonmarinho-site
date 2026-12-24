import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { codesHote, codesMenage, hoteParCodeExport, hoteParCodeMenage, titreExport } from './tokens'

type Row = Record<string, unknown>
/** Faux client : colonnes inconnues = erreur 42703, comme Postgres */
function base(rows: Row[], colonnes: string[]): SupabaseClient {
  const from = () => {
    let cols: string[] = []; let res = rows; let absente = false
    const voir = (c: string) => { if (!colonnes.includes(c)) absente = true }
    const fin = (un: boolean) => absente ? { data: null, error: { code: '42703' } }
      : { data: un ? (res[0] ? Object.fromEntries(cols.map(c => [c, res[0][c]])) : null) : res, error: null }
    const q = {
      select: (s: string) => { cols = s.split(', '); cols.forEach(voir); return q },
      eq: (c: string, v: unknown) => { voir(c); res = res.filter(r => r[c] === v); return q },
      in: (c: string, v: unknown[]) => { res = res.filter(r => v.includes(r[c])); return q },
      maybeSingle: async () => fin(true),
      then: (ok: (v: unknown) => unknown) => Promise.resolve(fin(false)).then(ok),
    }
    return q
  }
  return { from } as unknown as SupabaseClient
}
const V1 = ['id', 'full_name', 'ical_token'], V2 = [...V1, 'menage_token', 'ical_token_partage']
const ancien = { id: 'a', full_name: 'A', ical_token: 'commun', menage_token: 'commun', ical_token_partage: true }
const separe = { id: 'b', full_name: 'B', ical_token: 'export', menage_token: 'equipe', ical_token_partage: false }

describe('codes des liens', () => {
  const db = base([ancien, separe], V2)
  it('un lien d’équipe n’ouvre jamais l’export, ni l’inverse', async () => {
    expect(await hoteParCodeExport(db, 'equipe')).toBeNull()
    expect(await hoteParCodeMenage(db, 'export')).toBeNull()
    expect((await hoteParCodeMenage(db, 'equipe'))?.id).toBe('b')
    expect(await hoteParCodeExport(db, 'export')).toMatchObject({ id: 'b', partage: false })
  })
  it('les anciens liens marchent encore, export sans noms', async () => {
    expect((await hoteParCodeMenage(db, 'commun'))?.id).toBe('a')
    expect(await hoteParCodeExport(db, 'commun')).toMatchObject({ id: 'a', partage: true })
    expect(await codesHote(db, 'b')).toEqual({ export: 'export', menage: 'equipe', partage: false })
    expect((await codesMenage(db, ['a', 'b'])).get('b')).toBe('equipe')
  })
  it('migration pas encore passée : ancien code, export sans noms', async () => {
    const vieux = base([ancien], V1)
    expect((await hoteParCodeMenage(vieux, 'commun'))?.id).toBe('a')
    expect(await hoteParCodeExport(vieux, 'commun')).toMatchObject({ partage: true })
    expect(await codesHote(vieux, 'a')).toEqual({ export: 'commun', menage: 'commun', partage: true })
    expect((await codesMenage(vieux, ['a'])).get('a')).toBe('commun')
  })
})

it('titreExport ne laisse passer aucun nom quand le code a été partagé', () => {
  const o = { voyageur: 'Alice Martin', logement: 'Studio' }
  expect(titreExport({ ...o, sansNoms: false })).toBe('Alice Martin · Studio')
  expect(titreExport({ ...o, sansNoms: true })).toBe('Séjour · Studio')
  expect(titreExport({ ...o, plateforme: 'booking', sansNoms: true })).toBe('Réservation Booking · Studio')
})
