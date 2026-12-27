import { describe, expect, it } from 'vitest'
import { tarifDeDepart } from './taxe-depart'
const L = { pays: 'FR', ville: 'Colmar', dep: '68', etoiles: 3, chambreHotes: false, taxe: null }
describe('tarif proposé', () => {
  it('commune relevée', () => expect(tarifDeDepart(L)).toMatchObject({ classe: true, tarif: 1.85, d: 'commune' }))
  it('réglage de l’hôte d’abord, sauf s’il change le classement', () => {
    const l = { ...L, taxe: { v: 1.5, mode: 'euro' as const } }
    expect(tarifDeDepart(l)).toMatchObject({ tarif: 1.5, d: 'ecrit' })
    expect(tarifDeDepart(l, 4).d).toBe('commune')
  })
  it('commune inconnue : plafond national avec les taxes du département', () => {
    expect(tarifDeDepart({ ...L, ville: 'Guéret', dep: '23' })).toMatchObject({ tarif: 1.87, d: 'plafond', plusSur: false })
    expect(tarifDeDepart({ ...L, ville: 'Provins', dep: '77', etoiles: 0 })).toMatchObject({ classe: false, tarif: 5, plus: 225 })
  })
  it('à l’étranger, rien n’est inventé', () => expect(tarifDeDepart({ ...L, pays: 'PT', dep: null })).toMatchObject({ tarif: 0, d: 'vide', classe: true }))
})
