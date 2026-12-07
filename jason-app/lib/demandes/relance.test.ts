import { describe, it, expect } from 'vitest'
import { relanceDue, lienRelance, lireLienRelance, relanceHoteEmail, statsRelances, prosDeLaDemande } from './relance'

const S = 'secret'
const D = '11111111-1111-4111-8111-111111111111'
const P = '22222222-2222-4222-8222-222222222222'
const base = { status: 'envoyee', created_at: '2026-12-01T10:00:00Z', sent_to: [{ id: P }, { id: P }] }
const t = (iso: string) => new Date(iso)

describe('relance de l’hôte', () => {
  it('part 48 h après, une seule fois', () => {
    expect(relanceDue(base, t('2026-12-03T09:00:00Z'))).toBe(false)
    expect(relanceDue(base, t('2026-12-03T10:00:00Z'))).toBe(true)
    expect(relanceDue({ ...base, relance_hote_at: '2026-12-03T10:00:00Z' }, t('2026-12-04T10:00:00Z'))).toBe(false)
  })
  it('rien si l’hôte a répondu, fermé sa demande, ou si aucun pro ne l’a reçue', () => {
    const now = t('2026-12-03T12:00:00Z')
    expect(relanceDue({ ...base, hote_reponse: 'trouve' }, now)).toBe(false)
    expect(relanceDue({ ...base, host_closed_at: '2026-12-02T00:00:00Z' }, now)).toBe(false)
    expect(relanceDue({ ...base, status: 'close' }, now)).toBe(false)
    expect(relanceDue({ ...base, status: 'sans_pro', sent_to: [] }, now)).toBe(false)
  })
  it('pas de relance pour une demande de plus de 7 jours', () => {
    expect(relanceDue(base, t('2026-12-09T11:00:00Z'))).toBe(false)
  })
  it('pros sans doublon', () => { expect(prosDeLaDemande(base)).toEqual([P]) })
})

describe('liens de la relance', () => {
  const now = t('2026-12-03T10:00:00Z')
  it('valent pour la bonne demande, la bonne réponse, le bon pro', () => {
    expect(lireLienRelance(lienRelance(D, 'trouve', P, S, now), S, now)).toEqual({ ok: true, demandeId: D, reponse: 'trouve', proId: P })
    expect(lireLienRelance(lienRelance(D, 'pas_encore', null, S, now), S, now)).toEqual({ ok: true, demandeId: D, reponse: 'pas_encore', proId: null })
  })
  it('un lien modifié ne marche pas (autre demande, autre pro)', () => {
    const tok = lienRelance(D, 'trouve', P, S, now)
    expect(lireLienRelance(tok.replace(D, P), S, now).ok).toBe(false)
    expect(lireLienRelance(tok.replace(P, D), S, now).ok).toBe(false)
    expect(lireLienRelance(tok.replace('trouve', 'plus_besoin'), S, now).ok).toBe(false)
  })
  it('expire au bout de 30 jours', () => {
    const tok = lienRelance(D, 'plus_besoin', null, S, now)
    expect(lireLienRelance(tok, S, t('2027-01-03T11:00:00Z'))).toEqual({ ok: false, raison: 'expire' })
  })
  it('« trouvé » sans pro est refusé', () => {
    expect(() => lienRelance(D, 'trouve', null, S, now)).not.toThrow()
    expect(lireLienRelance(lienRelance(D, 'trouve', null, S, now), S, now).ok).toBe(false)
  })
})

describe('e-mail de relance', () => {
  it('un bouton par pro, les deux autres réponses, la désinscription, sans tiret cadratin', () => {
    const m = relanceHoteEmail({ nom: 'marie dupont', metier: 'photographe', ville: 'Lyon', pros: [{ nom: 'Alex', url: null, lien: 'https://x/a' }, { nom: 'Sam <b>', url: null, lien: 'https://x/b' }], pasEncoreUrl: 'https://x/p', plusBesoinUrl: 'https://x/n', desinscriptionUrl: 'https://x/d' })
    expect(m.subject).toBe('As-tu trouvé ton photographe à Lyon ?')
    expect(m.text).toContain('Oui, avec Alex : https://x/a')
    expect(m.html).toContain('Sam &lt;b&gt;')
    expect(m.html).toContain('Ne plus recevoir ces e-mails')
    expect(m.html + m.text).not.toMatch(/—/)
  })
})

describe('statistiques', () => {
  it('taux de réponse et de réussite par ville', () => {
    const rows = [
      { metier: 'photographe', ville: 'Lyon', relance_hote_at: 'x', hote_reponse: 'trouve' },
      { metier: 'photographe', ville: 'Lyon', relance_hote_at: 'x', hote_reponse: 'pas_encore' },
      { metier: 'menage', ville: 'Lyon', relance_hote_at: 'x', hote_reponse: null },
      { metier: 'menage', ville: 'Nice', relance_hote_at: null, hote_reponse: null },
    ]
    const s = statsRelances(rows, r => r.ville)
    expect(s).toEqual([{ cle: 'Lyon', relancees: 3, reponses: 2, trouves: 1, tauxReponse: 67, tauxReussite: 33 }])
  })
})
