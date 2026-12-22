import { beforeEach, describe, expect, it, vi } from 'vitest'

// Deux fausses boîtes : Gmail (source) et Hostinger (cible)
type Msg = { uid: number; id: string; from: string; to: string; at: Date; inReplyTo?: string; seen?: boolean }
const boites: Record<string, Record<string, Msg[]>> = {}
const lus: string[] = []
let refuse = false

vi.mock('server-only', () => ({}))
vi.mock('imapflow', () => ({
  ImapFlow: class {
    usable = true; host: string; sel = ''
    constructor(o: { host: string }) { this.host = o.host.includes('gmail') ? 'gmail' : 'cible' }
    on() { return this }
    async connect() { if (refuse) throw Object.assign(new Error('x'), { authenticationFailed: true }) }
    async logout() {}
    close() {}
    async list() { return this.host === 'gmail' ? [{ path: '[Gmail]/Messages envoyés', name: 'Messages envoyés', specialUse: '\\Sent' }] : [{ path: 'INBOX', name: 'INBOX' }, { path: 'INBOX.Sent', name: 'Sent', specialUse: '\\Sent' }] }
    async getMailboxLock(p: string) { this.sel = p; return { release() {} } }
    async search(q: { or?: Array<{ from: string }>; header?: Record<string, string> }) {
      return boites[this.host][this.sel].filter(m => (!q.or || q.or.some(o => m.from.includes(o.from))) && (!q.header || m.id === q.header['message-id'])).map(m => m.uid)
    }
    async *fetch(uids: number[]) { for (const m of boites[this.host][this.sel]) if (uids.includes(m.uid)) yield { uid: m.uid, internalDate: m.at, envelope: { messageId: m.id, from: [{ address: m.from }], to: [{ address: m.to }], inReplyTo: m.inReplyTo } } }
    async fetchOne(uid: string) { const m = boites[this.host][this.sel].find(x => String(x.uid) === uid)!; lus.push(m.id); return { source: Buffer.from(JSON.stringify(m)) } }
    async append(p: string, src: Buffer, _f: string[], at: Date) { const m = JSON.parse(src.toString()); boites[this.host][p].push({ ...m, uid: 100 + boites[this.host][p].length, at }) }
    async messageFlagsAdd(uids: number[]) { for (const m of boites[this.host][this.sel]) if (uids.includes(m.uid)) m.seen = true }
  },
}))

describe('copierReponsesGmail', () => {
  beforeEach(() => {
    vi.resetModules(); refuse = false; lus.length = 0
    Object.assign(process.env, { GMAIL_USER: 'perso@gmail.com', GMAIL_APP_PASS: 'aaaa bbbb', MAIL_JASON_PASS: 'x', OUTREACH_SMTP_PASS: 'x', OUTREACH_SMTP_HOST: 'smtp.hostinger.com', OUTREACH_SMTP_USER: 'jason@jasonmarinho.com' })
    const at = new Date('2026-12-22T16:16:35Z')
    boites.gmail = { '[Gmail]/Messages envoyés': [
      { uid: 1, id: '<deja@x>', from: 'jason@jasonmarinho.com', to: 'a@pro.fr', at },
      { uid: 2, id: '<neuf@x>', from: 'jason@jasonmarinho.com', to: 'eve@pro.fr', at, inReplyTo: '<recu@x>' },
      { uid: 3, id: '<perso@x>', from: 'perso@gmail.com', to: 'famille@x.fr', at },
    ] }
    boites.cible = { 'INBOX.Sent': [{ uid: 1, id: '<deja@x>', from: 'jason@jasonmarinho.com', to: 'a@pro.fr', at }], INBOX: [{ uid: 1, id: '<recu@x>', from: 'eve@pro.fr', to: 'jason@jasonmarinho.com', at }] }
  })
  it('copie seulement la nouvelle réponse, garde la date, marque lu le message reçu, jamais deux fois', async () => {
    const { copierReponsesGmail } = await import('./gmail')
    const r = await copierReponsesGmail()
    expect(r).toEqual([{ to: ['eve@pro.fr'], at: new Date('2026-12-22T16:16:35Z') }])
    expect(lus).toEqual(['<neuf@x>'])
    expect(boites.cible['INBOX.Sent'].map(m => m.id)).toEqual(['<deja@x>', '<neuf@x>'])
    expect(boites.cible.INBOX[0].seen).toBe(true)
    expect(await copierReponsesGmail()).toEqual([])
  })
  it('mot de passe refusé : erreur, puis plus d’essai pendant une heure', async () => {
    const { copierReponsesGmail } = await import('./gmail')
    refuse = true
    await expect(copierReponsesGmail()).rejects.toMatchObject({ authenticationFailed: true })
    refuse = false
    await expect(copierReponsesGmail()).rejects.toMatchObject({ authenticationFailed: true })
  })
})
