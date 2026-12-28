import { describe, expect, it } from 'vitest'
import { PARCOURS, remplirSOS, sejoursPour, type SejourSOS } from './parcours'
import { SOS_SCENARIOS } from './scenarios'

const S: SejourSOS = { cle: 'a', prenom: 'Camille', tel: null, logement: 'Studio', canal: 'airbnb', arrivee: '2026-12-26', depart: '2026-12-28', heureDepart: '11:00:00', entree: 'Code : 0000' }
const ilYa = (n: number) => new Date(Date.parse('2026-12-28T12:00:00Z') - n * 864e5).toISOString().slice(0, 10)

describe('SOS Hôte', () => {
  it('chaque situation a son parcours, et rien en trop', () => {
    expect(Object.keys(PARCOURS).sort()).toEqual(SOS_SCENARIOS.map(s => s.slug).sort())
    for (const p of Object.values(PARCOURS)) expect(p.etapes.length).toBeGreaterThan(2)
  })
  it('ne contient ni tiret cadratin, ni recours fermé, ni mot rejeté', () => {
    const tout = JSON.stringify(PARCOURS)
    expect(tout).not.toMatch(/—|huissier|\bODR\b|ec\.europa|Respire|nous /)
  })
  it('remplit le message avec le séjour', () => {
    const m = PARCOURS['voyageur-refuse-partir'].etapes[0].message!
    expect(remplirSOS(m, S, '2026-12-28')).toContain('Bonjour Camille, le départ était prévu aujourd’hui à 11 h.')
    expect(remplirSOS(m, { ...S, depart: '2026-12-27', heureDepart: null }, '2026-12-28')).toContain('prévu dimanche 27 décembre.')
    expect(remplirSOS(m, null, '2026-12-28')).toContain('Bonjour, le départ était prévu aujourd’hui à [heure].')
    for (const p of Object.values(PARCOURS)) for (const e of p.etapes) if (e.message) expect(remplirSOS(e.message, null, '2026-12-28')).not.toMatch(/\{/)
  })
  it('propose le bon séjour selon la situation', () => {
    const arrive = { ...S, cle: 'b', arrivee: '2026-12-28', depart: '2026-12-30' }
    const parti = { ...S, cle: 'c', arrivee: '2026-12-18', depart: '2026-12-20' }
    const l = [S, arrive, parti]
    expect(sejoursPour('pendant', l, '2026-12-28', ilYa).map(s => s.cle)).toEqual(['b', 'a'])
    expect(sejoursPour('fin', l, '2026-12-28', ilYa).map(s => s.cle)).toEqual(['a'])
    expect(sejoursPour('apres', l, '2026-12-28', ilYa).map(s => s.cle)).toEqual(['a', 'c'])
    expect(sejoursPour('aucun', l, '2026-12-28', ilYa)).toEqual([])
  })
})
