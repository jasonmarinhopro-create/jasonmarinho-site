// Onglet « Mails » de l'admin : lecture (IMAP) et envoi (SMTP) des vraies
// boîtes de Jason, chez OVH (contact@guidhote.fr) et Hostinger
// (jasonmarinho.com). Rien n'est copié dans Supabase : les e-mails et leurs
// pièces jointes restent sur les serveurs des boîtes.
import 'server-only'
import { ImapFlow, type FetchMessageObject, type FetchQueryObject, type MessageStructureObject, type SearchObject, type ListResponse } from 'imapflow'
import nodemailer from 'nodemailer'
import MailComposer from 'nodemailer/lib/mail-composer'
import PostalMime from 'postal-mime'
import { baseSubject, htmlToText, snippet, splitQuoted, splitQuotedHtml, type EnvMsg } from './threads'
import { isAutomated, isBounceFrom, mailAccounts, normEmail, plainToHtml, TRI, type MailAccountConfig, type MailAccountId } from './pure'

export interface MailRow {
  acc: MailAccountId
  path: string
  uid: number
  date: string | null
  fromName: string | null
  fromAddr: string | null
  to: string[]
  subject: string
  seen: boolean
  flagged: boolean
  answered?: boolean
  hasAtt: boolean
  size: number
  automated: boolean
}

export function accountsFromEnv(): MailAccountConfig[] {
  return mailAccounts(process.env)
}
export function getAccount(id: string): MailAccountConfig {
  const a = accountsFromEnv().find(x => x.id === id)
  if (!a) throw new Error('Boîte non branchée.')
  return a
}

// Connexions gardées ouvertes (22/12/2026, Jason : « c'est un peu lent ») :
// une par boîte, réutilisée tant qu'elle sert, fermée après 4 minutes sans
// usage. Ouvrir une connexion (TLS + identification) prenait l'essentiel du
// temps de chaque clic. Les opérations d'une même boîte passent à la file.
interface Pooled { c: ImapFlow; queue: Promise<unknown>; timer?: ReturnType<typeof setTimeout> }
const POOL = new Map<string, Pooled>()
const CONNECTING = new Map<string, Promise<Pooled>>()
const IDLE_MS = 4 * 60_000

function poolKey(acc: MailAccountConfig) { return `${acc.id}|${acc.user}|${acc.imapHost}` }
function drop(key: string, p?: Pooled) {
  const cur = POOL.get(key)
  if (!cur || (p && cur !== p)) return
  POOL.delete(key)
  if (cur.timer) clearTimeout(cur.timer)
  cur.c.logout().catch(() => cur.c.close())
}
async function getPooled(acc: MailAccountConfig): Promise<Pooled> {
  const key = poolKey(acc)
  const have = POOL.get(key)
  if (have?.c.usable) return have
  if (have) drop(key, have)
  const pending = CONNECTING.get(key)
  if (pending) return pending
  const job = (async () => {
    const c = new ImapFlow({
      host: acc.imapHost, port: acc.imapPort, secure: acc.imapPort === 993,
      auth: { user: acc.user, pass: acc.pass }, logger: false,
      connectionTimeout: 15_000, greetingTimeout: 10_000, socketTimeout: 5 * 60_000,
    })
    c.on('error', () => drop(key))
    c.on('close', () => { if (POOL.get(key)?.c === c) POOL.delete(key) })
    await c.connect()
    const p: Pooled = { c, queue: Promise.resolve() }
    POOL.set(key, p)
    return p
  })()
  CONNECTING.set(key, job)
  try { return await job } finally { CONNECTING.delete(key) }
}

export async function withImap<T>(acc: MailAccountConfig, fn: (c: ImapFlow) => Promise<T>, retry = true): Promise<T> {
  const key = poolKey(acc)
  const p = await getPooled(acc)
  const run = p.queue.then(() => fn(p.c))
  p.queue = run.catch(() => null)
  if (p.timer) clearTimeout(p.timer)
  p.timer = setTimeout(() => drop(key, p), IDLE_MS)
  try {
    return await run
  } catch (e) {
    // Connexion coupée entre deux clics (le serveur ferme les connexions inactives) : un nouvel essai
    if (retry && !p.c.usable) { drop(key, p); return withImap(acc, fn, false) }
    throw e
  }
}

