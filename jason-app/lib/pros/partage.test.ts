import { describe, it, expect } from 'vitest'
import { DESTINATAIRES, FORMATS_QR, lienPartage, mailtoUrl, messageEmail, messageWhatsapp, signatureHtml, signatureTexte, titrePro, whatsappUrl, type Destinataire } from './partage'
import { sourceOf } from '@/lib/visibility/rules'

const FICHE = 'https://guidhote.fr/annuaires/photographes/marie-dupont-lyon'
const METIERS = ['photographe', 'menage', 'depannage'] as const
const QUI = Object.keys(DESTINATAIRES) as Destinataire[]

describe('partage de la fiche', () => {
  it('chaque canal se reconnaît dans la provenance des visites', () => {
    const kind = (c: Parameters<typeof lienPartage>[1]) => sourceOf({ referrer: null, utm_source: new URL(lienPartage(FICHE, c)).searchParams.get('utm_source'), utm_medium: null }).kind
    expect(kind('whatsapp')).toBe('whatsapp')
    expect(kind('qr')).toBe('qr')
    expect(kind('email')).toBe('e-mail')
    expect(kind('signature')).toBe('e-mail')
  })

  it('écrit un message complet pour chaque métier et destinataire', () => {
    for (const metier of METIERS) for (const a of QUI) for (const ville of ['Lyon', null]) {
      const lien = lienPartage(FICHE, 'whatsapp')
      const w = messageWhatsapp(a, { metier, nom: 'Marie Dupont', ville, lien })
      const e = messageEmail(a, { metier, nom: 'Marie Dupont', ville, lien })
      for (const t of [w, e.corps]) {
        expect(t).toContain(lien)
        expect(t).not.toMatch(/—|\[|undefined|null| ,|\s\./)
      }
      expect(w.startsWith('Bonjour, c’est Marie.')).toBe(true)
      expect(e.corps.endsWith('Bonne journée,\nMarie Dupont')).toBe(true)
      expect(e.objet.length).toBeGreaterThan(5)
    }
  })

  it('reste correct sans nom', () => {
    const q = { metier: 'menage' as const, nom: ' ', ville: null, lien: FICHE }
    expect(messageWhatsapp('hote', q).startsWith('Bonjour ! Je m’occupe du ménage des locations courte durée.')).toBe(true)
    expect(messageEmail('hote', q).corps.endsWith('Bonne journée,')).toBe(true)
    expect(signatureTexte(q)).toBe(`Équipe de ménage\nMa fiche : ${FICHE}`)
  })

  it('ouvre WhatsApp et la messagerie avec le texte entier', () => {
    const t = 'Bonjour & merci\nÀ bientôt'
    expect(new URL(whatsappUrl(t)).searchParams.get('text')).toBe(t)
    expect(decodeURIComponent(mailtoUrl('Objet', t))).toBe('mailto:?subject=Objet&body=Bonjour & merci\r\nÀ bientôt')
  })

  it('échappe le nom dans la signature', () => {
    const h = signatureHtml({ metier: 'photographe', nom: 'A <b> "C"', ville: 'Lyon', lien: FICHE, badgeUrl: 'https://app.guidhote.fr/badge/photographe.png' })
    expect(h).toContain('A &lt;b&gt; &quot;C&quot;')
    expect(h).toContain('Photographe, Lyon')
    expect(h).toContain(`href="${FICHE}"`)
  })

  it('imprime aux bonnes tailles (300 points par pouce)', () => {
    const mm = (px: number) => Math.round((px / 300) * 25.4)
    expect([mm(FORMATS_QR.carte.largeur), mm(FORMATS_QR.carte.hauteur)]).toEqual([85, 55])
    expect([mm(FORMATS_QR.affichette.largeur), mm(FORMATS_QR.affichette.hauteur)]).toEqual([148, 210])
    expect(titrePro('depannage', 'Nice')).toBe('Dépannage et maintenance, Nice')
  })
})
