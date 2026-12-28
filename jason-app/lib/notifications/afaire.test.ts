import { describe, expect, it } from 'vitest'
import { de, eur, quand, todosAdmin, todosHote, todosPro, type ContratAFaire, type DonneesHote, type MessagePret } from './afaire'
import { contractTodos } from '@/lib/contracts/todo'
import { objetMessage } from './objet'

const today = '2026-12-28'
const msg = (o: Partial<MessagePret> = {}): MessagePret => ({
  id: 'airbnb|x|veille-arrivee', moment: 'veille-arrivee', titreMoment: 'Veille', prenom: 'Camille', lieu: 'Le Loft', arrivee: '2026-12-29', depart: '2027-01-02',
  heureArrivee: '16:00', cote: 'arrivee', mail: true, plateforme: null, texte: 'Bonjour Camille', trous: [], ...o,
})
const base: DonneesHote = { today, messages: [], contrats: { aSigner: [], loyerEnAttente: [], cautionALiberer: [], cautionExpiree: [] } as never, relances: new Map(), declarations: [], calendriers: [], menages: [], stripeAFinir: 0 }
const contrat = (o: Partial<ContratAFaire> = {}): ContratAFaire => ({ id: 'c1', statut: 'en_attente', date_arrivee: '2027-01-03', date_depart: '2027-01-06', locataire_prenom: 'Inès', locataire_nom: 'R', locataire_email: 'a@example.com', logement_nom: 'Le Loft', montant_caution: 300, montant_loyer: 420, created_at: '2026-12-20T10:00:00Z', ...o })
const avec = (k: string, l: ContratAFaire[], o: Partial<DonneesHote> = {}) => todosHote({ ...base, contrats: { ...base.contrats, [k]: l }, ...o })

