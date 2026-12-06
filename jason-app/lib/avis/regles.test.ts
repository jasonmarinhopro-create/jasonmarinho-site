import { describe, it, expect } from 'vitest'
import { etapeAvis, dateDemandeAvis, lienAvis, lireLienAvis, auteurAffiche, cleanAvis, cleanReponse, resumeAvis, demandeAvisEmail, nouvelAvisProEmail, MENTION_AVIS } from './regles'

const M = '33333333-3333-4333-8333-333333333333'
const mer = { id: M, confirmed_at: '2026-12-01T10:00:00Z', date_mission: null, avis_demande_at: null, avis_relance_at: null, hote_email: 'h@x.fr' }
const t = (iso: string) => new Date(iso)

describe('calendrier des demandes d’avis', () => {
  it('7 jours après la confirmation sans date de mission', () => {
    expect(etapeAvis(mer, false, t('2026-12-08T09:00:00Z'))).toBe(null)
    expect(etapeAvis(mer, false, t('2026-12-08T10:00:00Z'))).toBe('demande')
  })
  it('2 jours après la mission si elle est connue', () => {
    const m = { ...mer, date_mission: '2026-12-20' }
    expect(dateDemandeAvis(m).toISOString()).toBe('2026-12-22T09:00:00.000Z')
    expect(etapeAvis(m, false, t('2026-12-21T12:00:00Z'))).toBe(null)
    expect(etapeAvis(m, false, t('2026-12-22T09:00:00Z'))).toBe('demande')
  })
  it('une seule relance, 5 jours après, jamais si l’avis est déjà là', () => {
    const m = { ...mer, avis_demande_at: '2026-12-08T10:00:00Z' }
    expect(etapeAvis(m, false, t('2026-12-12T10:00:00Z'))).toBe(null)
    expect(etapeAvis(m, false, t('2026-12-13T10:00:00Z'))).toBe('relance')
    expect(etapeAvis({ ...m, avis_relance_at: '2026-12-13T10:00:00Z' }, false, t('2026-12-30T10:00:00Z'))).toBe(null)
    expect(etapeAvis(m, true, t('2026-12-13T10:00:00Z'))).toBe(null)
    expect(etapeAvis({ ...mer, hote_email: null }, false, t('2026-12-30T10:00:00Z'))).toBe(null)
  })
})

describe('lien de l’avis', () => {
  it('ne vaut que pour sa mise en relation et expire', () => {
    const now = t('2026-12-08T10:00:00Z')
    const tok = lienAvis(M, 's', now)
    expect(lireLienAvis(tok, 's', now)).toEqual({ ok: true, miseEnRelationId: M })
    expect(lireLienAvis(tok.replace('3333', '4444'), 's', now).ok).toBe(false)
    expect(lireLienAvis(tok, 's', t('2027-02-08T10:00:00Z'))).toEqual({ ok: false, raison: 'expire' })
  })
})

describe('textes', () => {
  it('auteur : prénom et initiale', () => {
    expect(auteurAffiche('marie dupont')).toBe('Marie D.')
    expect(auteurAffiche('Jean-Luc')).toBe('Jean-luc')
    expect(auteurAffiche('')).toBe('Un hôte')
    expect(auteurAffiche('Léa  Évrard Martin')).toBe('Léa É.')
  })
  it('note de 1 à 5, commentaire facultatif', () => {
    expect(cleanAvis(0, '')).toHaveProperty('error')
    expect(cleanAvis('6', '')).toHaveProperty('error')
    expect(cleanAvis('4', '  ')).toEqual({ note: 4, commentaire: null })
    expect(cleanAvis(5, 'x'.repeat(2000))).toEqual({ note: 5, commentaire: 'x'.repeat(1500) })
    expect(cleanReponse(' ')).toHaveProperty('error')
  })
  it('moyenne au dixième', () => {
    expect(resumeAvis([])).toBe(null)
    expect(resumeAvis([5, 4, 4])).toEqual({ moyenne: 4.3, nombre: 3 })
  })
  it('e-mails : mention, désinscription, sans tiret cadratin', () => {
    const a = demandeAvisEmail({ hoteNom: 'marie dupont', proNom: 'Alex', proKind: 'photographer', ville: 'Lyon', lien: 'https://app/avis/t?e=1', relance: false, desinscriptionUrl: 'https://d' })
    expect(a.html).toContain(MENTION_AVIS)
    expect(a.html).toContain('note=5')
    expect(a.html).toContain('https://d')
    const b = nouvelAvisProEmail({ proPrenom: 'Alex', note: 4, commentaire: 'Top <script>', auteur: 'Marie D.', espaceUrl: 'https://e' })
    expect(b.html).toContain('Top &lt;script&gt;')
    for (const m of [a, b]) expect(m.html + m.text + m.subject).not.toMatch(/—/)
  })
})
