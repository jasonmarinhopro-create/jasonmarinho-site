import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { QUESTIONS, SOMMAIRE } from './sommaire'

const code = readFileSync(join(__dirname, '..', '..', 'app/dashboard/guide/GuideCards.tsx'), 'utf8')
const cartes = [...code.matchAll(/^    id: '([a-z-]+)'/gm)].map(m => m[1])
const ids = SOMMAIRE.flatMap(g => g.fiches.map(f => f[0]))

describe('sommaire du Guide', () => {
  it('contient chaque fiche une seule fois', () => {
    expect(cartes.length).toBeGreaterThan(30)
    expect([...ids].sort()).toEqual([...cartes].sort())
  })
  it('les questions et les fiches citées par les actualités existent', () => {
    const migration = readFileSync(join(__dirname, '..', '..', 'supabase/migrations/20261224_236_actualites_journal.sql'), 'utf8')
    const citees = [...migration.matchAll(/'((?:commun|gites|chambres|conciergerie|direct)-[a-z-]+)'/g)].map(m => m[1])
    for (const id of [...QUESTIONS.map(q => q[1]), ...citees]) expect(ids).toContain(id)
  })
})
