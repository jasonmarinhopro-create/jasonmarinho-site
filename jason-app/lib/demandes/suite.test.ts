import { describe, it, expect } from 'vitest'
import { aClasser, dateClassement, jourTxt, prochainPassage, prosEnCharge, relanceHote2Due, relanceProDue, suiteQG, trierSuite, type DemandeSuite } from './suite'
import { lienSuitePro, lireLienSuitePro, relanceProEmail } from './relance-pro'
import { relanceHoteEmail } from './relance'
import { priseEnMain } from './rules'

// Demande reçue le vendredi 1er janvier 2027 à 10 h (Paris)
const RECU = '2027-01-01T09:00:00Z'
const apres = (j: number, h = 0) => new Date(new Date(RECU).getTime() + (j * 24 + h) * 3_600_000)
const base: DemandeSuite = {
  status: 'envoyee', created_at: RECU, last_round_at: RECU, admin_done_at: null,
  sent_to: [{ id: 'p1', contact_id: 'c1', round: 1, at: RECU }],
}
const rien = new Map<string, string>()
const prise = new Map([['c1', 'repondue']])
const relancee = { ...base, relance_hote_at: apres(2, 1).toISOString() }

describe('e-mails du jour 5', () => {
  it('à l’hôte : après le premier, sans réponse, une seule fois', () => {
    expect(relanceHote2Due(relancee, apres(4, 23))).toBe(false)
    expect(relanceHote2Due(relancee, apres(5, 1))).toBe(true)
    expect(relanceHote2Due(relancee, apres(10))).toBe(false)
    expect(relanceHote2Due(base, apres(5, 1))).toBe(false)
    expect(relanceHote2Due({ ...relancee, hote_reponse: 'pas_encore' }, apres(5, 1))).toBe(false)
    expect(relanceHote2Due({ ...relancee, relance_hote2_at: RECU }, apres(6))).toBe(false)
    expect(relanceHote2Due({ ...relancee, admin_done_at: RECU }, apres(5, 1))).toBe(false)
    expect(relanceHote2Due({ ...relancee, status: 'close' }, apres(5, 1))).toBe(false)
    // Premier e-mail parti en retard : deux jours d'écart au moins
    expect(relanceHote2Due({ ...base, relance_hote_at: apres(4).toISOString() }, apres(5, 1))).toBe(false)
  })
  it('jamais pour une demande d’avant la mise en ligne', () => {
    const vieille = { ...base, created_at: '2026-12-21T09:00:00Z', relance_hote_at: '2026-12-23T09:00:00Z' }
    const now = new Date('2026-12-26T12:00:00Z')
    expect(relanceHote2Due(vieille, now)).toBe(false)
    expect(relanceProDue(vieille, prise, now)).toBe(false)
  })
  it('au pro : seulement s’il a pris la demande et que personne n’a rien dit', () => {
    expect(relanceProDue(base, prise, apres(5, 1))).toBe(true)
    expect(relanceProDue(base, rien, apres(5, 1))).toBe(false)
    expect(relanceProDue(base, new Map([['c1', 'gagnee']]), apres(5, 1))).toBe(false)
    expect(relanceProDue({ ...base, hote_reponse: 'trouve' }, prise, apres(5, 1))).toBe(false)
    expect(relanceProDue({ ...base, relance_pro_at: RECU }, prise, apres(5, 1))).toBe(false)
    expect(prosEnCharge({ sent_to: [{ ...base.sent_to[0], ecarte_at: RECU }] }, prise)).toHaveLength(0)
  })
})

describe('rangement tout seul', () => {
  it('prise en charge : jour 14, et 7 jours après le dernier mouvement', () => {
    expect(aClasser(base, prise, apres(13, 23))).toBe(false)
    expect(aClasser(base, prise, apres(14))).toBe(true)
    const bouge = { ...base, pro_reponse: 'en_cours', pro_reponse_at: apres(10).toISOString() }
    expect(aClasser(bouge, prise, apres(16))).toBe(false)
    expect(aClasser(bouge, prise, apres(17))).toBe(true)
    expect(aClasser({ ...base, rouverte_at: apres(20).toISOString() }, prise, apres(21))).toBe(false)
  })
  it('personne ne l’a prise : jamais rangée toute seule', () => {
    expect(dateClassement(base, rien)).toBeNull()
    expect(aClasser({ ...base, status: 'sans_pro', sent_to: [] }, rien, apres(60))).toBe(false)
  })
  it('Jason attend un pro : 30 jours', () => {
    const d = { ...base, status: 'sans_pro' as const, sent_to: [], admin_attente_at: apres(1).toISOString() }
    expect(aClasser(d, rien, apres(29))).toBe(false)
    expect(aClasser(d, rien, apres(30))).toBe(true)
  })
})

