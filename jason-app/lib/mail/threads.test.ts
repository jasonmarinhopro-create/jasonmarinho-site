import { describe, expect, it } from 'vitest'
import { aRepondre, baseSubject, buildConversations, htmlToText, inView, propositionPrete, snippet, splitQuoted, splitQuotedHtml, type EnvMsg } from './threads'

const ME = ['jason@jasonmarinho.com', 'contact@guidhote.fr']
let n = 0
const msg = (o: Partial<EnvMsg>): EnvMsg => ({
  acc: 'contact_jm', path: o.box === 'sent' ? 'Sent' : 'INBOX', uid: ++n, box: 'in', date: '2026-12-01T10:00:00.000Z',
  fromName: null, fromAddr: 'paul@tricolore.fr', to: ['jason@jasonmarinho.com'], subject: 'Photos', seen: true, flagged: false, hasAtt: false, size: 10, automated: false,
  messageId: `<m${n}>`, inReplyTo: null, references: [], ...o,
})

describe('buildConversations', () => {
  it('suit le fil par Références, mélange reçus et envoyés, et dit qui a le dernier mot', () => {
    const a = msg({ messageId: '<1>', subject: 'Photos à Lyon', fromName: 'Paul', date: '2026-12-01T10:00:00.000Z' })
    const b = msg({ messageId: '<2>', inReplyTo: '<1>', references: ['<1>'], box: 'sent', fromAddr: 'jason@jasonmarinho.com', to: ['paul@tricolore.fr'], subject: 'Re: Photos à Lyon', date: '2026-12-02T10:00:00.000Z' })
    const c = msg({ messageId: '<3>', references: ['<1>', '<2>'], subject: 'RE: Photos à Lyon', seen: false, date: '2026-12-03T10:00:00.000Z' })
    const other = msg({ messageId: '<9>', fromAddr: 'autre@x.fr', subject: 'Autre chose' })
    const r = buildConversations([c, a, other, b], ME)
    expect(r).toHaveLength(2)
    expect(r[0]).toMatchObject({ subject: 'Photos à Lyon', unread: 1, lastFromMe: false, other: { name: 'Paul', address: 'paul@tricolore.fr' } })
    expect(r[0].msgs.map(m => m.messageId)).toEqual(['<1>', '<2>', '<3>'])
  })
  it('rapproche sans Références : même personne, même objet ; pas deux personnes différentes', () => {
    const r = buildConversations([
      msg({ messageId: '<a>', subject: 'Re: Votre annonce' }), msg({ messageId: '<b>', subject: 'RE: Votre annonce', date: '2026-12-02T10:00:00.000Z' }),
      msg({ messageId: '<c>', subject: 'Votre annonce', fromAddr: 'zoe@y.fr' }),
    ], ME)
    expect(r.map(x => x.msgs.length).sort()).toEqual([1, 2])
  })
  it('ne compte pas deux fois un message copié dans deux dossiers', () => {
    const r = buildConversations([msg({ messageId: '<d>', box: 'in' }), msg({ messageId: '<d>', box: 'sent', fromAddr: 'jason@jasonmarinho.com', to: ['paul@tricolore.fr'] })], ME)
    expect(r[0].msgs).toHaveLength(1)
    expect(r[0].lastFromMe).toBe(true)
  })
})

describe('classement automatique', () => {
  const [conv] = buildConversations([msg({ messageId: '<x>', date: '2026-12-05T10:00:00.000Z' })], ME)
  it('à répondre, sauf si la prospection sait que j\'ai répondu ailleurs', () => {
    expect(aRepondre(conv)).toBe(true)
    expect(inView(conv, 'attente')).toBe(false)
    expect(aRepondre(conv, { kind: 'pro', myReplyAt: '2026-12-06T10:00:00.000Z' })).toBe(false)
    expect(inView(conv, 'attente', { kind: 'pro', myReplyAt: '2026-12-06T10:00:00.000Z' })).toBe(true)
  })
  it('à relancer : 5 jours sans nouvelles après ma réponse, jamais un pro qui a dit non', () => {
    const now = Date.parse('2026-12-20T10:00:00Z')
    const who = { kind: 'pro' as const, stage: 'a_repondu', myReplyAt: '2026-12-10T10:00:00+00:00' }
    expect(inView(conv, 'relancer', who, now)).toBe(true)
    expect(inView(conv, 'relancer', { ...who, myReplyAt: '2026-12-18T10:00:00+00:00' }, now)).toBe(false)
    expect(inView(conv, 'relancer', { ...who, stage: 'pas_interesse' }, now)).toBe(false)
    expect(aRepondre(conv, { kind: 'pro', stage: 'pas_interesse' })).toBe(false)
  })
  it('range par type de personne, et les automatiques à part', () => {
    expect(inView(conv, 'pros', { kind: 'pro' })).toBe(true)
    expect(inView(conv, 'membres', { kind: 'pro' })).toBe(false)
    const [auto] = buildConversations([msg({ messageId: '<n>', automated: true })], ME)
    expect(inView(auto, 'auto')).toBe(true)
    expect(inView(auto, 'repondre')).toBe(false)
    expect(inView(auto, 'tous')).toBe(false)
  })
})

