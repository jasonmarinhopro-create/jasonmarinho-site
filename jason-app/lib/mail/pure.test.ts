import { describe, expect, it } from 'vitest'
import { accountSlots, defaultFrom, humanSize, isAutomated, isBounceFrom, lignesTri, mailAccounts, parseRecipients, plainToHtml, quoteText, replySubject } from './pure'

describe('mailAccounts', () => {
  it('ne branche que les boîtes dont le mot de passe est présent', () => {
    expect(mailAccounts({})).toEqual([])
    const a = mailAccounts({ MAIL_GUIDHOTE_PASS: 'x\n', OUTREACH_SMTP_HOST: 'smtp.hostinger.com', OUTREACH_SMTP_USER: 'contact@jasonmarinho.com', OUTREACH_SMTP_PASS: 'y' })
    expect(a.map(x => x.id)).toEqual(['guidhote', 'contact_jm'])
    expect(a[0]).toMatchObject({ email: 'contact@guidhote.fr', imapHost: 'imap.mail.ovh.net', smtpHost: 'smtp.mail.ovh.net', pass: 'x' })
    expect(a[1]).toMatchObject({ imapHost: 'imap.hostinger.com', smtpPort: 465 })
  })
  it('liste toujours les 3 emplacements', () => {
    expect(accountSlots({}).map(s => s.email)).toEqual(['contact@guidhote.fr', 'contact@jasonmarinho.com', 'jason@jasonmarinho.com'])
    // La prospection passe par jason@ : une seule entrée, avec le mot de passe le plus récent
    const env = { OUTREACH_SMTP_HOST: 'smtp.hostinger.com', OUTREACH_SMTP_USER: 'Jason@jasonmarinho.com', OUTREACH_SMTP_PASS: 'ancien', MAIL_JASON_PASS: 'nouveau' }
    expect(accountSlots(env).map(s => s.email)).toEqual(['contact@guidhote.fr', 'jason@jasonmarinho.com'])
    expect(mailAccounts(env).map(a => [a.id, a.pass])).toEqual([['contact_jm', 'nouveau']])
  })
})

describe('isAutomated', () => {
  it('reconnaît lettres, alertes et rebonds', () => {
    expect(isAutomated({ from: 'news@site.fr', listUnsubscribe: true })).toBe(true)
    expect(isAutomated({ from: 'no-reply@google.com' })).toBe(true)
    expect(isAutomated({ from: 'notifications@github.com' })).toBe(true)
    expect(isAutomated({ from: 'MAILER-DAEMON@mx.fr' })).toBe(true)
    expect(isAutomated({ from: 'x@y.fr', autoSubmitted: 'auto-replied' })).toBe(true)
    expect(isAutomated({ from: 'x@y.fr', autoSubmitted: 'no' })).toBe(false)
    expect(isAutomated({ from: 'camille@studio.fr' })).toBe(false)
    expect(isBounceFrom('postmaster@ovh.net')).toBe(true)
  })
})

describe('réponses', () => {
  it('objet sans empiler', () => {
    expect(replySubject('Re: RE: Photos', 'reply')).toBe('Re: Photos')
    expect(replySubject('Fwd: Photos', 'forward')).toBe('Tr: Photos')
    expect(replySubject('', 'reply')).toBe('Re: (sans objet)')
  })
  it('citation', () => {
    const q = quoteText('Bonjour\nMerci', 'Camille', '2026-12-22T09:42:00Z')
    expect(q).toContain('Camille a écrit :')
    expect(q).toContain('> Bonjour\n> Merci')
    expect(quoteText('a', 'X', null)).toBe('X a écrit :\n> a')
  })
  it('destinataires', () => {
    expect(parseRecipients('A@b.fr, "Camille" <c@d.com>; bad, a@b.fr')).toEqual(['a@b.fr', 'c@d.com'])
  })
  it('boîte d\'envoi par défaut', () => {
    expect(defaultFrom('jason_jm', ['guidhote', 'jason_jm'])).toBe('jason_jm')
    expect(defaultFrom('jason_jm', ['guidhote'])).toBe('guidhote')
    expect(defaultFrom(null, [])).toBeNull()
  })
  it('HTML échappé', () => {
    expect(plainToHtml('<b>x</b>\nhttps://guidhote.fr')).toContain('&lt;b&gt;x&lt;/b&gt;<br><a href="https://guidhote.fr">')
  })
})

describe('tri', () => {
  it('tailles', () => {
    expect(humanSize(340 * 1024)).toBe('340 Ko')
    expect(humanSize(2.1 * 1024 * 1024)).toBe('2,1 Mo')
  })
  it('lignes vides retirées', () => {
    expect(lignesTri({ automatiques: { n: 3, octets: 10 }, rebonds: { n: 0, octets: 0 }, gros: { n: 1, octets: 20 } }).map(l => l.cle)).toEqual(['automatiques', 'gros'])
  })
})
