import { describe, it, expect } from 'vitest'
import { trierConseils, prochainPoint } from './conseils'
import type { Conseil } from './trafic'

const c = (id: string, cible: string): Conseil => ({ id, ref: `${id}:${cible}`, titre: cible, texte: '', bouton: '', href: '/', rub: 'pages' })
const S = '2026-12-20', J = new Date('2026-12-27T12:00:00Z')
const refs = (l: Conseil[]) => l.map(x => x.ref)

describe('trierConseils', () => {
  const l = [c('titre', '/a'), c('titre', '/b'), c('chute', '/x'), c('controle', 'pages')]
  it('un conseil par règle', () => expect(refs(trierConseils(l, [], S, J).aFaire)).toEqual(['titre:/a', 'chute:/x', 'controle:pages']))
  it('fait cette semaine : la règle se tait, rien ne le remplace', () => {
    const r = trierConseils(l, [{ ref: 'titre:/a', regle_le: J.toISOString(), regle_semaine: S }], S, J)
    expect(refs(r.aFaire)).toEqual(['chute:/x', 'controle:pages'])
    expect(refs(r.faits)).toEqual(['titre:/a'])
  })
  it('la semaine suivante : la page suivante, pas la même', () => {
    const faits = [{ ref: 'titre:/a', regle_le: J.toISOString(), regle_semaine: S }, { ref: 'controle:pages', regle_le: J.toISOString(), regle_semaine: S }]
    expect(refs(trierConseils(l, faits, '2026-12-27', new Date('2026-12-30T12:00:00Z')).aFaire)).toEqual(['titre:/b', 'chute:/x', 'controle:pages'])
    expect(refs(trierConseils(l, faits, '2027-01-24', new Date('2027-01-27T12:00:00Z')).aFaire)[0]).toBe('titre:/a')
  })
  it('tout est fait : plus rien', () => {
    const faits = l.map(x => ({ ref: x.ref, regle_le: J.toISOString(), regle_semaine: S }))
    expect(trierConseils(l, faits, S, J).aFaire).toEqual([])
  })
  it('prochain point le mardi', () => expect(prochainPoint(S)).toBe('mardi 29 décembre'))
})
