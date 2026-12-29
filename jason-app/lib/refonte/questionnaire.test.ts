import { describe, expect, it } from 'vitest'
import { EQUIPEMENTS } from './bareme'
import { equipementsOublies, lireReponses } from './regles'
import { composer, etapesDe, manque, reprendre, VIDE, type Saisie } from './questionnaire'

const ids = EQUIPEMENTS.map(e => e.id)
const x: Saisie = { ...VIDE, genre: 'Maison', voyageurs: 4, ville: 'Sète', autour: ['Plage'], pieces: ['Lit de 160'], equipements: [ids[0], ids[1]], affiches: [ids[0]], entree: 'Boîte à clés', heure: '16 h', public: ['Familles'], prix: '85,5', numero: 'demande', titre: 'Maison' }

describe('questionnaire du client', () => {
  it('des réponses seulement touchées passent le contrôle du serveur', () => {
    const c = lireReponses(composer(x, true, ids), true), r = lireReponses(composer(x, false, ids))
    expect(c.ok && [c.r.lieu, c.r.arrivee, c.r.logement?.voyageurs, c.r.logement?.prix, c.r.logement?.numero]).toEqual(['Sète\nÀ pied : Plage', 'Boîte à clés, à partir de 16 h', 4, 85.5, 'demande'])
    expect(r.ok && [r.r.equipements[ids[0]], r.r.equipements[ids[1]], r.r.equipements[ids[2]], r.r.logement]).toEqual(['affiche', 'oublie', 'non', undefined])
    expect(c.ok && equipementsOublies(c.r)).toHaveLength(2)
  })
  it('si aucune étape ne bloque, le serveur accepte aussi', () => {
    const min: Saisie = { ...x, ville: 'Eu', autour: ['Gare'], pieces: ['Balcon'], public: ['Couples'], equipements: [], affiches: [] }
    for (const creation of [true, false]) {
      expect(etapesDe(creation).map(e => manque(e, min, 3)).filter(Boolean)).toEqual([])
      expect(lireReponses(composer(min, creation, ids), creation).ok).toBe(true)
    }
  })
  it('dit ce qui manque', () => {
    expect(manque('genre', VIDE, 0)).toBeTruthy(); expect(manque('photos', VIDE, 2)).toContain('3'); expect(manque('numero', { ...VIDE, numero: 'oui' }, 0)).toBeTruthy()
    expect(manque('regles', VIDE, 0)).toBeNull()
  })
  it('une création sans type de logement est refusée', () => expect(lireReponses(composer({ ...x, genre: '' }, true, ids), true).ok).toBe(false))
  it('une saisie abîmée ne casse rien', () => {
    expect(reprendre(null)).toEqual(VIDE)
    expect(reprendre({ ville: 'Sète', autour: [3], voyageurs: '4', inconnu: 1 })).toEqual({ ...VIDE, ville: 'Sète' })
  })
})
