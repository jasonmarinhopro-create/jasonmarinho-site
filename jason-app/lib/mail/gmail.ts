// Réponses que Jason écrit encore depuis Gmail (22/12/2026) : recopiées dans le
// dossier « Envoyés » de jason@jasonmarinho.com, pour que l'app les voie. Lit
// seulement les messages ENVOYÉS sous une adresse jasonmarinho.com, et depuis le
// 27/12/2026 (demande de Jason) les factures de ses outils (lib/admin/pieces.ts) :
// le reste du Gmail personnel n'est jamais ouvert. N'envoie rien, ne change rien dans Gmail.
import 'server-only'
import { ImapFlow } from 'imapflow'
import { accountsFromEnv, forgetEnvelopes, sentFolder, withImap } from './imap'
import { normEmail } from './pure'

const EXPEDITEURS = ['jason@jasonmarinho.com', 'contact@jasonmarinho.com']
const JOURS = 4
const MAX = 20

export interface CopieGmail { to: string[]; at: Date }
let enCours = false
/** Mot de passe refusé : pas de nouvel essai avant une heure (Google bloque les essais répétés) */
let refusJusqua = 0

export function gmailBranche(): boolean {
  return !!process.env.GMAIL_USER?.trim() && !!process.env.GMAIL_APP_PASS?.trim()
}

export function clientGmail(): ImapFlow {
  const g = new ImapFlow({
    host: 'imap.gmail.com', port: 993, secure: true, logger: false,
    auth: { user: process.env.GMAIL_USER!.trim(), pass: process.env.GMAIL_APP_PASS!.replace(/\s+/g, '') },
    connectionTimeout: 15_000, greetingTimeout: 10_000, socketTimeout: 60_000,
  })
  g.on('error', () => null)
  return g
}

export async function copierReponsesGmail(): Promise<CopieGmail[]> {
  const cible = accountsFromEnv().find(a => a.user.toLowerCase() === EXPEDITEURS[0])
  if (!gmailBranche() || !cible || enCours) return []
  if (Date.now() < refusJusqua) throw Object.assign(new Error('refus récent'), { authenticationFailed: true })
  enCours = true
  const g = clientGmail()
  try {
    await g.connect()
    const envoyes = (await g.list()).find(f => f.specialUse === '\\Sent')?.path
    if (!envoyes) throw new Error('dossier Envoyés de Gmail introuvable')
    const since = new Date(Date.now() - JOURS * 86400_000)
    const lock = await g.getMailboxLock(envoyes, { readOnly: true })
    const faits: CopieGmail[] = []
    try {
      const uids = await g.search({ since, or: EXPEDITEURS.map(from => ({ from })) }, { uid: true })
      if (!Array.isArray(uids) || !uids.length) return []
      const trouves: Array<{ uid: number; id: string; at: Date; to: string[]; repondA: string | null }> = []
      for await (const m of g.fetch(uids, { uid: true, envelope: true, internalDate: true }, { uid: true })) {
        const id = m.envelope?.messageId
        if (!id || !EXPEDITEURS.includes(normEmail(m.envelope?.from?.[0]?.address))) continue
        trouves.push({ uid: m.uid, id, at: new Date(m.internalDate ?? Date.now()), repondA: m.envelope?.inReplyTo || null, to: [...(m.envelope?.to ?? []), ...(m.envelope?.cc ?? [])].map(x => normEmail(x.address)).filter(Boolean) })
      }
      const dossier = await withImap(cible, c => sentFolder(c))
      const connus = await withImap(cible, async c => {
        const l = await c.getMailboxLock(dossier)
        try {
          const s = new Set<string>()
          const deja = await c.search({ since: new Date(since.getTime() - 2 * 86400_000) }, { uid: true })
          if (Array.isArray(deja) && deja.length) for await (const m of c.fetch(deja, { envelope: true }, { uid: true })) if (m.envelope?.messageId) s.add(m.envelope.messageId)
          return s
        } finally { l.release() }
      })
      for (const t of trouves.filter(x => !connus.has(x.id)).slice(0, MAX)) {
        const src = await g.fetchOne(String(t.uid), { source: true }, { uid: true })
        if (!src || !src.source) continue
        const source = src.source
        // Sans nouvel essai : une copie dont la confirmation s'est perdue serait doublée
        await withImap(cible, c => c.append(dossier, source, ['\\Seen'], t.at), false)
        faits.push({ to: t.to, at: t.at })
        // Le message auquel il a répondu est donc lu
        if (t.repondA) await withImap(cible, async c => {
          const l = await c.getMailboxLock('INBOX')
          try {
            const u = await c.search({ header: { 'message-id': t.repondA! } }, { uid: true })
            if (Array.isArray(u) && u.length) await c.messageFlagsAdd(u, ['\\Seen'], { uid: true })
          } finally { l.release() }
        }).catch(() => null)
      }
      if (faits.length) forgetEnvelopes(cible.id)
      return faits
    } finally { lock.release() }
  } catch (e) {
    if ((e as { authenticationFailed?: boolean }).authenticationFailed) refusJusqua = Date.now() + 3600_000
    throw e
  } finally {
    enCours = false
    await g.logout().catch(() => g.close())
  }
}
