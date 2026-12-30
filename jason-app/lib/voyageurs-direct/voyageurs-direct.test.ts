import { describe, expect, it } from 'vitest'
import { duAuCourt, glisser, ilYA, joursAffiches, lundiDe, moment, nuitsPrises, periodesLibres, propositionDans, propositionDuMoment, toucher } from './nuits'
import { libelleStyles, lienPropre, message, messageAncien, morceaux, villeDeLAdresse, venuEn, type LogementMessage } from './message'
import { enRegion, groupeEntreHotes, groupesPour, lieuxDe, nomPropre, peutPublier } from './groupes'
import { anciensAInviter, planSemaine, provenance, type ActionFaite, type VoyageurLu } from './plan'
import { cleanReglages, pointsDe, restants, typeDepart } from './google'

const T = '2026-12-30' // mercredi

describe('nuits', () => {
  it('affiche quatre semaines depuis le lundi', () => {
    expect(lundiDe(T)).toBe('2026-12-28')
    expect(lundiDe('2026-12-27')).toBe('2026-12-21')
    expect(joursAffiches(T)).toHaveLength(28)
  })
  it('trouve les suites libres à partir de demain, jour du départ libre', () => {
    const p = nuitsPrises([{ arrivee: '2026-12-20', depart: '2027-01-08' }, { arrivee: '2027-01-11', depart: '2027-01-30' }], T)
    expect(periodesLibres(p, T)).toEqual([{ du: '2027-01-08', au: '2027-01-11' }])
    expect(propositionDuMoment(p, T)).toEqual({ du: '2027-01-08', au: '2027-01-11' })
    // Même dans une suite courte : l'arrivée, puis le départ (le jour du départ peut être déjà loué)
    expect(toucher('2027-01-09', null, p, T)).toEqual({ arrivee: '2027-01-09', sel: null })
    expect(toucher('2027-01-11', '2027-01-09', p, T).sel).toEqual({ du: '2027-01-09', au: '2027-01-11' })
    expect(toucher('2027-01-12', null, p, T).sel).toBeNull()
  })
  it('sur une longue suite, propose le week-end puis laisse choisir arrivée et départ', () => {
    expect(propositionDans({ du: '2026-12-31', au: '2027-01-25' })).toEqual({ du: '2027-01-01', au: '2027-01-04' })
    const a = toucher('2027-01-05', null, [], T)
    expect(a).toEqual({ arrivee: '2027-01-05', sel: null })
    expect(toucher('2027-01-07', a.arrivee, [], T).sel).toEqual({ du: '2027-01-05', au: '2027-01-07' })
    // Départ avant l'arrivée : on recommence
    expect(toucher('2027-01-02', a.arrivee, [], T)).toEqual({ arrivee: '2027-01-02', sel: null })
    // Ce soir et le passé ne se choisissent pas
    expect(toucher(T, null, [], T)).toEqual({ arrivee: null, sel: null })
  })
  it('une nuit isolée se prend en une fois', () => {
    const p = nuitsPrises([{ arrivee: '2026-12-20', depart: '2027-01-08' }, { arrivee: '2027-01-09', depart: '2027-01-30' }], T)
    expect(toucher('2027-01-08', null, p, T).sel).toEqual({ du: '2027-01-08', au: '2027-01-09' })
  })
  it('glisse d’un jour à l’autre, sans passer sur une nuit prise', () => {
    const p = nuitsPrises([{ arrivee: '2027-01-12', depart: '2027-01-15' }], T)
    expect(glisser('2027-01-07', '2027-01-10', p, T)).toEqual({ du: '2027-01-07', au: '2027-01-10' })
    expect(glisser('2027-01-10', '2027-01-07', p, T)).toEqual({ du: '2027-01-07', au: '2027-01-10' })
    expect(glisser('2027-01-10', '2027-01-20', p, T)).toEqual({ du: '2027-01-10', au: '2027-01-12' })
    expect(glisser('2027-01-16', '2027-01-05', p, T)).toEqual({ du: '2027-01-15', au: '2027-01-16' })
    expect(glisser('2027-01-07', '2027-01-07', p, T)).toBeNull()
    expect(glisser('2027-01-13', '2027-01-16', p, T)).toBeNull()
  })
  it('rien de libre : rien à proposer', () => {
    expect(propositionDuMoment(nuitsPrises([{ arrivee: '2026-12-01', depart: '2027-03-01' }], T), T)).toBeNull()
  })
  it('écrit les dates', () => {
    expect(duAuCourt({ du: '2027-01-08', au: '2027-01-11' })).toBe('du 8 au 11 janvier')
    expect(duAuCourt({ du: '2026-12-30', au: '2027-01-01' }, true)).toBe('du mercredi 30 décembre au vendredi 1er janvier')
    expect(moment({ du: '2027-01-08', au: '2027-01-11' })).toBe('weekend')
    expect(moment({ du: '2027-01-04', au: '2027-01-07' })).toBe('semaine')
    expect(ilYA('2026-12-24', T)).toBe('il y a 6 jours')
  })
})

