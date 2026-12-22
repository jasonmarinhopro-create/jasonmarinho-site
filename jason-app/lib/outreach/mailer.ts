// Envoi et lecture de la boîte mail de Jason pour la prospection.
//
// Pourquoi pas Resend : ses conditions d'utilisation interdisent les e-mails
// non sollicités (prospection à froid, listes collectées). Un compte fermé
// couperait aussi tous les e-mails de l'app (contrats, cautions…). La
// prospection part donc de la vraie boîte de Jason, en SMTP, comme s'il
// écrivait lui-même : les réponses arrivent chez lui, et on les lit en IMAP
// pour arrêter la séquence d'un contact qui a répondu.
//
// Variables d'environnement (Vercel) :
//   OUTREACH_SMTP_HOST   ex. smtp.gmail.com (Google Workspace / Gmail), ssl0.ovh.net…
//   OUTREACH_SMTP_PORT   465 par défaut (SSL)
//   OUTREACH_SMTP_USER   adresse de connexion
//   OUTREACH_SMTP_PASS   mot de passe d'application (Google : compte avec validation en 2 étapes)
//   OUTREACH_FROM_EMAIL  adresse d'expédition (défaut : OUTREACH_SMTP_USER)
//   OUTREACH_FROM_NAME   défaut « Jason Marinho »
//   OUTREACH_IMAP_HOST   défaut : SMTP_HOST avec « smtp » remplacé par « imap »
//   OUTREACH_IMAP_PORT   993 par défaut

import 'server-only'
import nodemailer, { type Transporter } from 'nodemailer'
import { ImapFlow, type MessageStructureObject } from 'imapflow'
import { bouncedAddresses, classifyReply, isBounceSender, matchReply, messageIdsOf } from './engine'
import { replyExcerpt } from './relance'

export interface OutreachConfig {
  smtpHost: string
  smtpPort: number
  user: string
  pass: string
  fromEmail: string
  fromName: string
  imapHost: string
  imapPort: number
}

/**
 * Variable d'environnement sans espace ni retour à la ligne parasite
 * (15/12/2026 : depuis le serveur OVH, OUTREACH_FROM_EMAIL finissait par « \n » ;
 * le garde-fou SPF cherchait « jasonmarinho.com\n » et retenait tous les envois).
 * Le mot de passe ne perd que les retours à la ligne de début et de fin.
 */
const envVal = (name: string): string | undefined => process.env[name]?.trim() || undefined
const envPass = (name: string): string | undefined => process.env[name]?.replace(/^[\r\n]+|[\r\n]+$/g, '') || undefined

export function outreachConfig(): OutreachConfig | null {
  const smtpHost = envVal('OUTREACH_SMTP_HOST')
  const user = envVal('OUTREACH_SMTP_USER')
  const pass = envPass('OUTREACH_SMTP_PASS')
  if (!smtpHost || !user || !pass) return null
  return {
    smtpHost,
    smtpPort: Number(envVal('OUTREACH_SMTP_PORT')) || 465,
    user,
    pass,
    fromEmail: envVal('OUTREACH_FROM_EMAIL') || user,
    fromName: envVal('OUTREACH_FROM_NAME') || 'Jason Marinho',
    imapHost: envVal('OUTREACH_IMAP_HOST') || smtpHost.replace(/^smtp\./i, 'imap.'),
    imapPort: Number(envVal('OUTREACH_IMAP_PORT')) || 993,
  }
}

let transport: Transporter | null = null
function getTransport(cfg: OutreachConfig) {
  if (!transport) {
    transport = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpPort === 465,
      auth: { user: cfg.user, pass: cfg.pass },
      connectionTimeout: 15_000,
      socketTimeout: 20_000,
    })
  }
  return transport
}

export interface OutgoingMail {
  to: string
  subject: string
  text: string
  html: string
  inReplyTo?: string | null
  unsubscribeUrl: string
  /** URL qui reçoit la désinscription en un clic (RFC 8058) */
  oneClickUrl: string
}

