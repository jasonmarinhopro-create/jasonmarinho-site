import { describe, it, expect } from 'vitest'
import { couper, accrocheOf, planifier, diffusees, pinHtml } from '../../../scripts/pinterest/build-epingles.mjs'

// 21/12/2026 : épingles refaites (photo + accroche courte) et diffusées une par
// jour ouvré, pour que le flux ne publie pas 50 épingles d'un coup.
describe('épingles Pinterest', () => {
  it('coupe sans finir sur un petit mot', () => {
    expect(couper('6 réflexes pour protéger ton logement pendant une vague de froid', 44)).toBe('6 réflexes pour protéger ton logement')
  })

  it('accroche écrite à la main, sinon tirée du titre', () => {
    const a = { slug: 'x', title: 'Taxe de séjour en LCD : 5 règles pour la collecter sans erreur en 2027', description: '', date: '2027-01-05' }
    expect(accrocheOf(a, { x: { accroche: 'Taxe de séjour', sous: '5 règles' } })).toEqual({ accroche: 'Taxe de séjour', sous: '5 règles' })
    const auto = accrocheOf(a)
    expect(auto.accroche).toBe('Taxe de séjour')
    expect(auto.sous.length).toBeLessThanOrEqual(48)
    expect(auto.sous.startsWith('5 règles pour la collecter')).toBe(true)
  })

  const ordre = [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }]
  const articles = [{ slug: 'nouveau', date: '2026-12-22' }, { slug: 'a', date: '2026-01-01' }]

  it('une épingle par jour ouvré, rien le week-end ni deux fois le même jour', () => {
    let cal = planifier({}, { articles: [], ordre, today: '2026-12-21' })
    expect(cal).toEqual({ a: '2026-12-21' })
    expect(planifier(cal, { articles: [], ordre, today: '2026-12-21' })).toBe(cal)
    expect(planifier(cal, { articles: [], ordre, today: '2026-12-26' })).toBe(cal)
    cal = planifier(cal, { articles: [], ordre, exclus: { b: 'saison passée' }, today: '2026-12-22' })
    expect(cal.c).toBe('2026-12-22')
  })

  it('un nouvel article passe devant la liste', () => {
    expect(planifier({}, { articles, ordre, today: '2026-12-23' })).toEqual({ nouveau: '2026-12-23' })
  })

  it('le flux ne contient que les épingles dont la date est arrivée', () => {
    expect(diffusees({ a: '2026-12-21', b: '2026-12-23', c: '2026-12-22' }, '2026-12-22').map(x => x[0])).toEqual(['a', 'c'])
  })

  it('texte foncé sur fond clair, sans long résumé', () => {
    const html = pinHtml({ slug: 's', category: 'Revenus', title: 't', description: 'longue description' }, { accroche: 'Vague de froid', sous: '6 réflexes' })
    expect(html).toContain('Vague de froid')
    expect(html).not.toContain('longue description')
    expect(html).toContain('color:#0E1A14')
  })
})