describe('à faire', () => {
  it('petits textes', () => {
    expect(de('Paul')).toBe('de Paul'); expect(de('Inès')).toBe('d’Inès')
    expect(eur(1250)).toBe('1 250 €')
    expect(quand('2026-12-29', today)).toBe('demain')
    expect(quand('2026-12-27', today)).toBe('hier')
    expect(quand('2027-01-01', today)).toBe('vendredi 1er janvier')
    expect(quand('2027-01-20', today)).toBe('le 20 janvier')
  })
  it('rien à faire', () => expect(todosHote(base)).toEqual([]))
  it('un message part au toucher, se copie sans e-mail, se complète s’il manque une info', () => {
    const [a] = todosHote({ ...base, messages: [msg()] })
    expect([a.titre, a.sous, a.bouton, a.mode, a.envoi]).toEqual(['Message d’arrivée pour Camille', 'Arrivée demain à 16 h', 'Envoyer', 'envoi', 'message'])
    const [b] = todosHote({ ...base, messages: [msg({ mail: false, plateforme: 'Airbnb' })] })
    expect([b.bouton, b.mode, b.envoi]).toEqual(['Copier', 'copie', 'copie'])
    const [c] = todosHote({ ...base, messages: [msg({ trous: ['[CODE]'] })] })
    expect([c.bouton, c.mode, c.dests[0].texte]).toEqual(['Compléter', 'ouvrir', null])
  })
  it('arrivée dans 3 jours : annoncée avant une déclaration lointaine, jamais envoyée d’ici', () => {
    const l = todosHote({ ...base, messages: [msg({ arrivee: '2026-12-31', prevu: '2026-12-30', mail: false })], declarations: [{ id: 'd', voyageur_nom: 'Manon', logement_nom: 'Le Loft', deadline_at: '2027-02-22' }] })
    expect(l.map(t => t.kind)).toEqual(['message', 'declaration'])
    expect([l[0].titre, l[0].sous, l[0].mode, l[0].envoi]).toEqual(['Message d’arrivée pour Camille', 'Pas encore envoyé, arrivée jeudi 31 décembre', 'ouvrir', null])
  })
  it('plusieurs messages du même moment : une seule ligne', () => {
    const l = todosHote({ ...base, messages: [msg(), msg({ id: 'b|y|veille-arrivee', prenom: 'Paul', lieu: 'Studio' })] })
    expect(l).toHaveLength(1)
    expect([l[0].titre, l[0].sous, l[0].lieu, l[0].mode]).toEqual(['2 messages d’arrivée', 'Arrivées demain', '2 logements', 'groupe'])
  })
  it('contrat : arrivée proche seulement, caché après une relance, jamais le jour de l’envoi', () => {
    expect(avec('aSigner', [contrat()])[0].titre).toBe('Inès n’a pas signé son contrat')
    expect(avec('aSigner', [contrat({ date_arrivee: '2027-02-20' })])).toEqual([])
    expect(avec('aSigner', [contrat({ created_at: '2026-12-28T08:00:00Z' })])).toEqual([])
    expect(avec('aSigner', [contrat()], { relances: new Map([['contrat:c1', '2026-12-27']]) })).toEqual([])
    expect(avec('aSigner', [contrat()], { relances: new Map([['contrat:c1', '2026-12-25']]) })).toHaveLength(1)
    expect(avec('aSigner', [contrat({ locataire_email: null })])[0].mode).toBe('ouvrir')
  })
  it('caution : une par une, avec confirmation', () => {
    const l = avec('cautionALiberer', [contrat({ date_depart: '2026-12-27' }), contrat({ id: 'c2', locataire_prenom: 'Paul', date_depart: '2026-12-27' })])
    expect(l.map(t => [t.titre, t.mode, t.montant])).toEqual([['Caution d’Inès à libérer', 'argent', '300 €'], ['Caution de Paul à libérer', 'argent', '300 €']])
  })
  it('même contrat dans les vraies listes de Contrats', () => {
    const c = contractTodos([{ ...contrat(), stripe_payment_enabled: false, stripe_payment_status: null, stripe_deposit_status: null }] as never, today)
    expect(todosHote({ ...base, contrats: c as never })).toHaveLength(1)
  })
  it('la panne d’abord, puis l’arrivée, puis le reste', () => {
    const l = todosHote({ ...base, stripeAFinir: 1, messages: [msg()], calendriers: [{ id: 'f', nom: 'Airbnb', logement: 'Le Loft', logementId: 'l1', depuis: '2026-12-26' }],
      menages: [{ id: 'm', date: '2026-12-29', heure: '11:00', logement: 'Studio', sansPersonne: true, fait: false }, { id: 'n', date: today, heure: '11:00', logement: 'Studio', sansPersonne: false, fait: true }] })
    expect(l.map(t => t.kind)).toEqual(['calendrier', 'message', 'menage', 'stripe'])
  })
  it('pro : devis relancé après 5 jours', () => {
    const d = { id: 'd', ref: 'cleaner:d', titre: null, client: 'Paul', mail: true, total: 80 }
    const l = todosPro({ today, now: new Date('2026-12-28T10:00:00Z'), espace: '/dashboard/ma-fiche-menage', demandes: [{ id: 'q', nom: null, created_at: '2026-12-28T08:00:00Z', verrouillee: true }], devis: [{ ...d, envoye: '2026-12-24' }, { ...d, envoye: '2026-12-22' }], menages: [] })
    expect(l.map(t => [t.kind, t.bouton])).toEqual([['demande', 'Voir'], ['devis', 'Relancer']])
  })
  it('admin : une panne isolée n’est pas une alerte', () => {
    const v = { hotesEnPanne: 2, demandes: [], questions: [], mails: 0, aValider: 0 }
    expect(todosAdmin(v)).toEqual([])
    expect(todosAdmin({ ...v, hotesEnPanne: 3, mails: 1 }).map(t => t.titre)).toEqual(['Calendriers en panne chez 3 hôtes', '1 e-mail à qui répondre'])
  })
  it('objet de l’e-mail', () => {
    expect(objetMessage({ moment: 'veille-arrivee', lieu: 'Le Loft', titreMoment: 'x' })).toBe('Informations d’arrivée : Le Loft')
    expect(objetMessage({ moment: 'arrivee', lieu: 'Le Loft', titreMoment: 'x' })).toBe('Tout va bien ?')
  })
})