// ── Dossiers ─────────────────────────────────────────────────────────────
type Special = 'inbox' | 'sent' | 'trash' | 'junk' | 'archive'
const SPECIAL: Record<Special, { use: string; name: RegExp }> = {
  inbox: { use: '\\Inbox', name: /^inbox$/i },
  sent: { use: '\\Sent', name: /^(sent|envoy|[ée]l[ée]ments envoy)/i },
  trash: { use: '\\Trash', name: /^(trash|corbeille|deleted|[ée]l[ée]ments supprim)/i },
  junk: { use: '\\Junk', name: /^(junk|spam|ind[ée]sirable|courrier ind)/i },
  archive: { use: '\\Archive', name: /^(archive|archives)$/i },
}
function findFolder(list: ListResponse[], kind: Special): string | null {
  if (kind === 'inbox') return 'INBOX'
  const s = SPECIAL[kind]
  const byUse = list.find(f => f.specialUse === s.use)
  if (byUse) return byUse.path
  const byName = list.find(f => s.name.test(f.name) || s.name.test(f.path.split(/[./]/).pop() ?? ''))
  return byName?.path ?? null
}
const FOLDERS = new WeakMap<ImapFlow, { at: number; list: ListResponse[] }>()
async function folderList(c: ImapFlow): Promise<ListResponse[]> {
  const f = FOLDERS.get(c)
  if (f && Date.now() - f.at < 10 * 60_000) return f.list
  const list = await c.list()
  FOLDERS.set(c, { at: Date.now(), list })
  return list
}
async function folderPath(c: ImapFlow, kind: Special, create = false): Promise<string | null> {
  const list = await folderList(c)
  const p = findFolder(list, kind)
  if (p || !create) return p
  const name = kind === 'archive' ? 'Archive' : kind === 'trash' ? 'Trash' : 'Sent'
  await c.mailboxCreate(name).catch(() => null)
  FOLDERS.delete(c)
  return name
}

// ── Recherche ────────────────────────────────────────────────────────────
const AUTOMATED_Q: SearchObject = {
  or: [
    { header: { 'list-unsubscribe': true } },
    { header: { 'auto-submitted': 'auto' } },
    { from: 'noreply' }, { from: 'no-reply' }, { from: 'mailer-daemon' }, { from: 'notification' },
  ],
}
async function searchAll(c: ImapFlow, parts: SearchObject[]): Promise<number[]> {
  let acc: Set<number> | null = null as Set<number> | null
  for (const p of parts) {
    const res = await c.search(p, { uid: true })
    const found = new Set<number>(Array.isArray(res) ? res : [])
    acc = acc ? new Set<number>([...acc].filter((u: number) => found.has(u))) : found
    if (!acc.size) break
  }
  return [...(acc ?? [])].sort((a, b) => a - b)
}

function hasAttachment(s: MessageStructureObject | undefined): boolean {
  if (!s) return false
  if (s.disposition === 'attachment') return true
  if (s.childNodes?.length) return s.childNodes.some(hasAttachment)
  return false
}
function headerBool(headers: Buffer | undefined, name: string): string | null {
  if (!headers) return null
  const m = headers.toString('utf8').match(new RegExp(`^${name}:\\s*(.+)$`, 'im'))
  return m ? m[1].trim() : null
}
function toRow(acc: MailAccountId, path: string, m: FetchMessageObject): MailRow {
  const from = m.envelope?.from?.[0]
  const fromAddr = normEmail(from?.address) || null
  return {
    acc, path, uid: m.uid,
    date: (m.envelope?.date ? new Date(m.envelope.date) : m.internalDate ? new Date(m.internalDate) : null)?.toISOString() ?? null,
    fromName: from?.name || null, fromAddr,
    to: (m.envelope?.to ?? []).map(t => normEmail(t.address)).filter(Boolean),
    subject: m.envelope?.subject || '(sans objet)',
    seen: m.flags?.has('\\Seen') ?? false,
    flagged: m.flags?.has('\\Flagged') ?? false,
    answered: m.flags?.has('\\Answered') ?? false,
    hasAtt: hasAttachment(m.bodyStructure),
    size: m.size ?? 0,
    automated: isAutomated({
      from: fromAddr,
      listUnsubscribe: !!headerBool(m.headers, 'list-unsubscribe'),
      autoSubmitted: headerBool(m.headers, 'auto-submitted'),
      precedence: headerBool(m.headers, 'precedence'),
    }),
  }
}
const FETCH_LIST: FetchQueryObject = { uid: true, envelope: true, flags: true, size: true, internalDate: true, bodyStructure: true, headers: ['list-unsubscribe', 'auto-submitted', 'precedence'] }