describe('le QG', () => {
  it('sans pro : à Jason, puis en route s’il préfère attendre', () => {
    const d = { ...base, status: 'sans_pro' as const, sent_to: [] }
    expect(suiteQG(d, rien, apres(2))).toMatchObject({ zone: 'toi', etape: 1, peutAttendre: true, texte: 'Aucun pro dans la zone.' })
    expect(suiteQG(d, rien, apres(31)).peutAttendre).toBe(false)
    expect(suiteQG({ ...d, admin_attente_at: RECU }, rien, apres(2))).toMatchObject({ zone: 'route', texte: 'Attend qu’un pro s’inscrive, jusqu’au 31 janvier.' })
    expect(suiteQG({ ...base, status: 'sans_pro' }, rien, apres(5)).texte).toContain('1 pro prévenu')
  })
  it('envoyée : le relais annoncé, puis chez Jason si rien ne bouge', () => {
    expect(suiteQG(base, rien, apres(0, 1))).toMatchObject({ zone: 'route', etape: 2, texte: 'Pas de réponse lundi ? Elle part à d’autres pros.' })
    const manuel = { ...base, sent_to: [{ id: 'p1', contact_id: 'c1', round: 1, manual: true }] }
    expect(suiteQG(manuel, rien, apres(5)).zone).toBe('toi')
  })
  it('prise en charge : e-mail, dernier e-mail, puis rangement', () => {
    expect(suiteQG(base, prise, apres(1))).toMatchObject({ zone: 'route', etape: 3, texte: 'Demain, l’hôte reçoit un e-mail : a-t-il trouvé ?' })
    expect(suiteQG(relancee, prise, apres(4)).texte).toBe('L’hôte n’a pas répondu. Dernier e-mail demain.')
    expect(suiteQG({ ...relancee, relance_hote2_at: apres(5, 1).toISOString() }, prise, apres(9)).texte).toBe('Personne ne répond. Rangée toute seule vendredi.')
    expect(suiteQG({ ...relancee, pro_reponse: 'en_cours', pro_reponse_at: apres(6).toISOString() }, prise, apres(7)).texte).toContain('Le pro dit que ça avance')
  })
  it('finies : la raison', () => {
    expect(suiteQG({ ...base, status: 'close', hote_reponse: 'trouve', host_closed_at: RECU }, prise, apres(3))).toMatchObject({ zone: 'fini', etape: 4, issue: 'trouve' })
    expect(suiteQG({ ...base, status: 'close', hote_reponse: 'plus_besoin', host_closed_at: RECU }, prise, apres(3)).issue).toBe('plus_besoin')
    expect(suiteQG(base, new Map([['c1', 'gagnee']]), apres(3)).issue).toBe('trouve')
    expect(suiteQG({ ...base, classee_at: apres(14).toISOString() }, prise, apres(15)).issue).toBe('sans_nouvelles')
    expect(suiteQG({ ...base, admin_done_at: RECU }, rien, apres(1)).issue).toBe('reglee')
  })
  it('un pro écarté ne compte plus comme prise en main', () => {
    const d = { ...base, sent_to: [{ ...base.sent_to[0], ecarte_at: RECU, relaye_at: RECU }, { id: 'p2', contact_id: 'c2', round: 2, at: apres(6).toISOString() }], last_round_at: apres(6).toISOString() }
    expect(priseEnMain(d, new Map([['c1', 'perdue']]))).toBe(false)
    expect(suiteQG(d, new Map([['c1', 'perdue']]), apres(6, 1))).toMatchObject({ zone: 'route', etape: 2 })
  })
  it('tri : la plus ancienne d’abord chez Jason, la plus récente d’abord une fois finie', () => {
    const l = [2, 1, 3].map(tri => ({ suite: { zone: 'toi' as const, etape: 1 as const, texte: '', tri } }))
    expect(trierSuite(l, 'toi').map(x => x.suite.tri)).toEqual([1, 2, 3])
    expect(trierSuite(l.map(x => ({ suite: { ...x.suite, zone: 'fini' as const } })), 'fini').map(x => x.suite.tri)).toEqual([3, 2, 1])
  })
  it('jours et passages, heure de Paris', () => {
    const now = new Date('2027-01-01T22:30:00Z') // 23 h 30 à Paris
    expect(jourTxt(new Date('2027-01-01T23:30:00Z'), now)).toBe('demain')
    expect(jourTxt(new Date('2027-02-01T10:00:00Z'), now)).toBe('le 1er février')
    expect(prochainPassage(new Date('2027-01-03T09:00:00Z'), now, 7).toISOString()).toBe('2027-01-04T07:00:00.000Z')
  })
})

describe('« Où en es-tu ? »', () => {
  const D = '11111111-1111-4111-8111-111111111111', C = '22222222-2222-4222-8222-222222222222'
  it('lien signé, à la bonne réponse, qui expire', () => {
    const now = new Date(RECU), t = lienSuitePro(D, C, 'non', 'secret-de-test', now)
    expect(lireLienSuitePro(t, 'secret-de-test', now)).toEqual({ ok: true, demandeId: D, contactId: C, reponse: 'non' })
    expect(lireLienSuitePro(t, 'autre-secret', now).ok).toBe(false)
    expect(lireLienSuitePro(t, 'secret-de-test', apres(31)).ok).toBe(false)
  })
  it('e-mails : un clic, désinscription, sans tiret cadratin', () => {
    const m = relanceProEmail({ proNom: 'Léa <b>', hoteNom: 'Paul Martin', ville: 'Lyon', faitUrl: 'https://x/f', enCoursUrl: 'https://x/e', nonUrl: 'https://x/n', desinscriptionUrl: 'https://x/d' })
    for (const u of ['f', 'e', 'n', 'd']) { expect(m.html).toContain(`https://x/${u}`); expect(m.text).toContain(`https://x/${u}`) }
    expect(m.html).not.toContain('Léa <b>')
    expect(m.html + m.text + m.subject).not.toMatch(/—|Martin/)
    const h = relanceHoteEmail({ nom: 'Paul', metier: 'menage', ville: 'Lyon', pros: [{ nom: 'Léa', url: null, lien: 'https://x/l' }], pasEncoreUrl: 'https://x/p', plusBesoinUrl: 'https://x/b', desinscriptionUrl: 'https://x/d', dernier: true } as Parameters<typeof relanceHoteEmail>[0])
    expect(h.subject).toContain('Dernier rappel')
    expect(h.text).toContain('C’est mon dernier e-mail')
  })
})
