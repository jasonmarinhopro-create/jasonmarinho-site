import { describe, expect, it } from 'vitest'
import { AIRBNB_HOTE, messageInvitation } from './regles'
import { avecParrainage, changerSuivi, enAttente, lireParrainage, lireSuivi, MENTION_PARRAINAGE, lireTelephone, peutRelancer, prochaineAction, retard, type Etat, type Suivi } from './suivi'

const pa = (e: Etat, s: Suivi, jour = '2026-12-30') => prochaineAction(e, s, jour)
const T = '2026-12-29T10:00:00.000Z', vide = lireSuivi(null)
const ok = (x: Suivi | { erreur: string }) => { if ('erreur' in x) throw new Error(x.erreur); return x }

describe('suivi du client', () => {
  it('lit une base vide ou abîmée', () => {
    expect(vide).toEqual({ etapes: {}, demandes: [], notes: '', relance_at: null })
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
  const r: Etat = { creation: true, statut: 'attend_client', paye_at: T, recu_at: null, livre_at: null, feu_vert_at: null, en_ligne_at: null, retractation_at: null, invitation_at: null, point_at: null }
  const tout = { ...vide, etapes: { compte: T, annonce: T, cohote: T } }
  it('remarque de Jason : visible du client, rien à régler, jamais écrite par le client', () => {
    const s = ok(changerSuivi(vide, { type: 'remarque', texte: 'Il manque la chambre' }, 'jason', T, 'm'))
    expect(lireSuivi(s).demandes[0]).toMatchObject({ de: 'remarque', texte: 'Il manque la chambre' }); expect(enAttente(s)).toBe(0)
    expect(changerSuivi(vide, { type: 'remarque', texte: 'Coucou' }, 'client', T, 'm')).toHaveProperty('erreur')
  })
  it('une seule action à la fois, chez la bonne personne', () => {
    expect(pa(r, vide)).toEqual({ qui: 'toi', cle: 'message' })
    expect(pa({ ...r, invitation_at: T }, vide)).toEqual({ qui: 'client', cle: 'photos' })
    const l = { ...r, invitation_at: T, statut: 'livree', livre_at: T, feu_vert_at: T }
    expect(pa(l, vide).cle).toBe('compte')
    expect(pa({ ...l, creation: false }, vide).cle).toBe('cohote')
    expect(pa({ ...l, feu_vert_at: null }, tout)).toEqual({ qui: 'client', cle: 'valider' })
    expect(pa(l, tout)).toEqual({ qui: 'toi', cle: 'ligne' })
    expect(pa({ ...l, en_ligne_at: T }, vide)).toEqual({ qui: null, cle: 'finie' })
    expect(pa(l, ok(changerSuivi(vide, { type: 'demande', texte: 'Une question' }, 'client', T, 'd'))).cle).toBe('demande')
  })
  it('point à 30 jours, puis terminé', () => {
    const l = { ...r, invitation_at: T, statut: 'livree', livre_at: T }
    expect(pa(l, vide, '2027-01-28')).toEqual({ qui: 'toi', cle: 'point' })
    expect(pa({ ...l, point_at: T }, vide, '2027-01-29').cle).toBe('finie')
  })
  it('retards : le délai promis par Jason, puis le silence du client', () => {
    const w = { ...r, invitation_at: T }
    expect(retard(w, vide, '2026-12-31')).toBeNull()
    expect(retard(w, vide, '2027-01-02')).toEqual({ qui: 'client', jours: 4 })
    // 5 jours ouvrés après le 29/12/2026, jour férié du 1er janvier exclu : 6 janvier
    const p = { ...w, statut: 'a_preparer', recu_at: T }
    expect(retard(p, vide, '2027-01-06')).toBeNull()
    expect(retard(p, vide, '2027-01-08')).toEqual({ qui: 'toi', jours: 2 })
    const l = { ...p, statut: 'livree', livre_at: T, feu_vert_at: T }
    expect(retard(l, tout, '2027-01-04')).toBeNull()
    expect(retard(l, tout, '2027-01-05')).toEqual({ qui: 'toi', jours: 1 })
  })
  it('une relance par jour, seulement si le client doit agir', () => {
    const w = { ...r, invitation_at: T }
    expect(peutRelancer(w, vide, '2026-12-29')).toBe(true)
    expect(peutRelancer(w, { ...vide, relance_at: T }, '2026-12-29')).toBe(false)
    expect(peutRelancer(w, { ...vide, relance_at: T }, '2026-12-30')).toBe(true)
    expect(peutRelancer(r, vide, '2026-12-29')).toBe(false)
  })
  it('téléphone facultatif', () => {
    expect(lireTelephone('')).toBeNull(); expect(lireTelephone('06 00 00 00 00')).toBe('06 00 00 00 00')
    expect(lireTelephone('+351 912 345 678')).toBe('+351 912 345 678')
    for (const x of ['bonjour', '12', '1'.repeat(20)]) expect(lireTelephone(x)).toBeUndefined()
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
