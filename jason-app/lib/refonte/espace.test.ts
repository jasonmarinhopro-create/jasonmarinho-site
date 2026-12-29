import { describe, expect, it } from 'vitest'
import { changements, corriges, gardeJusquau, journal, lireCorrections, noterCorrection, quand, situation, type Dates } from './espace'
import { changerSuivi, lireSuivi } from './suivi'
import { EQUIPEMENTS } from './bareme'
import type { Brouillon, Reponses } from './regles'

const T = '2026-12-29T10:00:00.000Z', vide = lireSuivi(null)
const d: Dates = { creation: false, statut: 'attend_client', numero: 4, nbPhotos: 12, paye_at: T, recu_at: null, prepare_at: null, livre_at: null, feu_vert_at: null, en_ligne_at: null, point_at: null, invitation_at: null, corrections: [] }
const b: Brouillon = { titres: ['T2 calme'], description: 'x', pourquoi: { titre: 'a', description: 'b', couverture: 'c' }, regles: [], photos: [{ n: 2, legende: 'Le salon', piece: 'Salon' }, { n: 1, legende: 'La rue', piece: 'Rue' }], aRefaire: [], essentiel: [], aVerifier: ['doute'] }
const r: Reponses = { creation: false, titre: 'Appart', description: '', lieu: '', couchages: '', arrivee: '', voyageurs: '', regles: '', equipements: { [EQUIPEMENTS[0].id]: 'oublie' }, legendes: 'aucune', parPiece: false, note: null, avis: null }
const ph = [{ chemin: 'a', l: 1, h: 1 }, { chemin: 'b', l: 1, h: 1 }]

describe('espace du client', () => {
  it('journal : dates réelles, le plus récent en premier, jamais les notes de Jason', () => {
    let s = lireSuivi({ notes: 'secret', demandes: [{ id: 'j', de: 'jason', texte: 'noté pour moi', at: T, fait_at: T }, { id: 'c', de: 'client', texte: 'Le jardin ?', at: '2026-12-30T08:00:00Z' }] })
    s = changerSuivi(s, { type: 'repondre', id: 'c', texte: 'Oui, c’est ajouté.' }, 'jason', '2026-12-30T09:00:00Z', 'x') as typeof s
    const j = journal({ ...d, recu_at: '2026-12-29T12:00:00Z' }, s)
    expect(j.map(x => x.texte)).toEqual(['Je t’ai répondu', 'Tu m’as écrit', 'Tu m’as envoyé tes réponses et 12 photos', 'Tu as passé la commande n° 4'])
    expect(JSON.stringify(j)).not.toMatch(/secret|noté pour moi/)
  })
  it('situation : une seule à la fois, retard dit franchement', () => {
    expect(situation(d, vide, '2026-12-29').titre[0]).toBe('Six questions')
    const p = { ...d, statut: 'a_preparer', recu_at: T }
    expect(situation(p, vide, '2027-01-06').phrase).toContain('6 janvier 2027')
    expect(situation(p, vide, '2027-01-07').titre).toEqual(['J’ai pris', 'du retard'])
    const l = { ...p, statut: 'livree', livre_at: T, feu_vert_at: T }
    expect(situation(l, vide, '2027-01-07').titre[1]).toBe('ton invitation')
    expect(situation(l, { ...vide, etapes: { cohote: T } }, '2027-01-07').titre[1]).toBe('en ligne')
    expect(situation({ ...l, en_ligne_at: T }, vide, '2027-01-07').phrase).toContain('28 janvier 2027')
  })
  it('corrections : ce qui a changé, regroupé dans l’heure', () => {
    expect(corriges({ b, mot: 'a' }, { b: { ...b, aVerifier: [] }, mot: ' a ' })).toEqual([])
    expect(corriges({ b, mot: 'a' }, { b: { ...b, titres: ['Autre'] }, mot: 'z' })).toEqual(['titre', 'conseils'])
    const un = noterCorrection([], ['titre'], T)
    expect(noterCorrection(un, ['description'], '2026-12-29T10:30:00Z')).toEqual([{ at: '2026-12-29T10:30:00Z', quoi: ['titre', 'description'] }])
    expect(noterCorrection(un, ['titre'], '2026-12-29T12:00:00Z')).toHaveLength(2)
    expect(noterCorrection(un, [], T)).toBe(un)
    expect(lireCorrections([null, { at: 'bof', quoi: ['titre'] }, { at: T, quoi: ['titre', 'autre'] }])).toEqual([{ at: T, quoi: ['titre'] }])
    expect(journal({ ...d, corrections: [{ at: '2027-01-02T10:00:00Z', quoi: ['titre', 'description', 'regles'] }] }, vide)[0].texte).toBe('J’ai corrigé le titre, la description et les règles de la maison')
  })
  it('changements : rien en « avant » pour une création', () => {
    const x = changements(r, ph, b)
    expect(x.map(l => l.nom)).toEqual(['Titre', 'Description', 'Photo de couverture', 'Ordre des photos', 'Légendes', 'Équipements'])
    expect(x[1].avant).toBe('Vide')
    expect(changements({ ...r, creation: true }, ph, b).every(l => l.avant === null && l.nom !== 'Ordre des photos')).toBe(true)
    expect(x.every(l => !l.source || l.source.url.startsWith('https://www.airbnb.com/'))).toBe(true)
  })
  it('dates lisibles, heure de Paris', () => {
    expect(quand(T)).toBe('29 décembre 2026 à 11 h 00'); expect(gardeJusquau(T)).toBe('2027-03-29')
  })
})