describe('texte cité', () => {
  it('coupe avant « Le … a écrit : », même sur deux lignes, et les « > »', () => {
    expect(splitQuoted('Bonjour, oui.\n\nLe lun. 22 déc. 2026 à 10:00, Jason <jason@x.fr>\na écrit :\n> ancien').main).toBe('Bonjour, oui.')
    expect(splitQuoted('Ok\n> ancien\n> texte')).toEqual({ main: 'Ok', quoted: '> ancien\n> texte' })
    expect(splitQuoted('Merci\n\nDe : Jason\nEnvoyé : lundi\nObjet : Photos\nBonjour').main).toBe('Merci')
    expect(splitQuoted('Le printemps arrive, on a écrit un guide.').quoted).toBe('')
  })
  it('HTML : Gmail et Outlook, sans jamais laisser un message vide', () => {
    expect(splitQuotedHtml('<div>Oui</div><div class="gmail_quote">Le…</div>')).toEqual({ main: '<div>Oui</div>', quoted: true })
    expect(splitQuotedHtml('<p>Ok</p><hr><div id="divRplyFwdMsg">De : x</div>').main).toBe('<p>Ok</p>')
    expect(splitQuotedHtml('<div class="gmail_quote">tout</div>').quoted).toBe(false)
  })
  it('aperçu et objet', () => {
    expect(htmlToText('<style>a{}</style><p>Bonjour&nbsp;Jason</p><p>Oui</p>')).toBe('Bonjour Jason\nOui')
    expect(snippet('a  b\nc', 10)).toBe('a b c')
    expect(baseSubject('RE: Tr: Fwd: Photos  Lyon')).toBe('photos lyon')
  })
})

describe('déjà répondu, sans copie dans l\'échange', () => {
  const m = (o: Partial<EnvMsg>): EnvMsg => ({ acc: 'guidhote', path: 'INBOX', uid: 1, box: 'in', date: '2026-12-10T10:00:00.000Z', fromName: 'Ana', fromAddr: 'ana@x.fr', to: ['contact@guidhote.fr'], subject: 'Question', seen: true, flagged: false, hasAtt: false, size: 1, automated: false, messageId: null, inReplyTo: null, references: [], ...o })
  const mine = ['contact@guidhote.fr']
  it('réponse à la même personne sous un autre objet', () => {
    const envoi = m({ uid: 2, box: 'sent', path: 'Sent', fromAddr: 'contact@guidhote.fr', to: ['ana@x.fr'], subject: 'Autre sujet', date: '2026-12-11T10:00:00.000Z' })
    const q = (e: EnvMsg) => buildConversations([m({}), e], mine).find(c => c.subject === 'Question')!
    expect(aRepondre(q(envoi))).toBe(false)
    // Écrit avant son message : c'est bien à moi de répondre
    expect(aRepondre(q({ ...envoi, date: '2026-12-09T10:00:00.000Z' }))).toBe(true)
  })
  it('message marqué « répondu » dans la boîte', () => {
    expect(aRepondre(buildConversations([m({ answered: true })], mine)[0])).toBe(false)
  })
  it('proposition : seulement un pro qui m\'a répondu', () => {
    const c = buildConversations([m({})], mine)[0]
    expect(propositionPrete(c, { kind: 'pro', stage: 'a_repondu' })).toBe('reponse')
    expect(propositionPrete(c, { kind: 'pro', stage: 'a_repondu', myReplyAt: '2026-12-10T12:00:00Z' }, Date.parse('2026-12-20'))).toBe('relance')
    expect(propositionPrete(c, { kind: 'membre' })).toBeNull()
  })
})
