import { describe, expect, it } from 'vitest'
import { aSignaler, momentResume, texteAlerte, texteResume } from './alertes'
import type { EnvMsg } from './threads'

const now = new Date('2026-12-22T12:00:00Z')
const m = (p: Partial<EnvMsg>): EnvMsg => ({ acc: 'contact_jm', path: 'INBOX', uid: 1, box: 'in', date: '2026-12-22T11:00:00Z', fromName: 'Eve', fromAddr: 'eve@exemple.fr', to: [], subject: 'Bonjour', seen: false, flagged: false, hasAtt: false, size: 1, automated: false, messageId: '<a@x>', inReplyTo: null, references: [], ...p })

describe('aSignaler', () => {
  it('garde les e-mails récents, non lus, écrits par quelqu’un', () => {
    const r = aSignaler([m({}), m({ messageId: '<b@x>', seen: true }), m({ messageId: '<c@x>', automated: true }), m({ messageId: '<d@x>', date: '2026-12-21T11:00:00Z' }), m({ messageId: '<e@x>', fromAddr: 'Jason@x.fr' }), m({ messageId: '<f@x>', box: 'sent' })], ['jason@x.fr'], now)
    expect(r.map(x => x.messageId)).toEqual(['<a@x>'])
  })
  it('un message reçu dans deux boîtes = une alerte', () => {
    expect(aSignaler([m({}), m({ acc: 'guidhote', uid: 9 })], [], now)).toHaveLength(1)
  })
})

it('texteAlerte : nom, étiquette, lien vers la conversation', () => {
  expect(texteAlerte(m({}), 'Ménage · Nice')).toEqual({ title: 'E-mail de Eve', body: 'Ménage · Nice · Bonjour', dedupKey: 'admin_mail:<a@x>', href: '/dashboard/admin/mails?m=%3Ca%40x%3E' })
})

it('résumé : 8 h à Paris en semaine, hiver comme été', () => {
  expect(momentResume(new Date('2026-12-22T07:10:00Z'))).toBe('2026-12-22')
  expect(momentResume(new Date('2026-07-01T06:10:00Z'))).toBe('2026-07-01')
  expect(momentResume(new Date('2026-12-22T08:10:00Z'))).toBeNull()
  expect(momentResume(new Date('2026-12-20T07:10:00Z'))).toBeNull()
  expect(texteResume(0, 0)).toBeNull()
  expect(texteResume(3, 0)?.title).toBe('Tes e-mails : 3 à répondre')
})
