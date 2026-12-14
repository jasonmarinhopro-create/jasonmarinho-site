import { describe, it, expect } from 'vitest'
import {
  addDaysIso, isoWeekday, nextAllowedDay, scheduleStep, afterSend, renderTemplate, guessFirstName,
  replySubject, complianceFooter, textToHtml, signatureToHtml, DEFAULT_SIGNATURE, SIGNATURE_PHOTO_URL, cleanTag, normalizeTag, mergeTags, daysWithoutNews, extractEmails, bestEmail, bouncedAddresses, isBounceSender, isFormalText, emailSiteMatch, siteDomain, classifyReply, replyNewText,
} from './engine'

const WEEK = [1, 2, 3, 4, 5]
const rules = { repeat_after_days: null, max_repeats: 0, then_sequence_id: null, end_stage: null }

describe('dates', () => {
  it('jour de la semaine ISO', () => {
    expect(isoWeekday('2026-09-28')).toBe(1) // lundi
    expect(isoWeekday('2026-10-04')).toBe(7) // dimanche
  })
  it('report au prochain jour ouvré', () => {
    expect(nextAllowedDay('2026-10-03', WEEK)).toBe('2026-10-05') // samedi → lundi
    expect(nextAllowedDay('2026-10-01', WEEK)).toBe('2026-10-01')
  })
  it('J+2 un jeudi tombe le lundi', () => {
    expect(scheduleStep('2026-10-01', 2, WEEK)).toBe('2026-10-05')
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('afterSend', () => {
  it('passe à l\'étape suivante avec son délai', () => {
    expect(afterSend(0, [0, 3, 7], rules, 0, '2026-09-29', WEEK)).toEqual({ kind: 'next', next_step: 1, next_send_on: '2026-10-02' })
  })
  it('termine et enchaîne après la dernière étape', () => {
    expect(afterSend(2, [0, 3, 7], { ...rules, then_sequence_id: 'seq-b', end_stage: 'pas_interesse' }, 0, '2026-09-29', WEEK))
      .toEqual({ kind: 'done', chain_to: 'seq-b', end_stage: 'pas_interesse' })
  })
  it('boucle tant qu\'il reste des tours', () => {
    const r = { ...rules, repeat_after_days: 60, max_repeats: 1 }
    expect(afterSend(1, [0, 4], r, 0, '2026-09-29', WEEK)).toEqual({ kind: 'loop', next_step: 0, next_send_on: '2026-11-30', loop_count: 1 })
    expect(afterSend(1, [0, 4], r, 1, '2026-09-29', WEEK).kind).toBe('done')
  })
})

describe('gabarits', () => {
  it('remplace les variables', () => {
    expect(renderTemplate('Bonjour {prenom}, tu es à {ville} ?', { prenom: 'Marie', ville: 'Lyon' })).toBe('Bonjour Marie, tu es à Lyon ?')
  })
  it('variable vide sans espace orphelin', () => {
    expect(renderTemplate('Bonjour {prenom},\nMerci', { prenom: '' })).toBe('Bonjour,\nMerci')
    expect(renderTemplate('Des hôtes{ à ville} cherchent', {})).toBe('Des hôtes cherchent')
    expect(renderTemplate('Des hôtes{ à ville} cherchent', { ville: 'Nice' })).toBe('Des hôtes à Nice cherchent')
  })
  it('ligne qui commence par une variable vide : ni virgule en tête, majuscule gardée (06/12/2026)', () => {
    expect(renderTemplate('{prenom}, pour que ce soit concret', {})).toBe('Pour que ce soit concret')
    expect(renderTemplate('Bonjour,\n\n{prenom}, le tarif de 39,98 €', { prenom: ' ' })).toBe('Bonjour,\n\nLe tarif de 39,98 €')
    expect(renderTemplate('{prenom}, pour que ce soit concret', { prenom: 'Léa' })).toBe('Léa, pour que ce soit concret')
    expect(renderTemplate('Prix : 39,98 €', {})).toBe('Prix : 39,98 €')
  })
  it('prénom deviné seulement quand c\'est plausible', () => {
    expect(guessFirstName(null, 'MARIE DUPONT')).toBe('Marie')
    expect(guessFirstName(null, 'Studio Lumière')).toBe('')
    expect(guessFirstName(null, 'Dupont')).toBe('')
    expect(guessFirstName('jean-luc', null)).toBe('Jean-Luc')
    // Noms d'entreprise : pas de faux prénom (« Bonjour The, »)
    expect(guessFirstName(null, 'The Paris Photographer')).toBe('')
    expect(guessFirstName(null, 'Noir Noir')).toBe('')
    expect(guessFirstName(null, 'Pink Studio')).toBe('')
    expect(guessFirstName(null, 'Equinoxe')).toBe('')
    expect(guessFirstName(null, "Dimitri LAMOUR - photographe d'architecture")).toBe('Dimitri')
    expect(guessFirstName(null, 'David Ferrière')).toBe('David')
    expect(guessFirstName(null, 'Hélène Martin')).toBe('Hélène')
    expect(guessFirstName(null, 'Jean-Luc Photo')).toBe('')
    expect(guessFirstName(null, 'Jean-Luc Bernard')).toBe('Jean-Luc')
    expect(renderTemplate('Bonjour {prenom},', { prenom: guessFirstName(null, 'The Paris Photographer') })).toBe('Bonjour,')
  })
  it('objet de relance', () => {
    expect(replySubject('Ta fiche')).toBe('Re: Ta fiche')
    expect(replySubject('Re: Ta fiche')).toBe('Re: Ta fiche')
  })
})

describe('information et désinscription', () => {
  it('premier message : origine + lien', () => {
    const f = complianceFooter({ source: 'google', firstMessage: true, unsubscribeUrl: 'https://x/d/1' })
    expect(f).toContain('Google Maps')
    expect(f).toContain('https://x/d/1')
  })
  it('relance : lien seul', () => {
    const f = complianceFooter({ source: 'google', firstMessage: false, unsubscribeUrl: 'https://x/d/1' })
    expect(f).not.toContain('Google')
    expect(f).toContain('https://x/d/1')
  })
  it('vouvoiement pour le ménage, pied de page court', () => {
    const f = complianceFooter({ source: 'site', firstMessage: true, unsubscribeUrl: 'https://x/d/1', formal: true })
    expect(f).toContain('votre site internet')
    expect(f).toContain('Répondez « stop »')
    expect(f).not.toMatch(/\bton\b|\bta\b|ouverture/)
    expect(f.split('\n').length).toBe(2)
    expect(complianceFooter({ source: 'site', firstMessage: true, unsubscribeUrl: 'u' })).toContain('ton site internet')
  })
  it('texte au vouvoiement reconnu', () => {
    expect(isFormalText('Faites-vous le ménage ? Je vous envoie votre lien.')).toBe(true)
    expect(isFormalText("Est-ce que tu photographies ? Je t'envoie le lien.")).toBe(false)
  })
  it('HTML échappé avec liens cliquables', () => {
    const h = textToHtml('Salut <b>\n\nVoir https://guidhote.fr/tarifs.', 'Stop : https://x/d/1')
    expect(h).toContain('&lt;b&gt;')
    expect(h).toContain('<a href="https://guidhote.fr/tarifs">')
    expect(h).toContain('<a href="https://x/d/1">')
  })
  it('signature mise en forme comme dans Gmail', () => {
    const h = signatureToHtml(DEFAULT_SIGNATURE)
    expect(h).toContain('font-weight:700;">Jason Marinho</div>')
    expect(h).toContain('href="mailto:contact@jasonmarinho.com"') // ancien-domaine : adresse interne (alertes, réponses, prospection)
    expect(h).toContain('href="tel:0630212592"')
    expect(h).toContain('href="https://guidhote.fr"')
    expect(h).toContain('>75015 Paris</div>')
    expect(signatureToHtml('<script>')).toContain('&lt;script&gt;')
    expect(textToHtml('Salut', 'Stop', DEFAULT_SIGNATURE)).toContain('Entrepreneur')
  })
})

describe('e-mails d\'un site', () => {
  it('extrait et filtre', () => {
    const html = '<a href="mailto:Contact@Studio-Marie.fr">écrire</a> logo@2x.png noreply@wix.com bonjour [at] studio-marie.fr x@sentry.io'
    const list = extractEmails(html)
    expect(list).toContain('contact@studio-marie.fr')
    expect(list).toContain('bonjour@studio-marie.fr')
    expect(list.some(e => e.includes('noreply') || e.includes('sentry') || e.includes('@2x'))).toBe(false)
  })
  it('préfère le domaine du site', () => {
    expect(bestEmail(['marie@gmail.com', 'contact@studio-marie.fr'], 'https://www.studio-marie.fr/')).toBe('contact@studio-marie.fr')
    expect(bestEmail(['rgpd@x.fr', 'hello@x.fr'], 'https://x.fr')).toBe('hello@x.fr')
    expect(bestEmail([], 'https://x.fr')).toBeNull()
  })
})

describe('rebonds', () => {
  it('lit les adresses en échec', () => {
    const dsn = 'Final-Recipient: rfc822; old@studio.fr\nAction: failed\nX-Failed-Recipients: autre@studio.fr'
    expect(bouncedAddresses(dsn).sort()).toEqual(['autre@studio.fr', 'old@studio.fr'])
  })
  it('reconnaît un expéditeur de rebond', () => {
    expect(isBounceSender('Mail Delivery Subsystem <mailer-daemon@googlemail.com>')).toBe(true)
    expect(isBounceSender('Marie <marie@studio.fr>')).toBe(false)
  })
})

describe('pipeline : étiquettes et relances', () => {
  it('étiquettes nettoyées, comparées sans casse ni accents, sans doublon', () => {
    expect(cleanTag('  Salon   Lyon ')).toBe('Salon Lyon')
    expect(normalizeTag('Recommandé')).toBe(normalizeTag('recommande'))
    expect(mergeTags(['Chaud'], ['chaud', ' Salon Lyon', ''])).toEqual(['Chaud', 'Salon Lyon'])
  })
  it('jours sans nouvelle : dernier e-mail, dernière réponse ou ajout', () => {
    const now = new Date('2026-09-29T12:00:00Z').getTime()
    expect(daysWithoutNews({ created_at: '2026-09-19T10:00:00Z', last_contacted_at: null, replied_at: null }, now)).toBe(10)
    expect(daysWithoutNews({ created_at: '2026-09-01T10:00:00Z', last_contacted_at: '2026-09-26T10:00:00Z', replied_at: '2026-09-28T09:00:00Z' }, now)).toBe(1)
  })
  it('signature avec photo : tableau photo à gauche, sans photo : texte seul', () => {
    const withPhoto = signatureToHtml(DEFAULT_SIGNATURE, SIGNATURE_PHOTO_URL)
    expect(withPhoto).toContain(`src="${SIGNATURE_PHOTO_URL}"`)
    expect(withPhoto).toContain('width="64"')
    expect(withPhoto).toContain('alt="Jason Marinho"')
    expect(signatureToHtml(DEFAULT_SIGNATURE)).not.toContain('<img')
    expect(SIGNATURE_PHOTO_URL).toMatch(/^https:\/\/guidhote\.fr\/.+\.jpg$/)
  })
})

import { matchReply, messageIdsOf, uniqueProDomains, proDomainOf } from './engine'

describe('reconnaître une réponse', () => {
  const known = new Set(['contact@studio-lumiere.fr', 'jean@gmail.com', 'a@agence.fr', 'b@agence.fr'])
  const byThread = new Map([['abc123@guidhote.fr', 'contact@studio-lumiere.fr']])
  const byDomain = uniqueProDomains(known)
  it('adresse, fil de discussion puis domaine pro', () => {
    expect(messageIdsOf('<ABC123@guidhote.fr> <x@y>')).toEqual(['abc123@guidhote.fr', 'x@y'])
    expect(matchReply({ from: 'Jean@Gmail.com' }, known, byThread, byDomain)).toEqual({ email: 'jean@gmail.com', how: 'adresse' })
    expect(matchReply({ from: 'perso@gmail.com', inReplyTo: '<abc123@guidhote.fr>' }, known, byThread, byDomain)).toEqual({ email: 'contact@studio-lumiere.fr', how: 'fil' })
    expect(matchReply({ from: 'perso@gmail.com', references: '<z@z> <abc123@guidhote.fr>' }, known, byThread, byDomain)?.how).toBe('fil')
    expect(matchReply({ from: 'marc@studio-lumiere.fr' }, known, byThread, byDomain)).toEqual({ email: 'contact@studio-lumiere.fr', how: 'domaine' })
    // Domaine partagé par deux contacts, ou webmail : rien
    expect(matchReply({ from: 'c@agence.fr' }, known, byThread, byDomain)).toBeNull()
    expect(matchReply({ from: 'autre@gmail.com' }, known, byThread, byDomain)).toBeNull()
    expect(proDomainOf('x@orange.fr')).toBeNull()
  })
})

describe('isPlaceholderEmail', () => {
  it('écarte les adresses d’exemple des modèles de site et les domaines réservés', async () => {
    const { isPlaceholderEmail, extractEmails } = await import('./engine')
    for (const e of ['contact@domaine.com', 'info@domaine.fr', 'vous@yourcompany.example.com', 'a@example.org', 'b@site.test', 'c@x.invalid']) expect(isPlaceholderEmail(e)).toBe(true)
    for (const e of ['contact@plomberie-dupont.fr', 'jean@gmail.com', 'hello@domainedesvignes.fr', 'info@email-pro.fr']) expect(isPlaceholderEmail(e)).toBe(false)
    expect(extractEmails('<a href="mailto:contact@domaine.com">x</a> contact@plomberie-dupont.fr')).toEqual(['contact@plomberie-dupont.fr'])
  })
})

describe('adresse et site du pro', () => {
  it('même domaine, sous-domaine, webmail, autre', () => {
    expect(emailSiteMatch('contact@studio-x.fr', 'https://www.studio-x.fr/contact')).toBe('site')
    expect(emailSiteMatch('hello@studio-x.fr', 'boutique.studio-x.fr')).toBe('site')
    expect(emailSiteMatch('marie.photo@gmail.com', 'https://studio-x.fr')).toBe('webmail')
    expect(emailSiteMatch('jean@orange.fr', null)).toBe('webmail')
    expect(emailSiteMatch('webmaster@agence-web.com', 'https://studio-x.fr')).toBe('autre')
    expect(emailSiteMatch('contact@studio-x.fr', '')).toBe('inconnu')
    expect(siteDomain('studio-x.fr/page')).toBe('studio-x.fr')
  })
})

describe('réponses « stop » et « non merci »', () => {
  const quoted = '\n\nLe ven. 20 nov. 2026 à 10:02, Jason Marinho <contact@guidhote.fr> a écrit :\n> Est-ce que tu photographies des locations ? Ça t\'intéresse ?\n> Pas intéressé ? Réponds « stop »'
  it('opposition', () => {
    expect(classifyReply('STOP')).toBe('stop')
    expect(classifyReply('Stop merci' + quoted)).toBe('stop')
    expect(classifyReply('Merci de ne plus me contacter.')).toBe('stop')
    expect(classifyReply('Désinscrivez-moi svp')).toBe('stop')
    expect(classifyReply('Retirez-moi de votre liste')).toBe('stop')
  })
  it('pas intéressé', () => {
    expect(classifyReply('Non merci' + quoted)).toBe('non')
    expect(classifyReply('Bonjour, pas intéressée, bonne journée')).toBe('non')
  })
  it('vraie réponse, même si notre message cité contient « stop »', () => {
    expect(classifyReply('Oui ça m\'intéresse, envoyez-moi le lien' + quoted)).toBe('reponse')
    expect(classifyReply('Oui' + quoted)).toBe('reponse')
    expect(classifyReply('Bonjour, je fais surtout de l\'immobilier mais aussi des gîtes. Quel est le prix exact et comment ça marche pour les demandes ? Est-ce que je peux mettre plusieurs villes ? Je ne veux pas de stop ni de pause sur ma fiche, je travaille toute l\'année, et j\'aimerais aussi savoir si la vidéo par drone est acceptée dans le portfolio.')).toBe('reponse')
    expect(replyNewText('Ok\n> cité')).toBe('Ok')
  })
})

describe('boutons dans un e-mail (fiches à revendiquer, 14/12/2026)', () => {
  it('bouton vert, lien discret, version texte lisible', async () => {
    const { textToHtml, buttonsToText } = await import('./engine')
    const body = 'Bonjour,\n\n[Compléter ma fiche](https://app.guidhote.fr/fiche-pro/abc)\n\n[[Retirer ma fiche]](https://app.guidhote.fr/fiche-pro/abc?retirer=1)'
    const html = textToHtml(body, 'pied')
    expect(html).toContain('background:#004C3F')
    expect(html).toContain('>Compléter ma fiche</a>')
    expect(html).toContain('href="https://app.guidhote.fr/fiche-pro/abc?retirer=1" style="color:#6b7a72')
    expect(html).not.toContain('[')
    expect(buttonsToText(body)).toBe('Bonjour,\n\nCompléter ma fiche : https://app.guidhote.fr/fiche-pro/abc\n\nRetirer ma fiche : https://app.guidhote.fr/fiche-pro/abc?retirer=1')
  })
  it('un lien dans une phrase reste un paragraphe normal', async () => {
    const { textToHtml } = await import('./engine')
    expect(textToHtml('Voir [ici](https://a.fr) merci', 'p')).toContain('<p style="margin:0 0 14px;">Voir [ici]')
  })
})
