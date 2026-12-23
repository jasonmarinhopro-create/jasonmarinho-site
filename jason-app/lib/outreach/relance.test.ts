import { describe, it, expect } from 'vitest'
import { etatEchange, proposerRappel, sensReponse, proposerRelance, lienGmail, propositionEcrite } from './relance'

describe('sensReponse', () => {
  it.each([
    ['Bonjour, quel est le prix ?', 'prix'],
    ['Combien ça coûte par an', 'prix'],
    ['Non merci, pas intéressé', 'non'],
    ['Recontactez-moi en janvier svp', 'plus_tard'],
    ['Comment ça marche exactement ?', 'question'],
    ['Oui pourquoi pas', 'oui'],
    ['Bien reçu', 'inconnu'],
    ["Bonsoir, ca ne m intresse pas", 'non'],
    ["On a pas forcément besoin de ça", 'non'],
    ["Votre annuaire ne m'intéresse pas", 'non'],
    ["Merci d'arrêter de m'écrire", 'stop'],
    ['', 'inconnu'],
  ])('%s', (t, sens) => { expect(sensReponse(t)).toBe(sens) })
})

describe('proposerRelance', () => {
  const base = { prenom: 'Marie', audience: 'photographe' as const, ville: 'Lyon', objet: 'Vos photos à Lyon', joursDepuisReponse: 2 }
  it('répond au prix avec l’offre vérifiée, au vouvoiement, dans le même fil', () => {
    const r = proposerRelance({ ...base, texteReponse: 'Quel tarif ?' })
    expect(r.sens).toBe('prix')
    expect(r.objet).toBe('Re: Vos photos à Lyon')
    expect(r.texte).toContain('Bonjour Marie,')
    expect(r.texte).toContain('39,98 €')
    expect(r.texte).toContain('/annuaires/photographes/inscription')
    expect(r.texte).not.toMatch(/\btu\b|\bton\b|\bta\b|—|\bnous\b/)
  })
  it('s’excuse du délai après 7 jours, sans prénom connu', () => {
    const r = proposerRelance({ ...base, prenom: null, texteReponse: null, joursDepuisReponse: 20 })
    expect(r.texte.startsWith('Bonjour,')).toBe(true)
    expect(r.texte).toContain('Pardon pour le délai')
    expect(r.sens).toBe('inconnu')
  })
  it('lien du ménage pour le ménage', () => {
    expect(proposerRelance({ ...base, audience: 'menage', texteReponse: 'oui' }).texte).toContain('/annuaires/menage/inscription')
  })
  it('lien Gmail encodé', () => {
    expect(lienGmail('a@b.fr', 'Re: x', 'a b')).toBe('https://mail.google.com/mail/?view=cm&fs=1&to=a%40b.fr&su=Re%3A%20x&body=a%20b')
  })
})

import { replyExcerpt } from './relance'
describe('replyExcerpt', () => {
  it('garde le texte nouveau, sans la citation', () => {
    expect(replyExcerpt('Oui ça m’intéresse\n\n\n\nLe lun. 15 déc. 2026, Jason a écrit :\n> Bonjour')).toBe('Oui ça m’intéresse')
  })
  it('coupe les réponses longues', () => { expect(replyExcerpt('a'.repeat(2000)).length).toBe(1201) })
})

describe('proposerRappel', () => {
  it('court, au vouvoiement, dans le même fil, avec le lien du métier', () => {
    const r = proposerRappel({ prenom: 'Marie', audience: 'photographe', ville: 'Lyon', objet: 'Vos photos à Lyon', joursDepuisMaReponse: 20 })
    expect(r.objet).toBe('Re: Vos photos à Lyon')
    expect(r.texte.startsWith('Bonjour Marie,')).toBe(true)
    expect(r.texte).toContain('quelques semaines')
    expect(r.texte).toContain('/annuaires/photographes/inscription')
    expect(r.texte).not.toMatch(/—|\btu\b|\bnous\b/)
  })
})

describe('etatEchange', () => {
  const now = new Date('2026-12-22T12:00:00Z')
  it('le pro a écrit en dernier : à répondre', () => {
    expect(etatEchange({ replied_at: '2026-12-10T09:00:00Z' }, now)).toBe('a_repondre')
    expect(etatEchange({ last_reply_at: '2026-12-20T09:00:00Z', my_reply_at: '2026-12-15T09:00:00Z' }, now)).toBe('a_repondre')
  })
  it('Jason a répondu : attente, puis rappel à 5 jours, puis sans nouvelles 10 jours après le rappel', () => {
    expect(etatEchange({ last_reply_at: '2026-12-10T09:00:00Z', my_reply_at: '2026-12-20T09:00:00Z' }, now)).toBe('attente')
    expect(etatEchange({ last_reply_at: '2026-12-10T09:00:00Z', my_reply_at: '2026-12-16T09:00:00Z' }, now)).toBe('rappel')
    expect(etatEchange({ last_reply_at: '2026-12-01T09:00:00Z', my_reply_at: '2026-12-05T09:00:00Z', rappel_at: '2026-12-15T09:00:00Z' }, now)).toBe('attente')
    expect(etatEchange({ last_reply_at: '2026-12-01T09:00:00Z', my_reply_at: '2026-12-05T09:00:00Z', rappel_at: '2026-12-10T09:00:00Z' }, now)).toBe('sans_nouvelles')
  })
})

describe('textes proposés', () => {
  const base = { prenom: null, ville: 'Lyon', objet: 'x', joursDepuisReponse: 0 }
  it('jamais de ligne à compléter, et le premier e-mail est rappelé', () => {
    for (const audience of ['photographe', 'menage', 'depannage'] as const) for (const texteReponse of ['', 'Oui', 'Comment ça marche ?', 'Bien reçu', 'Quel prix ?', 'non merci']) {
      expect(proposerRelance({ ...base, audience, texteReponse }).texte).not.toMatch(/[[\]]/)
    }
    expect(proposerRelance({ ...base, audience: 'photographe', texteReponse: 'Bien reçu' }).texte).toContain('refaire leurs photos')
  })
  it('rien à envoyer à qui demande de ne plus écrire', () => {
    expect(proposerRelance({ ...base, audience: 'menage', texteReponse: "Arrêtez de m'écrire" }).texte).toBe('')
  })
})

describe('propositionEcrite', () => {
  const p = { objet: 'Re: x', texte: 'Bonjour', conseil: null, ecrit_le: '2026-12-22T22:00:00.000Z' }
  it('gardée tant que rien n’est arrivé depuis', () => { expect(propositionEcrite(p, '2026-12-22T09:00:00+00:00')?.texte).toBe('Bonjour') })
  it('périmée après un message plus récent, ou mal formée', () => {
    expect(propositionEcrite(p, '2026-12-23T09:00:00Z')).toBeNull()
    expect(propositionEcrite(null, null)).toBeNull()
    expect(propositionEcrite({ texte: 'a' }, null)).toBeNull()
  })
})
