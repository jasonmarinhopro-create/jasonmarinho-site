import { describe, expect, it } from 'vitest'
import { EQUIPEMENTS } from './bareme'
import { equipementsOublies, lireReponses } from './regles'
import { composer, etapesDe, manque, reprendre, sansReponse, VIDE, type Saisie } from './questionnaire'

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
  it('rien n’est obligatoire, sauf le titre à refaire et trois photos', () => {
    expect(etapesDe(true).filter(e => manque(e, VIDE, 3))).toEqual([]); expect(etapesDe(false).filter(e => manque(e, VIDE, 3))).toEqual(['annonce'])
    expect(manque('photos', VIDE, 2)).toContain('3')
    const c = lireReponses(composer(VIDE, true, ids), true), r = lireReponses(composer({ ...VIDE, titre: 'T2' }, false, ids))
    expect(c.ok && [c.r.lieu, c.r.arrivee, c.r.equipements, c.r.logement?.numero]).toEqual(['', '', {}, null]); expect(r.ok).toBe(true)
  })
  it('« Passer » tant que l’écran est vide', () => {
    expect(etapesDe(true).filter(e => !sansReponse(e, VIDE))).toEqual(['photos', 'envoi'])
    expect(sansReponse('taille', { ...VIDE, lits: 1 })).toBe(false); expect(sansReponse('lieu', { ...VIDE, autour: ['Gare'] })).toBe(false)
  })
  it('une saisie abîmée ne casse rien', () => {
    expect(reprendre(null)).toEqual(VIDE)
    expect(reprendre({ ville: 'Sète', autour: [3], voyageurs: '4', inconnu: 1 })).toEqual({ ...VIDE, ville: 'Sète' })
  })
})
