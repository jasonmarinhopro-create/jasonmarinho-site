import { describe, expect, it } from 'vitest'
import { chercher, parNom, parProprietaire } from './liste'

const L = (nom: string, proprietaire: string | null = null, adresse: string | null = null) => ({ id: nom, nom, proprietaire, adresse })

describe('liste de logements', () => {
  it('range « Studio 2 » avant « Studio 10 »', () => {
    expect([L('Studio 10'), L('Studio 2'), L('appart')].sort(parNom).map(l => l.nom)).toEqual(['appart', 'Studio 2', 'Studio 10'])
  })
  it('cherche dans le nom, le propriétaire et l’adresse, sans accents', () => {
    const l = [L('Loft Libération', 'Mme Ferrand'), L('Studio Gambetta', 'M. Rossi', '3 rue de France, Nice'), L('Le Gamma')]
    expect(chercher(l, 'liberation').map(x => x.nom)).toEqual(['Loft Libération'])
    expect(chercher(l, 'rossi').map(x => x.nom)).toEqual(['Studio Gambetta'])
    expect(chercher(l, 'studio nice').map(x => x.nom)).toEqual(['Studio Gambetta'])
    expect(chercher(l, 'zzz')).toEqual([])
    expect(chercher(l, ' ')).toHaveLength(3)
  })
  it('préfère les mots à la suite', () => {
    expect(chercher([L('Studio 34', 'Durand 1'), L('Loft', 'Durand 3')], 'durand 3').map(x => x.nom)).toEqual(['Loft'])
  })
  it('met devant les noms qui commencent par la recherche', () => {
    expect(chercher([L('Appart Port'), L('Port 2'), L('Villa', 'M. Portier')], 'port').map(x => x.nom)).toEqual(['Port 2', 'Appart Port', 'Villa'])
  })
  it('regroupe par propriétaire, sans propriétaire en dernier', () => {
    const g = parProprietaire([L('B', 'Rossi'), L('C'), L('A', ' rossi '), L('D', 'Ferrand')])
    expect(g.map(x => [x.proprietaire, x.logements.map(l => l.nom)])).toEqual([['Ferrand', ['D']], ['rossi', ['A', 'B']], [null, ['C']]])
  })
})
