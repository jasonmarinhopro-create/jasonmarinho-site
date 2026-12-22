'use server'

// Onglet « Mails » : lecture et rangement des boîtes (l'envoi, avec ses pièces
// jointes, passe par la route /api/admin/mails/envoyer : pas de limite de taille).
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { accountsFromEnv, analyseTri, appliquerTri, conversation, listMail, moveTo, quotas, readMail, setFlag, type FolderKey, type ListResult, type MailMessage, type MailRow, type Quota, type TriBoite } from '@/lib/mail/imap'
import { whoIs, type WhoTag } from '@/lib/mail/contacts'
import { proposerRelance } from '@/lib/outreach/relance'
import type { MailAccountId } from '@/lib/mail/pure'
import type { Audience } from '@/lib/outreach/engine'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié.')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') throw new Error('Non autorisé.')
  return getServiceClient()
}

type Res<T> = { ok: true; data: T } | { ok: false; error: string }
async function wrap<T>(fn: () => Promise<T>): Promise<Res<T>> {
  try { return { ok: true, data: await fn() } } catch (e) { return { ok: false, error: e instanceof Error ? e.message : 'Erreur inattendue' } }
}

const ACCS: MailAccountId[] = ['guidhote', 'contact_jm', 'jason_jm']
const FOLDERS: FolderKey[] = ['inbox', 'traiter', 'sent', 'pj', 'auto', 'junk', 'trash', 'starred']
const accOk = (a: string): a is MailAccountId => (ACCS as string[]).includes(a)
const cleanPath = (p: string) => { if (!p || p.length > 200 || /[\r\n]/.test(p)) throw new Error('Dossier invalide.'); return p }
const cleanUids = (u: number[]) => { const x = u.filter(n => Number.isInteger(n) && n > 0).slice(0, 500); if (!x.length) throw new Error('Aucun message.'); return x }

export async function listMails(input: { accounts: string[]; folder: string; q: string; unread: boolean; page: number }): Promise<Res<ListResult & { who: Record<string, WhoTag> }>> {
  return wrap(async () => {
    const db = await requireAdmin()
    const folder = (FOLDERS as string[]).includes(input.folder) ? input.folder as FolderKey : 'inbox'
    const res = await listMail({ accounts: input.accounts.filter(accOk), folder, q: String(input.q ?? ''), unread: !!input.unread, page: Math.max(0, Math.min(50, input.page | 0)) })
    const emails = res.rows.flatMap(r => (folder === 'sent' ? r.to : [r.fromAddr ?? '']))
    return { ...res, who: await whoIs(db, emails) }
  })
}

export interface Opened {
  message: MailMessage
  thread: MailRow[]
  who: WhoTag | null
  proposition: { objet: string; texte: string; conseil: string } | null
}

export async function openMail(acc: string, path: string, uid: number): Promise<Res<Opened>> {
  return wrap(async () => {
    const db = await requireAdmin()
    if (!accOk(acc)) throw new Error('Boîte inconnue.')
    const message = await readMail(acc, cleanPath(path), cleanUids([uid])[0])
    const mine = new Set(accountsFromEnv().map(a => a.email.toLowerCase()))
    const other = message.from.address && !mine.has(message.from.address) ? message.from.address : (message.to.find(t => !mine.has(t)) ?? null)
    const [thread, tags] = await Promise.all([
      other ? conversation(acc, other).catch(() => []) : Promise.resolve([]),
      other ? whoIs(db, [other]) : Promise.resolve({} as Record<string, WhoTag>),
    ])
    const who = other ? tags[other] ?? null : null
    let proposition: Opened['proposition'] = null
    if (who?.kind === 'pro' && who.audience && ['a_repondu', 'interesse'].includes(who.stage ?? '')) {
      const p = proposerRelance({ prenom: who.prenom ?? null, audience: who.audience as Audience, ville: who.ville ?? null, texteReponse: message.text, objet: message.subject, joursDepuisReponse: 0 })
      proposition = { objet: p.objet, texte: p.texte, conseil: p.conseil }
    }
    return { message, thread, who, proposition }
  })
}

export async function flagMails(acc: string, path: string, uids: number[], flag: 'seen' | 'flagged', on: boolean): Promise<Res<null>> {
  return wrap(async () => {
    await requireAdmin()
    if (!accOk(acc)) throw new Error('Boîte inconnue.')
    await setFlag(acc, cleanPath(path), cleanUids(uids), flag === 'seen' ? '\\Seen' : '\\Flagged', !!on)
    return null
  })
}

export async function moveMails(acc: string, path: string, uids: number[], dest: 'trash' | 'archive' | 'inbox'): Promise<Res<null>> {
  return wrap(async () => {
    await requireAdmin()
    if (!accOk(acc)) throw new Error('Boîte inconnue.')
    if (!['trash', 'archive', 'inbox'].includes(dest)) throw new Error('Destination inconnue.')
    await moveTo(acc, cleanPath(path), cleanUids(uids), dest)
    return null
  })
}

export async function loadQuotas(): Promise<Res<Quota[]>> {
  return wrap(async () => { await requireAdmin(); return quotas() })
}

export async function loadTri(): Promise<Res<TriBoite[]>> {
  return wrap(async () => { await requireAdmin(); return analyseTri() })
}

export async function applyTri(acc: string, kind: 'automatiques' | 'rebonds'): Promise<Res<number>> {
  return wrap(async () => {
    await requireAdmin()
    if (!accOk(acc) || !['automatiques', 'rebonds'].includes(kind)) throw new Error('Demande invalide.')
    return appliquerTri(acc, kind)
  })
}
