import { NextResponse, type NextRequest } from 'next/server'
import { isAdminRequest } from '@/lib/mail/admin-guard'
import { readAttachment, readMail, sendMail, type OutgoingAttachment } from '@/lib/mail/imap'
import { corpsEmail, mailAccounts, normEmail, parseRecipients, type MailAccountId } from '@/lib/mail/pure'
import { signatureHtml, signatureTexte } from '@/lib/mail/signature'
import { estRappel } from '@/lib/outreach/echanges'
import { noterEchanges } from '@/lib/outreach/service'
import { getServiceClient } from '@/lib/supabase/service'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_TOTAL = 20 * 1024 * 1024
const ACCS = ['guidhote', 'contact_jm', 'jason_jm']

// Envoi depuis l'onglet Mails : FormData (pièces jointes comprises), depuis la
// vraie boîte choisie dans « De ». Une réponse à un pro de la prospection est
// notée (« tu lui as répondu »), comme le bouton « Envoyer » des réponses.
export async function POST(req: NextRequest) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  try {
    const fd = await req.formData()
    const from = String(fd.get('from') ?? '')
    if (!ACCS.includes(from)) throw new Error('Choisis l\'adresse d\'envoi.')
    const to = parseRecipients(String(fd.get('to') ?? ''))
    const cc = parseRecipients(String(fd.get('cc') ?? '')).filter(x => !to.includes(x))
    if (!to.length) throw new Error('Ajoute au moins un destinataire valide.')
    if (to.length + cc.length > 20) throw new Error('20 destinataires au plus.')
    const subject = String(fd.get('subject') ?? '').trim().slice(0, 250) || '(sans objet)'
    const message = String(fd.get('text') ?? '').replace(/\r/g, '')
    const quote = String(fd.get('quote') ?? '').replace(/\r/g, '') || null
    const adresse = mailAccounts(process.env).find(a => a.id === from)?.email ?? ''
    const { text, html } = corpsEmail({
      message, quote,
      signature: fd.get('signature') === '1' && adresse ? { texte: signatureTexte(from as MailAccountId, adresse), html: signatureHtml(from as MailAccountId, adresse) } : null,
    })
    if (message.trim().length < 2 && !quote && !fd.get('forward')) throw new Error('Le message est vide.')
    const inReplyTo = String(fd.get('inReplyTo') ?? '').slice(0, 300) || null
    const references = String(fd.get('references') ?? '').split(/\s+/).filter(r => /^<[^<>\s]+>$/.test(r)).slice(-20)

    const attachments: OutgoingAttachment[] = []
    let total = 0
    for (const f of fd.getAll('files')) {
      if (typeof f === 'string' || !f.size) continue
      total += f.size
      if (total > MAX_TOTAL) throw new Error('Pièces jointes trop lourdes (20 Mo au plus en tout).')
      attachments.push({ filename: f.name.slice(0, 150), contentType: f.type || 'application/octet-stream', content: Buffer.from(await f.arrayBuffer()) })
    }
    // Transfert : pièces jointes du message d'origine, relues sur le serveur
    const fwd = String(fd.get('forward') ?? '')
    if (fwd) {
      const [acc, uidS, ...pathParts] = fwd.split('|')
      const path = pathParts.join('|')
      if (ACCS.includes(acc) && path && Number.isInteger(Number(uidS))) {
        const orig = await readMail(acc as MailAccountId, path, Number(uidS))
        for (const a of orig.attachments.filter(x => !x.inline)) {
          total += a.size
          if (total > MAX_TOTAL) throw new Error('Pièces jointes trop lourdes (20 Mo au plus en tout).')
          const f = await readAttachment(acc as MailAccountId, path, Number(uidS), a.index)
          attachments.push({ filename: f.filename, contentType: f.mimeType, content: f.content })
        }
      }
    }

    const { messageId } = await sendMail({ from: from as MailAccountId, to, cc, subject, text, html, inReplyTo, references, attachments })

    // Prospection : « tu lui as répondu », et l'envoi compte dans le plafond de la boîte de prospection
    const db = getServiceClient()
    const now = new Date().toISOString()
    const { data: contacts } = await db.from('outreach_contacts').select('id, email, email_norm, stage, my_reply_at, last_reply_at, replied_at').in('email_norm', [...to, ...cc].map(normEmail))
    for (const c of (contacts ?? []) as Array<{ id: string; email: string; email_norm: string; stage: string; my_reply_at: string | null; last_reply_at: string | null; replied_at: string | null }>) {
      const patch: Record<string, string> = { last_contacted_at: now, updated_at: now }
      if (['a_repondu', 'interesse'].includes(c.stage)) Object.assign(patch, { my_reply_at: now }, estRappel(c) ? { rappel_at: now } : {})
      await db.from('outreach_contacts').update(patch).eq('id', c.id)
      await noterEchanges(db, [{ contact_id: c.id, sens: 'envoye', at: now }])
      if (from === 'contact_jm') await db.from('outreach_sends').insert({ contact_id: c.id, email: c.email, subject, message_id: messageId || null, status: 'envoye' })
    }
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Envoi impossible' }, { status: 400 })
  }
}