export interface ListResult { errors: Array<{ acc: MailAccountId; message: string }> }

// ── Lecture d'un message ─────────────────────────────────────────────────
export interface MailAttachment { index: number; filename: string; mimeType: string; size: number; inline: boolean }
export interface MailMessage {
  acc: MailAccountId; path: string; uid: number
  subject: string; date: string | null
  from: { name: string | null; address: string | null }
  to: string[]; cc: string[]; replyTo: string | null
  messageId: string | null; references: string[]
  html: string | null; text: string | null
  attachments: MailAttachment[]
  flagged: boolean
}

async function rawSource(c: ImapFlow, path: string, uid: number): Promise<{ source: Buffer; flags: Set<string> }> {
  const lock = await c.getMailboxLock(path)
  try {
    const m = await c.fetchOne(String(uid), { source: true, flags: true }, { uid: true })
    if (!m || !m.source) throw new Error('Message introuvable (déplacé ou supprimé ?).')
    return { source: m.source, flags: m.flags ?? new Set() }
  } finally { lock.release() }
}

const MAX_INLINE_IMG = 1.5 * 1024 * 1024
function bufToBase64(content: ArrayBuffer | Uint8Array | string): string {
  if (typeof content === 'string') return Buffer.from(content).toString('base64')
  return Buffer.from(content instanceof Uint8Array ? content : new Uint8Array(content)).toString('base64')
}
function byteLen(content: ArrayBuffer | Uint8Array | string): number {
  return typeof content === 'string' ? Buffer.byteLength(content) : content.byteLength
}

