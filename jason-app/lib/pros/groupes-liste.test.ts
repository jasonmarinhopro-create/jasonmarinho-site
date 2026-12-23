import { describe, it, expect } from 'vitest'
import { chercherGroupes, filtresDe, tagsDe, trierGroupes } from './groupes-liste'

const g = (id: string, name: string, members_count = 0, tag: string | null = null) => ({ id, name, members_count, tag })
const ids = (l: Array<{ id: string }>) => l.map(x => x.id)

describe('liste des groupes des pros', () => {
  it('met la ville du pro en premier, puis les plus gros', () => {
    const l = [g('a', 'Hôtes France', 9000), g('b', 'Airbnb Lyon', 100), g('c', 'Lyonnais en vacances', 50), g('d', 'Conciergeries', 9500)]
    expect(ids(trierGroupes(l, 'Lyon'))).toEqual(['b', 'd', 'a', 'c'])
    expect(ids(trierGroupes(l, null))).toEqual(['d', 'a', 'b', 'c'])
    expect(ids(trierGroupes([g('x', 'Gros', 10), g('y', 'Hôtes de Saint-Étienne')], 'Saint Etienne'))).toEqual(['y', 'x'])
  })
  it('tire les filtres des tags, sans ceux que tous portent', () => {
    expect(tagsDe({ tag: 'Conciergeries , Hôtes LCD, Hôtes LCD' })).toEqual(['Conciergeries', 'Hôtes LCD'])
    const l = [g('a', 'A', 0, 'Hôtes LCD, Ski'), g('b', 'B', 0, 'Hôtes LCD, Plage'), g('c', 'C', 0, 'Hôtes LCD, Plage')]
    expect(filtresDe(l)).toEqual([{ tag: 'Plage', n: 2 }, { tag: 'Ski', n: 1 }])
  })
  it('cherche sans accent, par mots, dans le nom et les tags', () => {
    const l = [g('a', 'Hôtes de Bretagne', 0, 'Bretagne'), g('b', 'Location à la mer', 0, 'Bretagne, Plage')]
    expect(ids(chercherGroupes(l, 'hotes BRETAGNE', null))).toEqual(['a'])
    expect(ids(chercherGroupes(l, 'bretagne', 'Plage'))).toEqual(['b'])
    expect(chercherGroupes(l, 'corse', null)).toEqual([])
  })
})
