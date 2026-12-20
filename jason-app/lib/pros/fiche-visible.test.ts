import { describe, it, expect } from 'vitest'
import { manquesFiche, etatVisibilite, liste } from './fiche-visible'

const complete = {
  logo_url: 'x.jpg', portfolio_photos: ['a.jpg'], bio: 'Une présentation assez longue.', ville: 'Nantes',
  prenom: 'Lea', nom: 'Martin', telephone_e164: '+33612345678', siret_verifie_at: '2026-12-06', dispense_fiche_complete: false, fiche_complete: true,
}

describe('fiche visible', () => {
  it('fiche complète : visible', () => {
    expect(manquesFiche(complete)).toEqual([])
    expect(etatVisibilite(complete)).toEqual({ etat: 'visible' })
  })
  it('fiche incomplète : invisible avec la liste de ce qui manque', () => {
    const f = { ...complete, logo_url: null, portfolio_photos: [], bio: 'court', siret_verifie_at: null, fiche_complete: false }
    expect(etatVisibilite(f)).toEqual({ etat: 'invisible', manques: ['au moins une photo de ton travail', 'une présentation (20 caractères au moins)', 'ton SIRET vérifié'] })
  })
  it('un logo seul ne suffit pas (18/12/2026)', () => {
    expect(manquesFiche({ ...complete, logo_url: 'x.jpg', portfolio_photos: [] })).toEqual(['au moins une photo de ton travail'])
  })
  it('une photo du portfolio suffit sans logo', () => {
    expect(manquesFiche({ ...complete, logo_url: '', portfolio_photos: ['a.jpg'] })).toEqual([])
  })
  it('fondateur dispensé : rappel en douceur, jamais invisible', () => {
    const f = { ...complete, prenom: null, telephone_e164: null, dispense_fiche_complete: true, fiche_complete: true }
    expect(etatVisibilite(f)).toEqual({ etat: 'rappel', manques: ['ton prénom et ton nom', 'ton numéro de téléphone'] })
  })
  it('colonne absente (migration non appliquée) : rien à signaler', () => {
    expect(etatVisibilite({ ...complete, fiche_complete: undefined })).toEqual({ etat: 'visible' })
  })
  it('liste lisible', () => {
    expect(liste(['a'])).toBe('a')
    expect(liste(['a', 'b', 'c'])).toBe('a, b et c')
  })
})
