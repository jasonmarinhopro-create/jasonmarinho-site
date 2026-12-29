import { describe, expect, it } from 'vitest'
import { AIRBNB_HOTE, messageInvitation } from './regles'
import { avecParrainage, changerSuivi, lireParrainage, lireSuivi, MENTION_PARRAINAGE, prochaineAction, type Suivi } from './suivi'

const T = '2026-12-29T10:00:00.000Z', vide = lireSuivi(null)
const ok = (x: Suivi | { erreur: string }) => { if ('erreur' in x) throw new Error(x.erreur); return x }

describe('suivi du client', () => {
  it('lit une base vide ou abîmée', () => {
    expect(vide).toEqual({ etapes: {}, demandes: [], notes: '' })
    expect(lireSuivi({ etapes: { compte: 'bof', autre: T }, demandes: [null, { id: 'a', texte: ' ' }], notes: 3 })).toEqual(vide)
  })
  it('étape cochée une fois, puis retirée', () => {
    const a = ok(changerSuivi(vide, { type: 'etape', cle: 'compte', fait: true }, 'client', T, 'x'))
    expect(ok(changerSuivi(a, { type: 'etape', cle: 'compte', fait: true }, 'client', '2027-01-01T00:00:00Z', 'x')).etapes.compte).toBe(T)
    expect(ok(changerSuivi(a, { type: 'etape', cle: 'compte', fait: false }, 'jason', T, 'x')).etapes).toEqual({})
  })
  it('le client demande, seul Jason traite et note', () => {
    const a = ok(changerSuivi(vide, { type: 'demande', texte: ' Ajoute le jardin ' }, 'client', T, 'd1'))
    expect(a.demandes[0]).toMatchObject({ de: 'client', texte: 'Ajoute le jardin', fait_at: null })
    expect(changerSuivi(a, { type: 'traiter', id: 'd1', fait: true }, 'client', T, 'x')).toHaveProperty('erreur')
    expect(changerSuivi(a, { type: 'notes', notes: 'x' }, 'client', T, 'x')).toHaveProperty('erreur')
    expect(ok(changerSuivi(a, { type: 'traiter', id: 'd1', fait: true }, 'jason', T, 'x')).demandes[0].fait_at).toBe(T)
    expect(changerSuivi(vide, { type: 'demande', texte: ' ' }, 'client', T, 'x')).toHaveProperty('erreur')
  })
  it('dit qui doit agir', () => {
    const r = { creation: true, statut: 'attend_client', feu_vert_at: null, en_ligne_at: null, retractation_at: null, invitation_at: null, recu_at: null }
    expect(prochaineAction(r, vide).qui).toBe('toi')
    expect(prochaineAction({ ...r, invitation_at: T }, vide)).toMatchObject({ qui: 'client', texte: expect.stringContaining('photos') })
    const l = { ...r, invitation_at: T, statut: 'livree', feu_vert_at: T }
    expect(prochaineAction(l, vide).texte).toContain('compte')
    expect(prochaineAction({ ...l, creation: false }, vide).texte).toContain('co-hôte')
    expect(prochaineAction(l, { ...vide, etapes: { compte: T, annonce: T, cohote: T } }).qui).toBe('toi')
    expect(prochaineAction(l, ok(changerSuivi(vide, { type: 'demande', texte: 'Une question' }, 'client', T, 'd'))).texte).toBe('Réponds à sa demande.')
  })
})

describe('lien de parrainage', () => {
  const lien = 'https://www.airbnb.fr/rp/exemple?p=stay&s=1'
  it('accepte seulement une adresse Airbnb', () => {
    expect(lireParrainage(` ${lien} `)).toBe(lien)
    for (const x of ['', 'airbnb.fr/r/x', 'http://www.airbnb.fr/r/x', 'https://airbnb.fr.exemple.com/r/x', 'https://exemple.com']) expect(lireParrainage(x)).toBeNull()
  })
  it('se met et se retire sans perdre les changements', () => {
    const m = `${messageInvitation({ prenom: 'Camille', creation: true, url: 'https://app.guidhote.fr/refonte/x' })}\n\nÀ bientôt`
    const avec = avecParrainage(m, lien, true)
    expect(avec).toContain(lien); expect(avec).toContain(MENTION_PARRAINAGE); expect(avec).not.toContain(AIRBNB_HOTE)
    expect(avecParrainage(avec, lien, true)).toBe(avec)
    expect(avecParrainage(avec, lien, false)).toBe(m)
  })
})
