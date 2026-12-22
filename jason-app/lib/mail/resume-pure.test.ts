import { expect, it } from 'vitest'
import { resumeDe } from './resume-pure'
import { buildConversations, type EnvMsg } from './threads'

const J = 'jason@x.fr'
let uid = 0
const m = (p: Partial<EnvMsg>): EnvMsg => ({ acc: 'contact_jm', path: 'INBOX', uid: ++uid, box: 'in', date: '2026-12-20T10:00:00Z', fromName: 'Eve', fromAddr: 'eve@pro.fr', to: [J], subject: 'Bonjour', seen: true, flagged: false, hasAtt: false, size: 1, automated: false, messageId: `<${uid}@x>`, inReplyTo: null, references: [], ...p })

it('compte à répondre et à relancer, les plus récents d’abord, avec le lien de la conversation', () => {
  const convs = buildConversations([
    m({ messageId: '<a@x>', seen: false }),
    m({ fromName: 'Luc', fromAddr: 'luc@pro.fr', subject: 'Tarifs', date: '2026-12-21T10:00:00Z', messageId: '<b@x>' }),
    m({ fromName: 'Ana', fromAddr: 'ana@pro.fr', subject: 'Photos', date: '2026-12-01T10:00:00Z', messageId: '<c@x>' }),
    m({ box: 'sent', fromAddr: J, to: ['ana@pro.fr'], subject: 'Re: Photos', date: '2026-12-02T10:00:00Z', inReplyTo: '<c@x>' }),
    m({ fromName: 'Google', fromAddr: 'noreply@g.com', subject: 'Alerte', automated: true }),
  ], [J])
  const who = { 'ana@pro.fr': { kind: 'pro', label: 'Photographe · Lyon', stage: 'a_repondu' } } as never
  const r = resumeDe(convs, who, Date.parse('2026-12-22T10:00:00Z'))
  expect([r.aRepondre, r.aRelancer]).toEqual([2, 1])
  expect(r.lignes.map(l => [l.nom, l.nonLu])).toEqual([['Luc', false], ['Eve', true]])
  expect(r.lignes[1].href).toBe('/dashboard/admin/mails?m=%3Ca%40x%3E')
})