export async function sendOutreachMail(cfg: OutreachConfig, mail: OutgoingMail): Promise<{ messageId: string }> {
  const info = await getTransport(cfg).sendMail({
    from: { name: cfg.fromName, address: cfg.fromEmail },
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    ...(mail.inReplyTo ? { inReplyTo: mail.inReplyTo, references: [mail.inReplyTo] } : {}),
    headers: {
      'List-Unsubscribe': `<${mail.oneClickUrl}>, <${mail.unsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  })
  return { messageId: info.messageId }
}

/** Code SMTP définitif lié à l'adresse (boîte inexistante…) : on arrête d'écrire à ce contact. */
export function isPermanentAddressError(err: unknown): boolean {
  const e = err as { responseCode?: number; response?: string; message?: string }
  const code = e?.responseCode ?? 0
  const text = `${e?.response ?? ''} ${e?.message ?? ''}`
  return code >= 550 && code <= 553 && /user|mailbox|recipient|address|unknown|exist/i.test(text)
}

export interface InboxScan {
  /** Adresse connue du contact (minuscules) → date de la réponse */
  replies: Map<string, Date>
  bounces: string[]
  scanned: number
  /** Réponses rattachées, par moyen (adresse, fil de discussion, domaine) */
  matchedBy: Record<'adresse' | 'fil' | 'domaine', number>
  /** Messages qui répondent à l'un de nos e-mails (« Re: », fil) sans contact retrouvé */
  unmatched: number
  /** Dossiers lus (boîte de réception, indésirables) */
  folders: string[]
  /** Nature des réponses courtes (« stop » = opposition, « non » = pas intéressé), par adresse du contact */
  kinds: Map<string, 'stop' | 'non' | 'reponse'>
  /** Extrait de la dernière réponse lue (texte nouveau, sans la citation) et son objet, par adresse du contact */
  texts: Map<string, { text: string; subject: string; at: Date }>
  /** Dernier message reçu du contact (date et Message-ID, pour répondre dans le même fil) */
  lastIn: Map<string, { at: Date; messageId: string | null }>
  /** Dernière réponse écrite à la main par Jason (dossier Envoyés, sans en-tête de désinscription) */
  mine: Map<string, Date>
  /** Tous les messages rattachés, dans les deux sens (journal des échanges) */
  echanges: Array<{ email: string; sens: 'recu' | 'envoye'; at: Date }>
  /** Messages lus dans le dossier Envoyés (null : dossier introuvable) */
  sentScanned: number | null
}

/** Première partie texte d'un message (texte brut de préférence, sinon HTML). */
function findTextPart(node: MessageStructureObject | undefined, type: string): string | null {
  if (!node) return null
  if (node.type?.toLowerCase() === type && node.disposition?.toLowerCase() !== 'attachment') return node.part ?? '1'
  for (const child of node.childNodes ?? []) {
    const found = findTextPart(child, type)
    if (found) return found
  }
  return null
}

/** Texte d'une réponse (6 Ko au plus), pour reconnaître « stop » ou « non merci ». Vide si illisible. */
async function replyText(client: ImapFlow, uid: number): Promise<string> {
  try {
    const msg = await client.fetchOne(String(uid), { bodyStructure: true }, { uid: true })
    if (!msg || !msg.bodyStructure) return ''
    const plain = findTextPart(msg.bodyStructure, 'text/plain')
    const html = plain ? null : findTextPart(msg.bodyStructure, 'text/html')
    const part = plain ?? html
    if (!part) return ''
    const dl = await client.download(String(uid), part, { uid: true, maxBytes: 6_000 })
    if (!dl.content) return ''
    const chunks: Buffer[] = []
    for await (const c of dl.content) chunks.push(Buffer.from(c))
    const text = Buffer.concat(chunks).toString('utf8')
    return html
      ? text.replace(/<blockquote[\s\S]*$/i, '').replace(/<br\s*\/?>|<\/(p|div)>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, "'")
      : text
  } catch {
    return ''
  }
}

/**
 * Lit la boîte de réception (et le dossier des indésirables) depuis `since` :
 * réponses des contacts (hors répondeurs automatiques) et rebonds. Une
 * réponse est rattachée par l'adresse, le fil de discussion ou le domaine pro
 * (matchReply). Plafonné pour tenir dans le temps d'une fonction Vercel.
 */
export async function scanInbox(
  cfg: OutreachConfig, since: Date, known: Set<string>,
  opts: { byThread?: Map<string, string>; byDomain?: Map<string, string>; max?: number; maxTexts?: number } = {},
): Promise<InboxScan> {
  const byThread = opts.byThread ?? new Map<string, string>()
  const byDomain = opts.byDomain ?? new Map<string, string>()
  const max = opts.max ?? 400
  const client = new ImapFlow({
    host: cfg.imapHost,
    port: cfg.imapPort,
    secure: true,
    auth: { user: cfg.user, pass: cfg.pass },
    logger: false,
  })
  const replies = new Map<string, Date>()
  const kinds = new Map<string, 'stop' | 'non' | 'reponse'>()
  const texts = new Map<string, { text: string; subject: string; at: Date }>()
  const lastIn = new Map<string, { at: Date; messageId: string | null }>()
  const mine = new Map<string, Date>()
  const echanges: InboxScan['echanges'] = []
  let sentScanned: number | null = null
  let sentFolder: string | null = null
  const bounces = new Set<string>()
  const matchedBy = { adresse: 0, fil: 0, domaine: 0 }
  let unmatched = 0
  let scanned = 0
  const ownDomain = (cfg.fromEmail.split('@')[1] ?? '').toLowerCase()
  await client.connect()
  const folders = ['INBOX']
  try {
    const list = await client.list()
    const junk = list.find(f => f.specialUse === '\\Junk' || /^(inbox\.)?(spam|junk|ind[eé]sirables)$/i.test(f.path))
    if (junk) folders.push(junk.path)
    const sent = list.find(f => f.specialUse === '\\Sent' || /^(inbox\.)?(sent|sent items|sent messages|envoy[ée]s|[ée]l[ée]ments envoy[ée]s)$/i.test(f.path))
    if (sent) sentFolder = sent.path
  } catch { /* liste des dossiers indisponible : boîte de réception seule */ }
  try {
    for (const folder of folders) {
      const lock = await client.getMailboxLock(folder)
      try {
        const bounceUids: number[] = []
        const replyUids: Array<{ uid: number; email: string; subject: string; at: Date }> = []
        for await (const msg of client.fetch({ since }, { uid: true, envelope: true, internalDate: true, headers: ['auto-submitted', 'x-autoreply', 'x-autorespond', 'precedence', 'in-reply-to', 'references'] })) {
          if (++scanned > max) break
          const fromObj = msg.envelope?.from?.[0]
          const from = (fromObj?.address ?? '').toLowerCase()
          const fromLabel = `${fromObj?.name ?? ''} <${from}>`
          if (isBounceSender(fromLabel)) { bounceUids.push(msg.uid); continue }
          if (!from || from.endsWith(`@${ownDomain}`)) continue
          const headers = msg.headers?.toString('utf8') ?? ''
          // Répondeur automatique (absence, congés) : pas une vraie réponse
          if (/auto-submitted:\s*auto-(replied|generated)|x-autoreply|x-autorespond|precedence:\s*(auto_reply|bulk|junk)/i.test(headers)) continue
          const header = (name: string) => {
            // En-tête éventuellement replié sur plusieurs lignes (References)
            const m = headers.match(new RegExp(`(?:^|\\n)${name}:[ \\t]*([\\s\\S]*?)(?=\\r?\\n[^ \\t]|\\s*$)`, 'i'))
            return m ? m[1].replace(/\r?\n[ \t]+/g, ' ').trim() : null
          }
          const inReplyTo = header('in-reply-to') ?? msg.envelope?.inReplyTo ?? null
          const match = matchReply({ from, inReplyTo, references: header('references') }, known, byThread, byDomain)
          if (!match) {
            if (/^re\s*:/i.test(msg.envelope?.subject ?? '') || messageIdsOf(inReplyTo).some(id => id.endsWith(`@${ownDomain}`))) unmatched++
            continue
          }
          const when = msg.internalDate instanceof Date ? msg.internalDate : new Date()
          if (!replies.has(match.email)) { replies.set(match.email, when); matchedBy[match.how]++ }
          echanges.push({ email: match.email, sens: 'recu', at: when })
          const prevIn = lastIn.get(match.email)
          if (!prevIn || prevIn.at < when) lastIn.set(match.email, { at: when, messageId: msg.envelope?.messageId ?? null })
          replyUids.push({ uid: msg.uid, email: match.email, subject: msg.envelope?.subject ?? '', at: when })
        }
        // Texte des réponses (30 au plus par dossier) : « stop » l'emporte sur tout le reste
        // Les plus récentes d'abord (les relances du même contact gardent sa dernière réponse)
        for (const r of replyUids.slice(-(opts.maxTexts ?? 30)).reverse()) {
          if (kinds.get(r.email) === 'stop') continue
          const raw = await replyText(client, r.uid)
          const excerpt = replyExcerpt(raw)
          if (excerpt && !texts.has(r.email)) texts.set(r.email, { text: excerpt, subject: r.subject.slice(0, 200), at: r.at })
          // Plusieurs messages du même contact : « stop » l'emporte, puis une vraie réponse, puis « non »
          const kind = classifyReply(raw)
          const prev = kinds.get(r.email)
          if (kind === 'stop' || !prev || (prev === 'non' && kind === 'reponse')) kinds.set(r.email, kind)
        }
        for (const uid of bounceUids.slice(0, 50)) {
          const one = await client.fetchOne(String(uid), { source: { maxLength: 60_000 } }, { uid: true })
          const text = one && one.source ? one.source.toString('utf8') : ''
          for (const addr of bouncedAddresses(text)) bounces.add(addr)
        }
      } finally {
        lock.release()
      }
      if (scanned > max) break
    }
    // Réponses de Jason (22/12/2026, Jason : « j'ai répondu à tout le monde, tu n'arrives pas
    // à savoir si moi j'ai répondu ») : dossier Envoyés de la boîte. Les e-mails des
    // séquences portent un en-tête de désinscription : ils ne comptent pas.
    if (sentFolder) {
      sentScanned = 0
      const lock = await client.getMailboxLock(sentFolder)
      try {
        for await (const msg of client.fetch({ since }, { uid: true, envelope: true, internalDate: true, headers: ['list-unsubscribe'] })) {
          if (++sentScanned > max) break
          const headers = msg.headers?.toString('utf8') ?? ''
          if (/list-unsubscribe:/i.test(headers)) continue
          const when = msg.internalDate instanceof Date ? msg.internalDate : new Date()
          for (const to of [...(msg.envelope?.to ?? []), ...(msg.envelope?.cc ?? [])]) {
            const addr = (to.address ?? '').toLowerCase()
            if (!known.has(addr)) continue
            echanges.push({ email: addr, sens: 'envoye', at: when })
            const prev = mine.get(addr)
            if (!prev || prev < when) mine.set(addr, when)
          }
        }
      } finally {
        lock.release()
      }
    }
  } finally {
    await client.logout().catch(() => null)
  }
  return { replies, bounces: Array.from(bounces), scanned, matchedBy, unmatched, folders, kinds, texts, lastIn, mine, echanges, sentScanned }
}
