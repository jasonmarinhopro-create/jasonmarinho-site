import { describe, it, expect } from 'vitest'
import { aRecontacter, duree, lireListe, messageClient, messageReponse, numeroWhatsapp, suivreClients, type CarnetDoc } from './carnet'

const T = '2026-12-23'
const client = (x = {}) => ({ id: 'c1', nom: 'Nadège Roux', email: 'nadege@exemple.fr', telephone: null, ville: null, logement: null, statut: 'client', notes: null, created_at: '2026-12-20T10:00:00Z', ...x })
const doc = (x: Partial<CarnetDoc> = {}): CarnetDoc => ({ id: 'd1', status: 'envoye', number: 'D-1', title: null, total_ttc: 450, client_id: 'c1', client_email: null, client_name: null, issue_date: '2026-12-01', valid_until: '2027-01-01', sent_at: '2026-12-11T10:00:00Z', accepted_at: null, refused_at: null, created_at: '2026-12-01T10:00:00Z', ...x })

describe('histoire d’un client', () => {
  it('additionne les devis acceptés et trie du plus récent au plus ancien', () => {
    const [c] = suivreClients([client()], [doc({ status: 'accepte', accepted_at: '2026-12-04T10:00:00Z' }), doc({ id: 'd2', status: 'accepte', client_id: null, client_email: 'NADEGE@exemple.fr', accepted_at: '2026-03-18T10:00:00Z', total_ttc: 1500.5 }), doc({ id: 'd3', status: 'brouillon' }), doc({ id: 'd4', client_id: 'autre' })],
      [{ id: 'm1', created_at: '2026-12-02T10:00:00Z', contact_email: 'nadege@exemple.fr', message: 'Une quinzaine de photos' }], [{ note: 5, created_at: '2026-12-10T10:00:00Z', email: 'Nadege@exemple.fr' }, { note: 1, created_at: '2026-12-10T10:00:00Z', email: 'autre@exemple.fr' }], T)
    expect(c.montant).toBe(1950.5)
    expect(c.histoire.map(e => e.titre)).toEqual(['Avis reçu, 5 sur 5', 'Devis accepté, 450 €', 'Demande reçue', 'Devis accepté, 1 500,50 €'])
    expect(c.attente).toBeNull()
  })
  it('un client sans e-mail ne prend pas les devis d’un autre', () => {
    const [c] = suivreClients([client({ email: null, nom: 'Paul' })], [doc({ client_id: null, client_email: null, client_name: '' })], [{ id: 'm', created_at: T, contact_email: null, message: null }], [], T)
    expect(c.histoire.map(e => e.type)).toEqual(['ajout'])
  })
})

describe('à recontacter', () => {
  const voir = (c = {}, d: CarnetDoc[] = []) => aRecontacter(suivreClients([client(c)], d, [], [], T), T)
  it('devis sans réponse depuis 7 jours, pas avant, pas s’il est expiré', () => {
    expect(voir({}, [doc()])).toEqual([{ id: 'c1', raison: 'devis', texte: 'Devis sans réponse, 12 jours', doc: 'd1' }])
    expect(voir({}, [doc({ sent_at: '2026-12-18T10:00:00Z' })])).toEqual([])
    expect(voir({}, [doc({ valid_until: '2026-12-20' })])).toEqual([])
  })
  it('prospect oublié, ancien client, et silence après un message', () => {
    expect(voir({ statut: 'prospect', created_at: '2026-12-01T10:00:00Z' })[0].texte).toBe('Prospect, il y a 3 semaines')
    expect(voir({ created_at: '2026-05-10T10:00:00Z' })[0].raison).toBe('ancien')
    expect(voir({ created_at: '2026-05-10T10:00:00Z', recontacte_at: '2026-12-01T10:00:00Z' })).toEqual([])
    expect(voir()).toEqual([])
  })
  it('durées', () => { expect([1, 12, 21, 213, 800].map(duree)).toEqual(['1 jour', '12 jours', '3 semaines', '7 mois', '2 ans']) })
})

describe('messages et numéros', () => {
  it('vouvoie et reprend le logement', () => {
    const m = messageClient('devis', { logement: 'Studio Bellecour' }, 'photographe', 'Marie')
    expect(m).toBe('Bonjour,\n\nAvez-vous pu regarder mon devis pour «\u00a0Studio Bellecour\u00a0» ? Je reste disponible si vous avez une question ou un changement à faire.\n\nMarie')
  })
  it('relance : date, montant et lien du devis', () => {
    const m = messageClient('devis', { logement: null }, 'menage', 'Marie', { lien: 'https://x.fr/doc/1', montant: 450, envoye: '2026-12-11T10:00:00Z' })
    expect(m).toContain('mon devis du 11 décembre (450 €) ?')
    expect(m).toContain('Le devis est ici : https://x.fr/doc/1')
    expect(messageReponse('')).not.toMatch(/\[|undefined/)
  })
  it('numéro WhatsApp', () => {
    expect(numeroWhatsapp('06 12 34 56 78')).toBe('33612345678')
    expect(numeroWhatsapp('+33 (0)6 12 34 56 78')).toBe('33612345678')
    expect(numeroWhatsapp('0041 79 123 45 67')).toBe('41791234567')
    expect(numeroWhatsapp('12345')).toBeNull()
  })
})

describe('liste collée', () => {
  it('lit les lignes dans plusieurs formes', () => {
    expect(lireListe('Nom;Téléphone\n- Karim Benali, 06 12 34 56 78, Caluire\nanne@exemple.fr\tAnne Leroy\tLyon\tT3 Croix-Rousse\n\nLou Martin 07.11.22.33.44')).toEqual([
      { nom: 'Karim Benali', email: '', telephone: '06 12 34 56 78', ville: 'Caluire', logement: '', doublon: false },
      { nom: 'Anne Leroy', email: 'anne@exemple.fr', telephone: '', ville: 'Lyon', logement: 'T3 Croix-Rousse', doublon: false },
      { nom: 'Lou Martin', email: '', telephone: '07.11.22.33.44', ville: '', logement: '', doublon: false },
    ])
  })
  it('repère les doublons, dans le carnet et dans la liste', () => {
    const l = lireListe('Karim, +33 6 12 34 56 78\nLou\nLou', [{ nom: 'K. Benali', email: null, telephone: '0612345678' }])
    expect(l.map(x => x.doublon)).toEqual([true, false, true])
  })
})