const L: LogementMessage = { nom: 'Gîte des Tilleuls', type: 'gite', ville: 'Beaune', capacite: 4, chambres: 2, equipements: ['tv', 'jardin', 'cheminee'], prixDirect: 95, lien: 'https://driing.co/x', numero: '21054000123AB' }
const N = { du: '2027-01-08', au: '2027-01-11' }
describe('message', () => {
  it('reprend la fiche, sans rien inventer', () => {
    expect(message(L, N, 0, 'particulier')).toBe('Bonjour,\n\nMon gîte à Beaune est libre du vendredi 8 au lundi 11 janvier, soit 3 nuits.\n\nJusqu’à 4 personnes, avec 2 chambres, une cheminée et un jardin. 95 € la nuit.\n\nPhotos et réservation en direct : https://driing.co/x\n\nAnnonce d’un particulier. Enregistrement n° 21054000123AB')
    expect(message({ nom: '', type: null, ville: null, capacite: null, chambres: null, equipements: [], prixDirect: null, lien: null, numero: null }, N, 0, null)).toBe('Bonjour,\n\nMon logement est libre du vendredi 8 au lundi 11 janvier, soit 3 nuits.\n\nPour réserver, écrivez-moi en message privé.')
  })
  it('change de texte selon le style, garde les dates', () => {
    const t = [0, 1, 2].map(s => message(L, N, s as 0 | 1 | 2, null))
    expect(new Set(t).size).toBe(3)
    for (const x of t) expect(x).toContain('du vendredi 8 au lundi 11 janvier')
    expect(libelleStyles(N)[2]).toBe('Week-end')
    expect(morceaux(L, null, 0, null).filter(x => x.cle)).toHaveLength(2)
    expect(t.join('')).not.toMatch(/—/)
  })
  it('lit la ville de l’adresse', () => {
    expect(villeDeLAdresse('5 rue du Port, 62610 ARDRES')).toBe('Ardres')
    expect(villeDeLAdresse('32 Le bourg 14570 Clécy')).toBe('Clécy')
    expect(villeDeLAdresse('196 rue du moulin vert')).toBeNull()
  })
  it('écrit à un ancien voyageur, avec le droit de refuser', () => {
    const m = messageAncien('Claire', { logement: 'Gîte des Tilleuls', depart: '2026-01-12' }, L, N, T)
    expect(m).toContain('(Gîte des Tilleuls) en janvier dernier. Le logement est libre du vendredi 8')
    expect(m).toContain('Si vous préférez que je ne vous écrive plus')
    expect(venuEn('2024-08-03', T)).toBe('en août 2024')
  })
  it('refuse une plateforme comme lien de réservation', () => {
    expect(lienPropre('driing.co/mon-gite')).toEqual({ lien: 'https://driing.co/mon-gite', driing: true })
    expect(lienPropre('https://www.airbnb.fr/rooms/1')).toHaveProperty('erreur')
    expect(lienPropre('mon gite')).toHaveProperty('erreur')
    expect(lienPropre('javascript:alert(1)')).toHaveProperty('erreur')
  })
})

const g = (id: string, tag: string | null, members_count = 0) => ({ id, name: id, tag, members_count })
describe('groupes', () => {
  it('trouve la région par le code postal, pas par le numéro de rue', () => {
    expect(lieuxDe('13 rue de la Paix, 21200 Beaune')).toEqual(['Bourgogne'])
    expect(lieuxDe('97410 Saint-Pierre')).toEqual(['Réunion'])
    expect(lieuxDe('75 chemin vert')).toEqual([])
    expect(lieuxDe('1 rue du Port, 62600 Berck')).toEqual(['Hauts-de-France', 'Plage'])
    expect(enRegion(lieuxDe('62600 Berck'))).toBe('dans les Hauts-de-France')
  })
  it('écarte les groupes entre hôtes et les autres régions, met la région en tête', () => {
    expect(groupeEntreHotes({ tag: 'Hôtes LCD' })).toBe(true)
    expect(groupeEntreHotes({ tag: 'Conciergeries , Hôtes LCD' })).toBe(true)
    expect(groupeEntreHotes({ tag: 'Voyageurs, Hôtes LCD' })).toBe(false)
    const l = [g('corse', 'Corse, Plage', 9e4), g('national', 'Voyageurs, Hôtes LCD', 5e4), g('bourgogne', 'Bourgogne, Gîtes, Airbnb', 4000), g('chiens', 'Animaux', 1e4), g('entraide', 'Hôtes LCD')]
    expect(groupesPour(l, { lieux: ['Bourgogne'], type: 'gite', animaux: false }).map(x => x.id)).toEqual(['bourgogne', 'national'])
    expect(groupesPour(l, { lieux: [], type: null, animaux: true }).map(x => x.id)).toEqual(['chiens', 'national'])
  })
  it('nettoie les noms et laisse respirer une semaine', () => {
    expect(nomPropre('🐶😻 Cherche ♥ Locations ⛰️ 24')).toBe('Cherche Locations 24')
    expect(peutPublier('2026-12-24', T)).toBe(false)
    expect(peutPublier('2026-12-23', T)).toBe(true)
  })
})

