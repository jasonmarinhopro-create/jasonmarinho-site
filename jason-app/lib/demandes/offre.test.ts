// Offre des pros (06/12/2026) : qui reçoit la demande en entier, aperçus sans
// coordonnées, relais de 48 h par pro.
import { describe, it, expect } from 'vitest'
import { droitDuPro, peutRepondre, apercuDemande, deblocable, prosARelayer, prochainRelais, prochaineAction, choisirPros, PROS_MAX_PAR_DEMANDE, type DemandeEtat } from './rules'
import { apercuProEmail, proEmail, hoteEmail, NOTE_APERCU_HOTE } from './emails'

describe('droitDuPro', () => {
  it('payants : demande en entier ; gratuit : offerte puis aperçu ; fiche incomplète : rien', () => {
    expect(droitDuPro({ tier: 'fondateur', fiche_complete: true })).toBe('complet')
    expect(droitDuPro({ tier: 'standard', fiche_complete: true })).toBe('complet')
    expect(droitDuPro({ tier: 'gratuit', fiche_complete: true, demande_offerte_at: null })).toBe('offerte')
    expect(droitDuPro({ tier: 'gratuit', fiche_complete: true, demande_offerte_at: '2026-12-01T00:00:00Z' })).toBe('apercu')
    expect(droitDuPro({ tier: 'fondateur', fiche_complete: false })).toBe('aucun')
    expect(droitDuPro({ tier: 'gratuit', fiche_complete: false })).toBe('aucun')
  })
  it('colonnes absentes (migration pas encore passée) : reçoit comme avant', () => {
    expect(droitDuPro({})).toBe('complet')
  })
  it('les 3 plus proches parmi ceux qui peuvent répondre seulement', () => {
    const base = { zone_couverte: null, contacts_count: 0, fiche_complete: true }
    const pros = [
      { id: 'gratuit-utilise', ville: 'Lyon', tier: 'gratuit', demande_offerte_at: '2026-12-01T00:00:00Z', ...base },
      { id: 'gratuit-neuf', ville: 'Lyon', tier: 'gratuit', demande_offerte_at: null, ...base },
      { id: 'fondateur', ville: 'Lyon', tier: 'fondateur', ...base },
      { id: 'standard-loin', ville: 'Villeurbanne', villes_couvertes: ['Lyon'], tier: 'standard', ...base },
    ]
    expect(choisirPros(pros.filter(peutRepondre), 'Lyon', new Set()).map(p => p.id)).toEqual(['gratuit-neuf', 'fondateur', 'standard-loin'])
  })
})