/** Lit et décode un message ; un message reçu passe en « lu ». */
async function parseMessage(c: ImapFlow, accId: MailAccountId, path: string, uid: number): Promise<MailMessage> {
  const { source, flags } = await rawSource(c, path, uid)
  if (!flags.has('\\Seen')) {
    const lock = await c.getMailboxLock(path)
    try { await c.messageFlagsAdd(String(uid), ['\\Seen'], { uid: true }) } finally { lock.release() }
  }
  const p = await PostalMime.parse(source)
  let html = p.html ?? null
  // Images intégrées (cid:) remplacées par leur contenu, pour l'aperçu
  if (html) {
    for (const att of p.attachments) {
      const cid = att.contentId?.replace(/^<|>$/g, '')
      if (!cid || byteLen(att.content) > MAX_INLINE_IMG || !/^image\//.test(att.mimeType)) continue
      html = html.split(`cid:${cid}`).join(`data:${att.mimeType};base64,${bufToBase64(att.content)}`)
    }
  }
  const addr = (x?: { address?: string } | null) => normEmail(x?.address) || null
  return {
    acc: accId, path, uid,
    subject: p.subject || '(sans objet)',
    date: p.date ? new Date(p.date).toISOString() : null,
    from: { name: p.from?.name || null, address: addr(p.from) },
    to: (p.to ?? []).map(t => addr(t)).filter((x): x is string => !!x),
    cc: (p.cc ?? []).map(t => addr(t)).filter((x): x is string => !!x),
    replyTo: addr(p.replyTo?.[0]),
    messageId: p.messageId ?? null,
    references: [...(p.references?.split(/\s+/) ?? []), ...(p.messageId ? [p.messageId] : [])].filter(Boolean).slice(-20),
    html, text: p.text ?? null,
    attachments: p.attachments.map((att, index) => ({
      index, filename: att.filename || `piece-${index + 1}`, mimeType: att.mimeType, size: byteLen(att.content),
      inline: att.disposition === 'inline' && !!att.contentId && /^image\//.test(att.mimeType),
    })),
    flagged: flags.has('\\Flagged'),
  }
}

export async function readMail(accId: MailAccountId, path: string, uid: number): Promise<MailMessage> {
  return withImap(getAccount(accId), c => parseMessage(c, accId, path, uid))
}

/** Message d'une conversation : la partie écrite, séparée de l'historique cité. */
export interface ThreadMessage extends MailMessage { box: 'in' | 'sent'; main: string; mainHtml: string | null; hasQuoted: boolean; apercu: string }

export async function readThread(items: Array<{ acc: MailAccountId; path: string; uid: number; box: 'in' | 'sent' }>): Promise<ThreadMessage[]> {
  const byAcc = new Map<MailAccountId, typeof items>()
  for (const i of items) byAcc.set(i.acc, [...(byAcc.get(i.acc) ?? []), i])
  const all = await Promise.all([...byAcc].map(([accId, list]) => withImap(getAccount(accId), async c => {
    const out: ThreadMessage[] = []
    for (const i of list) {
      // Un message déplacé entre-temps ne doit pas empêcher de lire les autres
      const m = await parseMessage(c, accId, i.path, i.uid).catch(() => null)
      if (!m) continue
      const h = m.html ? splitQuotedHtml(m.html) : null
      const t = splitQuoted(m.text ?? (m.html ? htmlToText(m.html) : ''))
      out.push({ ...m, box: i.box, main: t.main, mainHtml: h ? h.main : null, hasQuoted: h ? h.quoted : !!t.quoted, apercu: snippet(h ? htmlToText(h.main) : t.main) })
    }
    return out
  })))
  for (const accId of byAcc.keys()) forgetEnvelopes(accId)
  return all.flat().sort((x, y) => (x.date ?? '').localeCompare(y.date ?? ''))
}

// ── En-têtes des conversations ───────────────────────────────────────────
export type BoxKey = 'main' | 'junk' | 'trash'
const FETCH_ENV: FetchQueryObject = { ...FETCH_LIST, headers: ['list-unsubscribe', 'auto-submitted', 'precedence', 'references'] }
const ENV_CACHE = new Map<string, { at: number; msgs: EnvMsg[] }>()
const ENV_TTL = 45_000
export function forgetEnvelopes(accId: MailAccountId) { for (const k of ENV_CACHE.keys()) if (k.startsWith(`${accId}|`)) ENV_CACHE.delete(k) }

async function envelopes(c: ImapFlow, accId: MailAccountId, path: string, box: 'in' | 'sent', query: SearchObject, limit: number): Promise<EnvMsg[]> {
  const lock = await c.getMailboxLock(path)
  try {
    const uids = await searchAll(c, [query])
    if (!uids.length) return []
    const out: EnvMsg[] = []
    for await (const m of c.fetch(uids.slice(-limit), FETCH_ENV, { uid: true })) {
      // Une ligne References longue est repliée sur plusieurs lignes
      const refs = (m.headers?.toString('utf8').replace(/\r?\n[ \t]+/g, ' ').match(/^references:\s*(.+)$/im)?.[1] ?? '').match(/<[^<>\s]+>/g) ?? []
      out.push({ ...toRow(accId, path, m), box, messageId: m.envelope?.messageId || null, inReplyTo: m.envelope?.inReplyTo || null, references: refs.slice(-20) })
    }
    return out
  } finally { lock.release() }
}

/** En-têtes récents (reçus et envoyés) pour bâtir les conversations. Gardés 45 s. */
export async function loadEnvelopes(opts: { accounts: MailAccountId[]; box: BoxKey; q: string }): Promise<{ msgs: EnvMsg[]; errors: ListResult['errors'] }> {
  const accs = accountsFromEnv().filter(a => opts.accounts.includes(a.id))
  const errors: ListResult['errors'] = []
  const t = opts.q.trim().slice(0, 100)
  const query: SearchObject = t ? { or: [{ from: t }, { to: t }, { subject: t }, { body: t }] } : { all: true }
  const msgs = (await Promise.all(accs.map(async a => {
    const key = `${a.id}|${opts.box}|${t}`
    const hit = ENV_CACHE.get(key)
    if (hit && Date.now() - hit.at < ENV_TTL) return hit.msgs
    try {
      const got = await withImap(a, async c => {
        if (opts.box !== 'main') {
          const path = await folderPath(c, opts.box)
          return path ? envelopes(c, a.id, path, 'in', query, 100) : []
        }
        const inbox = await envelopes(c, a.id, 'INBOX', 'in', query, 300)
        const sentPath = await folderPath(c, 'sent')
        return [...inbox, ...(sentPath ? await envelopes(c, a.id, sentPath, 'sent', query, 200) : [])]
      })
      if (ENV_CACHE.size > 60) ENV_CACHE.clear()
      ENV_CACHE.set(key, { at: Date.now(), msgs: got })
      return got
    } catch (e) {
      errors.push({ acc: a.id, message: e instanceof Error ? e.message.slice(0, 160) : 'connexion impossible' })
      return []
    }
  }))).flat()
  return { msgs, errors }
}

/** Dossier « Envoyés » d'une boîte (créé s'il manque). */
export const sentFolder = async (c: ImapFlow): Promise<string> => (await folderPath(c, 'sent', true)) ?? 'Sent'

/** E-mails non lus des dernières 24 h, toutes boîtes, pour les alertes (sans marquer lu). */
export async function nonLusRecents(): Promise<{ msgs: EnvMsg[]; errors: number }> {
  let errors = 0
  const since = new Date(Date.now() - 86400_000)
  const msgs = (await Promise.all(accountsFromEnv().map(a => withImap(a, c => envelopes(c, a.id, 'INBOX', 'in', { since, seen: false }, 50)).catch(() => { errors++; return [] as EnvMsg[] })))).flat()
  return { msgs, errors }
}

/** Messages plus anciens du même échange (même personne, même objet), au-delà de la liste chargée. */
export async function olderOfThread(accId: MailAccountId, address: string, subject: string): Promise<EnvMsg[]> {
  const addr = normEmail(address), base = baseSubject(subject)
  if (!addr || base.length < 4) return []
  return withImap(getAccount(accId), async c => {
    const inbox = await envelopes(c, accId, 'INBOX', 'in', { from: addr }, 30)
    const sentPath = await folderPath(c, 'sent')
    const sent = sentPath ? await envelopes(c, accId, sentPath, 'sent', { to: addr }, 30) : []
    return [...inbox, ...sent].filter(m => baseSubject(m.subject) === base)
  })
}

export async function readAttachment(accId: MailAccountId, path: string, uid: number, index: number): Promise<{ filename: string; mimeType: string; content: Buffer }> {
  const a = getAccount(accId)
  return withImap(a, async c => {
    const { source } = await rawSource(c, path, uid)
    const p = await PostalMime.parse(source)
    const att = p.attachments[index]
    if (!att) throw new Error('Pièce jointe introuvable.')
    const content = typeof att.content === 'string' ? Buffer.from(att.content) : Buffer.from(att.content instanceof Uint8Array ? att.content : new Uint8Array(att.content))
    return { filename: att.filename || `piece-${index + 1}`, mimeType: att.mimeType || 'application/octet-stream', content }
  })
}

// ── Actions ──────────────────────────────────────────────────────────────
export async function setFlag(accId: MailAccountId, path: string, uids: number[], flag: '\\Seen' | '\\Flagged' | '\\Answered', on: boolean): Promise<void> {
  const a = getAccount(accId)
  await withImap(a, async c => {
    const lock = await c.getMailboxLock(path)
    try {
      if (on) await c.messageFlagsAdd(uids.join(','), [flag], { uid: true })
      else await c.messageFlagsRemove(uids.join(','), [flag], { uid: true })
    } finally { lock.release() }
  })
  forgetEnvelopes(accId)
}

export async function moveTo(accId: MailAccountId, path: string, uids: number[], dest: 'trash' | 'archive' | 'inbox'): Promise<void> {
  const a = getAccount(accId)
  await withImap(a, async c => {
    const target = dest === 'inbox' ? 'INBOX' : await folderPath(c, dest, true)
    if (!target || target === path) return
    const lock = await c.getMailboxLock(path)
    try { await c.messageMove(uids.join(','), target, { uid: true }) } finally { lock.release() }
  })
  forgetEnvelopes(accId)
}

// ── Envoi ────────────────────────────────────────────────────────────────
export interface OutgoingAttachment { filename: string; contentType: string; content: Buffer }
export interface Outgoing {
  from: MailAccountId
  to: string[]; cc: string[]
  subject: string; text: string; html?: string
  inReplyTo?: string | null; references?: string[]
  attachments: OutgoingAttachment[]
}

/** Envoie depuis la vraie boîte (SMTP) et range une copie dans ses « Envoyés ». */
export async function sendMail(o: Outgoing): Promise<{ messageId: string }> {
  const a = getAccount(o.from)
  const mail = new MailComposer({
    from: { name: a.fromName, address: a.email },
    to: o.to, cc: o.cc.length ? o.cc : undefined,
    subject: o.subject, text: o.text, html: o.html || plainToHtml(o.text),
    inReplyTo: o.inReplyTo || undefined,
    references: o.references?.length ? o.references.join(' ') : undefined,
    attachments: o.attachments.map(x => ({ filename: x.filename, contentType: x.contentType, content: x.content })),
  })
  const raw: Buffer = await new Promise((resolve, reject) => mail.compile().build((err, msg) => (err ? reject(err) : resolve(msg))))
  const messageId = (raw.toString('utf8', 0, 4000).match(/^Message-ID:\s*(<[^>]+>)/im)?.[1]) ?? ''
  const transport = nodemailer.createTransport({
    host: a.smtpHost, port: a.smtpPort, secure: a.smtpPort === 465,
    auth: { user: a.user, pass: a.pass }, connectionTimeout: 15_000, socketTimeout: 30_000,
  })
  await transport.sendMail({ envelope: { from: a.email, to: [...o.to, ...o.cc] }, raw })
  // Copie dans « Envoyés » : l'envoi SMTP n'en garde pas chez OVH ni chez Hostinger
  await withImap(a, async c => {
    const sent = await folderPath(c, 'sent', true)
    if (sent) await c.append(sent, raw, ['\\Seen'])
  }).catch(() => null)
  forgetEnvelopes(o.from)
  return { messageId }
}

// ── Place et tri ─────────────────────────────────────────────────────────
export interface Quota { acc: MailAccountId; usage: number | null; limit: number | null }
export async function quotas(): Promise<Quota[]> {
  return Promise.all(accountsFromEnv().map(async a => {
    try {
      return await withImap(a, async c => {
        const q = await c.getQuota('INBOX')
        const st = q && typeof q === 'object' ? q.storage : undefined
        return { acc: a.id, usage: st?.usage ?? null, limit: st?.limit ?? null }
      })
    } catch { return { acc: a.id, usage: null, limit: null } }
  }))
}

export interface TriBoite { acc: MailAccountId; automatiques: { n: number; octets: number }; rebonds: { n: number; octets: number }; gros: { n: number; octets: number; exemples: MailRow[] } }

async function triUids(c: ImapFlow, kind: 'automatiques' | 'rebonds' | 'gros'): Promise<number[]> {
  const avant = new Date(Date.now() - TRI.automatiquesApresJours * 86400_000)
  const q: SearchObject = kind === 'automatiques' ? { ...AUTOMATED_Q, before: avant, flagged: false }
    : kind === 'rebonds' ? { or: [{ from: 'mailer-daemon' }, { from: 'postmaster' }], flagged: false }
    : { larger: TRI.grosOctets }
  return ((await c.search(q, { uid: true })) || []).sort((x, y) => x - y)
}

/** Ce que le tri propose dans la boîte de réception de chaque boîte. Rien n'est supprimé ici. */
export async function analyseTri(): Promise<TriBoite[]> {
  return Promise.all(accountsFromEnv().map(async a => {
    const vide = { acc: a.id, automatiques: { n: 0, octets: 0 }, rebonds: { n: 0, octets: 0 }, gros: { n: 0, octets: 0, exemples: [] as MailRow[] } }
    try {
      return await withImap(a, async c => {
        const lock = await c.getMailboxLock('INBOX')
        try {
          const out = { ...vide }
          for (const kind of ['automatiques', 'rebonds', 'gros'] as const) {
            const uids = await triUids(c, kind)
            let octets = 0
            const rows: MailRow[] = []
            if (uids.length) {
              for await (const m of c.fetch(uids.slice(-500), kind === 'gros' ? FETCH_LIST : { uid: true, size: true, envelope: true }, { uid: true })) {
                octets += m.size ?? 0
                if (kind === 'rebonds' && !isBounceFrom(m.envelope?.from?.[0]?.address)) continue
                if (kind === 'gros') rows.push(toRow(a.id, 'INBOX', m))
              }
            }
            if (kind === 'gros') out.gros = { n: uids.length, octets, exemples: rows.sort((x, y) => y.size - x.size).slice(0, 10) }
            else out[kind] = { n: uids.length, octets }
          }
          return out
        } finally { lock.release() }
      })
    } catch { return vide }
  }))
}

/** Met à la corbeille une catégorie du tri (recalculée ici, jamais les messages étoilés). */
export async function appliquerTri(accId: MailAccountId, kind: 'automatiques' | 'rebonds'): Promise<number> {
  const a = getAccount(accId)
  forgetEnvelopes(accId)
  return withImap(a, async c => {
    const trash = await folderPath(c, 'trash', true)
    if (!trash) return 0
    const lock = await c.getMailboxLock('INBOX')
    try {
      const uids = await triUids(c, kind)
      if (!uids.length) return 0
      await c.messageMove(uids.join(','), trash, { uid: true })
      return uids.length
    } finally { lock.release() }
  })
}
