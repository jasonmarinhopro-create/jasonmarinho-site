import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { invitationEmail } from './emails'
import { AIRBNB_HOTE, blocages, CHANGEMENTS, equipementsOublies, etapes, euros, feries, limiteLivraison, limiteRetractation, lireBrouillon, lireLien, lireReponses, MAIL_COHOTE, messageInvitation, notes, offre, peutRenoncer, type Brouillon, type Reponses } from './regles'
import { EQUIPEMENTS } from './bareme'

const brutes = {
  titre: 'SUPERBE T2 !!!', description: 'Appartement lumineux proche du centre.', lieu: 'Capitole à 8 minutes à pied', couchages: 'Un lit de 160', arrivee: 'Boîte à clés', voyageurs: 'Des couples',
  equipements: Object.fromEntries(EQUIPEMENTS.map((e, i) => [e.id, i < 5 ? 'affiche' : i < 8 ? 'oublie' : 'non'])), legendes: 'aucune', parPiece: false, note: '4,62', avis: '3',
}
const photos = [{ chemin: 'a', l: 900, h: 1200 }, { chemin: 'b', l: 1600, h: 1200 }, { chemin: 'c', l: 1600, h: 1200 }, { chemin: 'd', l: 1600, h: 1200 }]
const brouillon: Brouillon = {
  titres: ['T2 calme à 8 min à pied du Capitole, pour deux', 'b', 'c', 'd', 'e'], description: 'Un T2 calme pour un couple, à 8 minutes à pied du centre.\n\nLa cuisine a un four, la chambre un lit de 160.\n\nArrivée autonome. '.repeat(4),
  pourquoi: { titre: 'a', description: 'b', couverture: 'c' }, regles: [{ avant: 'Faites la vaisselle.', apres: 'Laissez la vaisselle dans l’évier.' }],
  photos: [3, 2, 1, 4].map((n, i) => ({ n, legende: `Légende ${n}`, piece: ['Salon', 'Chambre', 'Salle de bain', 'Cuisine'][i] })),
  aRefaire: [], essentiel: [1, 2, 3].map(i => ({ titre: `T${i}`, texte: 'x' })), aVerifier: [],
}
const rep = () => { const l = lireReponses(brutes); if (!l.ok) throw new Error(l.erreur); return l.r as Reponses }