describe('aperçu', () => {
  const d = { metier: 'menage' as const, ville: 'Nantes', logement: 'T2 ou T3', quand: 'Dans le mois', frequence: 'Des ménages réguliers entre deux voyageurs', etablissement: null,
    nom: 'Claire Martin', email: 'claire@example.com', telephone: '06 12 34 56 78', message: 'Code porte 1234', budget: '80 €' }
  it('jamais le nom, l’e-mail, le téléphone, le message ni le budget', () => {
    const a = apercuDemande(d, '2026-12-06T10:00:00Z')
    expect(a).toEqual({ ville: 'Nantes', besoin: 'Des ménages réguliers entre deux voyageurs', type: null, logement: 'T2 ou T3', quand: 'Dans le mois', date: '2026-12-06T10:00:00Z' })
    const mail = apercuProEmail({ metier: 'menage', ville: a.ville, besoin: a.besoin, logement: a.logement, quand: a.quand }, { proPrenom: 'Léa', debloquerUrl: 'https://app.jasonmarinho.com/dashboard/ma-fiche-menage/demandes?debloquer=1' })
    for (const secret of ['Claire', 'claire@example.com', '06 12 34 56 78', '0612345678', 'Code porte', '80 €']) {
      expect(mail.html).not.toContain(secret); expect(mail.text).not.toContain(secret)
    }
    expect(mail.html).toContain('Débloquer la demande')
    expect(mail.html).toContain('79,98 €')
  })
  it('déblocable 30 jours, tant que l’hôte ne l’a pas fermée', () => {
    const now = new Date('2026-12-31T10:00:00Z')
    expect(deblocable('2026-12-06T10:00:00Z', { status: 'envoyee' }, now)).toBe(true)
    expect(deblocable('2026-12-01T09:00:00Z', { status: 'envoyee' }, now)).toBe(false)
    expect(deblocable('2026-12-06T10:00:00Z', { status: 'close' }, now)).toBe(false)
    expect(deblocable('2026-12-06T10:00:00Z', { status: 'elargie', host_closed_at: '2026-12-10T00:00:00Z' }, now)).toBe(false)
  })
  it('e-mails : demande offerte annoncée au pro, aperçus expliqués à l’hôte', () => {
    const full = { ...d, etablissement: null }
    expect(proEmail(full, { proPrenom: 'Léa', manuel: false, adequation: null, filtre: false, demandesUrl: 'x', offerte: true }).html).toContain('C’est ta demande offerte')
    expect(proEmail(full, { proPrenom: 'Léa', manuel: false, adequation: null, filtre: false, demandesUrl: 'x' }).html).not.toContain('demande offerte')
    const h = hoteEmail(full, { pros: [{ nom: 'Éclat', ville: 'Nantes', url: 'u' }], vague: 1, suiviUrl: null, sansProQui: 'x', guideUrl: 'g', partielNote: null, inscriptionUrl: 'i' }).html
    expect(h).toContain('aperçu sans tes coordonnées')
    expect(NOTE_APERCU_HOTE).not.toMatch(/—/)
  })
})

describe('relais de 48 h par pro', () => {
  const now = new Date('2026-12-08T12:00:00Z')
  const d: DemandeEtat = {
    status: 'envoyee', created_at: '2026-12-05T10:00:00Z', last_round_at: '2026-12-07T09:00:00Z',
    sent_to: [
      { id: 'a', contact_id: 'c1', round: 1, at: '2026-12-05T10:00:00Z' },
      { id: 'b', contact_id: 'c2', round: 1, at: '2026-12-05T10:00:00Z', relaye_at: '2026-12-07T09:00:00Z' },
      { id: 'c', contact_id: 'c3', round: 2, at: '2026-12-07T09:00:00Z' },
      { id: 'm', contact_id: 'c4', round: 1, at: '2026-12-05T10:00:00Z', manual: true },
    ],
  }
  it('remplace chaque pro silencieux depuis 48 h, une seule fois, jamais un envoi manuel', () => {
    expect(prosARelayer(d, new Map(), now).map(s => s.id)).toEqual(['a'])
    expect(prochaineAction(d, new Map(), now)).toBe('elargir')
    expect(prosARelayer(d, new Map(), new Date('2026-12-09T10:00:00Z')).map(s => s.id)).toEqual(['a', 'c'])
  })
  it('plus aucun relais dès qu’un pro a pris la demande en main, ou demande fermée', () => {
    expect(prosARelayer(d, new Map([['c3', 'en_cours']]), now)).toEqual([])
    expect(prochaineAction({ ...d, status: 'close' }, new Map(), now)).toBe('rien')
  })
  it('3e vague : plus de relais ; 9 pros au plus par demande', () => {
    expect(prosARelayer({ ...d, sent_to: [{ id: 'z', contact_id: 'cz', round: 3, at: '2026-12-01T00:00:00Z' }] }, new Map(), now)).toEqual([])
    expect(PROS_MAX_PAR_DEMANDE).toBe(9)
  })
  it('date du prochain relais pour le suivi de l’hôte', () => {
    expect(prochainRelais(d, new Map())).toBe('2026-12-07T10:00:00.000Z')
    expect(prochainRelais(d, new Map([['c1', 'repondue']]))).toBeNull()
  })
})
