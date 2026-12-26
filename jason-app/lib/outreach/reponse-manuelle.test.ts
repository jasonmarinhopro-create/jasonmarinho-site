import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
const envoi = vi.hoisted(() => vi.fn())
vi.mock('./mailer', async orig => ({ ...(await orig<object>()), outreachConfig: () => ({ fromEmail: 'a@exemple.fr' }), sendOutreachMail: envoi }))
import { sendManualReply } from './service'

// Base de poche : une ligne de contact, filtres eq / is sur les mises à jour
function base(contact: Record<string, unknown>, partis = 0) {
  const from = (table: string) => {
    let patch: Record<string, unknown> | null = null, compte = false
    const filtres: Array<[string, unknown]> = []
    const lire = () => {
      if (table !== 'outreach_contacts') return { data: table === 'outreach_settings' ? {} : [], count: compte ? partis : null, error: null }
      const ok = filtres.every(([k, v]) => contact[k] === v)
      if (patch && ok) Object.assign(contact, patch)
      return { data: ok ? [contact] : [], error: null }
    }
    const q: any = new Proxy({}, { get: (_t, m: string) => { // eslint-disable-line @typescript-eslint/no-explicit-any
      if (m === 'then') return (f: (x: unknown) => unknown, r: (e: unknown) => unknown) => Promise.resolve(lire()).then(f, r)
      if (m === 'maybeSingle') return async () => { const r = lire(); return { ...r, data: Array.isArray(r.data) ? r.data.length ? { ...r.data[0] } : null : r.data } }
      return (...a: unknown[]) => {
        if (m === 'update') patch = a[0] as Record<string, unknown>
        if (m === 'select' && (a[1] as { head?: boolean })?.head) compte = true
        if (m === 'eq' || m === 'is') filtres.push([a[0] as string, a[1]])
        return q
      }
    } })
    return q
  }
  return { from } as never
}
const pro = () => ({ id: 'c1', email: 'pro@exemple.fr', email_norm: 'pro@exemple.fr', stage: 'a_repondu', source: 'manuel', audience: 'photographe', unsubscribe_token: 't', my_reply_at: null as string | null, last_reply_at: '2026-12-20T08:00:00Z', replied_at: '2026-12-20T08:00:00Z' })
const texte = 'Bonjour, merci pour votre message, voici le lien.'
const vu = { lui: '2026-12-20T08:00:00Z', moi: null }

describe('réponse à la main', () => {
  beforeEach(() => { envoi.mockReset().mockResolvedValue({ messageId: 'm' }) })
  it('deux clics en même temps : un seul e-mail', async () => {
    const db = base(pro())
    const r = await Promise.allSettled([sendManualReply(db, 'c1', 'Re', texte, { vu }), sendManualReply(db, 'c1', 'Re', texte, { vu })])
    expect(r.filter(x => x.status === 'fulfilled')).toHaveLength(1)
    expect(envoi).toHaveBeenCalledTimes(1)
  })
  it('il a réécrit entre-temps : rien ne part', async () => {
    await expect(sendManualReply(base({ ...pro(), last_reply_at: '2026-12-21T08:00:00Z' }), 'c1', 'Re', texte, { vu })).rejects.toThrow('réécrire')
    expect(envoi).not.toHaveBeenCalled()
  })
  it('envoi raté : le pro reste à répondre', async () => {
    const c = pro(); envoi.mockRejectedValue(new Error('SMTP'))
    await expect(sendManualReply(base(c), 'c1', 'Re', texte, { vu })).rejects.toThrow('SMTP')
    expect(c.my_reply_at).toBeNull()
  })
  it('le plafond automatique (50) ne bloque plus, la limite de la boîte si', async () => {
    await sendManualReply(base(pro(), 50), 'c1', 'Re', texte, { vu })
    expect(envoi).toHaveBeenCalledTimes(1)
    await expect(sendManualReply(base(pro(), 90), 'c1', 'Re', texte, { vu })).rejects.toThrow('Limite')
  })
})