describe('refonte : invitation comme co-hôte', () => {
  const x = { prenom: 'Camille', url: 'https://app.guidhote.fr/refonte/abc' }
  it('création : compte Airbnb puis invitation, sans parrainage', () => {
    const t = messageInvitation({ ...x, creation: true })
    expect(t).toContain(AIRBNB_HOTE); expect(t).toContain(MAIL_COHOTE); expect(t).toContain('Accès complet')
    expect(t).not.toMatch(/airbnb\.[a-z.]+\/(r|rp|refer)\//); expect(t).not.toContain('—')
  })
  it('refonte : pas de compte à créer', () => expect(messageInvitation({ ...x, creation: false })).not.toContain(AIRBNB_HOTE))
  it('e-mail : texte échappé, adresse cliquable sans le point final', () => {
    const h = invitationEmail({ url: x.url, creation: true, texte: `Va sur ${AIRBNB_HOTE}.\n\n<b>non</b>` }).html
    expect(h).toContain(`href="${AIRBNB_HOTE}"`); expect(h).toContain('&lt;b&gt;non')
  })
  it('étapes dans l’ordre', () => {
    const e = etapes({ statut: 'a_relire', paye_at: 'x', recu_at: 'x', livre_at: null, feu_vert_at: null, en_ligne_at: null })
    expect(e.map(p => p.fait)).toEqual([true, true, true, false, false, false])
  })
})

describe('refonte : règles', () => {
  it('le barème est celui du site', () => {
    expect(readFileSync(join(__dirname, 'analyse-annonce-regles.js'), 'utf8')).toBe(readFileSync(join(__dirname, '../../../analyse-annonce-regles.js'), 'utf8'))
  })
  it('10 places au prix de lancement, puis le prix normal', () => {
    expect(offre(0)).toEqual({ tarif: 'lancement', prix: 2998, restantes: 10 })
    expect(offre(9)).toMatchObject({ tarif: 'lancement', restantes: 1 })
    expect(offre(10)).toEqual({ tarif: 'normal', prix: 4998, restantes: 0 })
    expect(offre(12).restantes).toBe(0)
    expect(euros(2998)).toBe('29,98 €')
  })
  it('lien Airbnb nettoyé, le reste refusé', () => {
    expect(lireLien('https://www.airbnb.fr/rooms/12345678?check_in=2027-01-01')).toBe('https://www.airbnb.fr/rooms/12345678')
    expect(lireLien('airbnb.com/rooms/plus/999888')).toBe('https://www.airbnb.fr/rooms/999888')
    expect(lireLien('https://fr.airbnb.ca/rooms/12345')).toBe('https://www.airbnb.fr/rooms/12345')
    for (const x of ['https://evil.com/airbnb.fr/rooms/12345', 'https://airbnb.fr/s/Paris', 'javascript:alert(1)', '', null]) expect(lireLien(x)).toBeNull()
  })
  it('fériés, 5 jours ouvrés et 14 jours', () => {
    expect(feries(2027).has('2027-03-29')).toBe(true) // lundi de Pâques
    expect(feries(2027).has('2027-05-06')).toBe(true) // Ascension
    expect(limiteLivraison('2026-12-28T10:00:00Z')).toBe('2027-01-05') // 1er janvier et week-end sautés
    expect(limiteRetractation('2027-01-05T10:00:00Z')).toBe('2027-01-19')
    expect(limiteRetractation('2027-01-09T10:00:00Z')).toBe('2027-01-25') // le 23 est un samedi
    expect(limiteRetractation('2027-01-04T23:30:00Z')).toBe('2027-01-19') // déjà le 5 à Paris
    const r = { paye_at: '2027-01-05T10:00:00Z', retractation_at: null, statut: 'livree' }
    expect(peutRenoncer(r, new Date('2027-01-19T22:00:00Z'))).toBe(true)
    expect(peutRenoncer(r, new Date('2027-01-19T23:30:00Z'))).toBe(false)
    expect(peutRenoncer({ ...r, statut: 'remboursee' }, new Date('2027-01-06'))).toBe(false)
  })
  it('réponses du client', () => {
    expect(rep()).toMatchObject({ note: 4.62, avis: 3 })
    expect(lireReponses({ ...brutes, equipements: {} })).toMatchObject({ ok: true, r: { equipements: {} } })
    expect(lireReponses(null)).toMatchObject({ ok: false })
  })
  it('brouillon : ce qui bloque est nommé', () => {
    expect(lireBrouillon(null, 4)).toBeNull()
    expect(lireBrouillon(brouillon, 4)!.erreurs).toEqual([])
    expect(lireBrouillon({ ...brouillon, titres: ['x'.repeat(51), 'b', 'c', 'd', 'e'] }, 4)!.erreurs[0]).toMatch(/trop long/)
    expect(lireBrouillon({ ...brouillon, photos: [...brouillon.photos.slice(0, 3), brouillon.photos[0]] }, 4)!.erreurs).toHaveLength(1)
    expect(lireBrouillon({}, 4)!.erreurs.length).toBeGreaterThan(4)
  })
  it('notes : la somme des points mène de l’avant à l’après', () => {
    const n = notes(rep(), photos, brouillon)
    expect(n.apres.score).toBeGreaterThan(n.avant.score)
    expect(CHANGEMENTS.reduce((t, c) => t + n.points[c], n.avant.score)).toBe(n.apres.score)
    expect(n.points.regles).toBe(0)
  })
  it('photo envoyée après la préparation : rangée à la fin, légende à écrire', () => {
    const l = lireBrouillon(brouillon, 5)!
    expect(l.b.photos[4]).toMatchObject({ n: 5, legende: '' }); expect(l.erreurs.join()).toContain('légende')
  })
  it('rien ne part sans tout cocher et sans le mot de Jason', () => {
    const tout = Object.fromEntries(CHANGEMENTS.map(c => [c, true]))
    expect(blocages([], tout, 'Ta première photo montrait la salle de bain.')).toEqual([])
    expect(blocages([], { titre: true }, null)).toHaveLength(2)
  })
})

describe('création d’annonce', () => {
  const eq = Object.fromEntries(EQUIPEMENTS.map(e => [e.id, 'affiche']))
  const base = { logement: { genre: 'Maison', voyageurs: 2 }, lieu: 'À 5 minutes à pied de la gare', couchages: 'Un lit 160', arrivee: 'Boîte à clés', voyageurs: 'Des couples', equipements: eq }
  it('accepte une annonce sans titre et compte tout comme à cocher', () => {
    const l = lireReponses({ ...base, titre: 'ignoré', note: '5', avis: '9' }, true)
    expect(l.ok && [l.r.creation, l.r.titre, l.r.avis, equipementsOublies(l.r).length]).toEqual([true, '', null, EQUIPEMENTS.length])
  })
  it('exige toujours un titre pour une refonte', () => { expect(lireReponses(base).ok).toBe(false) })
})
