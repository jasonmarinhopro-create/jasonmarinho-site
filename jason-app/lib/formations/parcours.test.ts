import { describe, it, expect } from 'vitest'
import { FORMATION_CONTENT_MAP } from '@/app/dashboard/admin/formations/[slug]/contentMap'
import { PARCOURS, dureeParcours, minutesDe, parcoursActuel } from './parcours'

const f = (slug: string, done: number, lessons = 10) => ({ slug, done, lessons, progress: Math.round((done / lessons) * 100) })

describe('parcours', () => {
  it('ne citent que des formations qui existent', () => {
    for (const p of PARCOURS) for (const s of p.formations) expect(Object.keys(FORMATION_CONTENT_MAP)).toContain(s)
  })
  it('sans rien commencé, le premier', () => {
    expect(parcoursActuel([]).slug).toBe('demarrer-en-lcd-30-jours')
  })
  it('le plus avancé des parcours non terminés', () => {
    expect(parcoursActuel([f('creer-conciergerie-lcd', 8)]).slug).toBe('devenir-conciergerie')
    const fini = PARCOURS[0].formations.map(s => f(s, 10))
    expect(parcoursActuel(fini).slug).not.toBe('demarrer-en-lcd-30-jours')
  })
  it('le choix du membre passe avant, un choix inconnu est ignoré', () => {
    expect(parcoursActuel([], 'visibilite-directe').slug).toBe('visibilite-directe')
    expect(parcoursActuel([], 'x').slug).toBe('demarrer-en-lcd-30-jours')
  })
  it('durées', () => {
    expect([minutesDe('2h30'), minutesDe('3h'), minutesDe('1h05'), minutesDe('45 min'), minutesDe('')]).toEqual([150, 180, 65, 45, 0])
    expect(dureeParcours(['2h30', '3h', '3h15'])).toBe('3 livres, environ 9 h')
  })
})