const v = (o: Partial<VoyageurLu>): VoyageurLu => ({ id: 'a', prenom: 'Claire', nom: 'D', source: 'direct', email: 'x', telephone: null, suivi: null, sejours: [{ id: 's', logement: 'G', date_arrivee: '2026-01-09', date_depart: '2026-01-12', contrat_plateforme: null }], ...o })
describe('plan', () => {
  it('ne propose que des voyageurs venus en direct', () => {
    expect(anciensAInviter([v({}), v({ id: 'b', source: 'airbnb' }), v({ id: 'c', source: null }), v({ id: 'd', bloque: true }), v({ id: 'e', suivi: { jamais: true } }), v({ id: 'f', suivi: { invite_le: '2026-12-01' } })], T).map(x => x.id)).toEqual(['a'])
    const venuParAirbnb = v({ sejours: [{ id: 's', logement: 'G', date_arrivee: '2026-01-09', date_depart: '2026-01-12', contrat_plateforme: 'airbnb' }] })
    expect(anciensAInviter([venuParAirbnb], T)).toEqual([])
    // Un séjour à venir : pas de relance
    expect(anciensAInviter([v({ sejours: [...v({}).sejours, { id: 'n', logement: 'G', date_arrivee: '2027-02-01', date_depart: '2027-02-03', contrat_plateforme: null }] })], T)).toEqual([])
  })
  const a = (groupId: string, jour: string): ActionFaite => ({ type: 'groupe', groupId, voyageurId: null, logementId: null, du: null, au: null, jour })
  const base = { anciens: [{ id: 'claire' }], rejoints: ['g1', 'g2', 'g3'], proposes: ['g4'], today: T, premierPas: false }
  it('trois choses au plus, groupes reposés', () => {
    expect(planSemaine({ ...base, actions: [] }).map(e => e.cle)).toEqual(['groupe:g1', 'groupe:g2', 'voyageur:claire'])
    expect(planSemaine({ ...base, actions: [a('g1', '2026-12-29'), a('g2', '2026-12-25')] }).map(e => [e.cle, e.fait])).toEqual([['groupe:g1', true], ['groupe:g3', false], ['voyageur:claire', false]])
    expect(planSemaine({ ...base, actions: [], premierPas: true }).map(e => e.cle)).toEqual(['groupe:g1'])
    expect(planSemaine({ ...base, actions: [a('g1', T)], premierPas: true })).toHaveLength(1)
  })
  it('compte comment les voyageurs directs ont trouvé, et ne demande qu’une fois', () => {
    const s = (id: string, o = {}) => ({ id, prenom: id, source: 'direct', plateforme: null, trouve: null, cree: '2026-12-20', ...o })
    const r = provenance([s('Marc'), s('Ana', { trouve: 'groupe' }), s('Bo', { source: 'recommandation' }), s('Cy', { plateforme: 'airbnb' }), s('Di', { trouve: 'inconnu' }), s('Vieux', { cree: '2026-01-01' })], T)
    expect(r.question).toEqual({ id: 'Marc', prenom: 'Marc' })
    expect(r.barres.map(b => [b.v, b.n])).toEqual([['groupe', 1], ['bouche', 1]])
  })
})

describe('google', () => {
  it('prépare la réponse et les points', () => {
    expect(typeDepart(['chambres-hotes'])).toBe('chambre')
    expect(typeDepart(['gite', 'chambres-hotes'])).toBe('entier')
    expect(typeDepart([])).toBe('entier')
    const c = [{ section: 'identite', perte: 10, titre: 'Choisis une catégorie d’hébergement', texte: 'x' }, { section: 'photos', perte: 6, titre: 'Ajoute des photos', texte: 'y', lien: { href: '/trouver-un-pro', label: 'z' } }]
    expect(pointsDe(c, 'chambre')).toHaveLength(2)
    expect(pointsDe(c, 'agence')).toEqual([{ titre: 'Ajoute des photos', texte: 'y', lien: { href: 'https://guidhote.fr/trouver-un-pro', label: 'z' } }])
  })
  it('nettoie les réglages', () => {
    const r = cleanReglages({ mp: ['a', 3], statut: 'autre', google_type: 'chambre', x: 1, fiche: { nom: 'G', url: 'u', le: T, faits: ['A'], points: [{ titre: 'A', texte: 'a' }, { titre: 'B', texte: 'b', lien: { href: 'javascript:1', label: 'c' } }] } })
    expect(r).toEqual({ mp: ['a'], google_type: 'chambre', fiche: { nom: 'G', url: 'u', le: T, faits: ['A'], points: [{ titre: 'A', texte: 'a' }, { titre: 'B', texte: 'b' }] } })
    expect(restants(r.fiche!).map(p => p.titre)).toEqual(['B'])
  })
})
