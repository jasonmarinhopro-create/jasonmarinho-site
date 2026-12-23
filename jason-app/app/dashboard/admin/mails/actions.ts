'use server'

// Onglet « Mails » : lecture et rangement des boîtes (l'envoi, avec ses pièces
// jointes, passe par la route /api/admin/mails/envoyer : pas de limite de taille).
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { accountsFromEnv, analyseTri, appliquerTri, loadEnvelopes, moveTo, olderOfThread, quotas, readThread, setFlag, type BoxKey, type ListResult, type Quota, type ThreadMessage, type TriBoite } from '@/lib/mail/imap'
import { buildConversations, htmlToText, maDerniereReponse, type Conversation } from '@/lib/mail/threads'
import { whoIs, type WhoTag } from '@/lib/mail/contacts'
import { proposerRappel, proposerRelance, propositionEcrite, sensReponse } from '@/lib/outreach/relance'
import { renderSentEmail } from '@/lib/outreach/service'
import { garderResume } from '@/lib/mail/resume'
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
const BOXES: BoxKey[] = ['main', 'junk', 'trash']
const accOk = (a: string): a is MailAccountId => (ACCS as string[]).includes(a)
const cleanPath = (p: string) => { if (!p || p.length > 200 || /[\r\n]/.test(p)) throw new Error('Dossier invalide.'); return p }
const cleanUids = (u: number[]) => { const x = u.filter(n => Number.isInteger(n) && n > 0).slice(0, 500); if (!x.length) throw new Error('Aucun message.'); return x }

const mesAdresses = () => accountsFromEnv().map(a => a.email.toLowerCase())

export interface Listed { conversations: Conversation[]; who: Record<string, WhoTag>; errors: ListResult['errors'] }

/** Les conversations d'un coup ; la page les range (à répondre, à relancer, pros…) sans rappeler le serveur. */
export async function listConversations(input: { accounts: string[]; box: string; q: string }): Promise<Res<Listed>> {
  return wrap(async () => {
    const db = await requireAdmin()
    const box = (BOXES as string[]).includes(input.box) ? input.box as BoxKey : 'main'
    const { msgs, errors } = await loadEnvelopes({ accounts: input.accounts.filter(accOk), box, q: String(input.q ?? '') })
    const conversations = buildConversations(msgs, mesAdresses()).slice(0, 400)
    const adresses = conversations.filter(c => !c.automated).map(c => c.other.address ?? '')
    const [a, b] = await Promise.all([whoIs(db, adresses.slice(0, 300)), whoIs(db, adresses.slice(300))])
    const who = { ...a, ...b }
    if (box === 'main' && !input.q && !errors.length && accountsFromEnv().every(x => input.accounts.includes(x.id))) garderResume(conversations, who)
    return { conversations, who, errors }
  })
}

/** E-mail automatique de la prospection, replacé dans l'échange (il n'est pas dans « Envoyés »). */
export interface ProspectionMail { id: string; date: string; subject: string; text: string }

export interface Opened {
  messages: ThreadMessage[]
  prospection: ProspectionMail[]
  who: WhoTag | null
  proposition: { genre: 'reponse' | 'relance' | 'aucune'; objet: string; texte: string; conseil: string | null } | null
}

export async function openConversation(input: { acc: string; address: string | null; subject: string; items: Array<{ acc: string; path: string; uid: number; box: 'in' | 'sent' }> }): Promise<Res<Opened>> {
  return wrap(async () => {
    const db = await requireAdmin()
    if (!accOk(input.acc)) throw new Error('Boîte inconnue.')
    const items = input.items.slice(-30).map(i => {
      if (!accOk(i.acc)) throw new Error('Boîte inconnue.')
      return { acc: i.acc, path: cleanPath(i.path), uid: cleanUids([i.uid])[0], box: i.box === 'sent' ? 'sent' as const : 'in' as const }
    })
    const address = input.address ? String(input.address).slice(0, 200) : null
    const [older, tags] = await Promise.all([
      address ? olderOfThread(input.acc, address, String(input.subject ?? '')).catch(() => []) : Promise.resolve([]),
      address ? whoIs(db, [address]) : Promise.resolve({} as Record<string, WhoTag>),
    ])
    const vus = new Set(items.map(i => `${i.acc}|${i.path}|${i.uid}`))
    const extra = older.filter(m => !vus.has(`${m.acc}|${m.path}|${m.uid}`)).map(m => ({ acc: m.acc, path: m.path, uid: m.uid, box: m.box }))
    const lus = await readThread([...extra, ...items].slice(-40))
    const ids = new Set<string>()
    const messages = lus.filter(m => !m.messageId || (!ids.has(m.messageId) && !!ids.add(m.messageId)))
    if (!messages.length) throw new Error('Message introuvable (déplacé ou supprimé ?).')
    const who = address ? Object.values(tags)[0] ?? null : null

    let prospection: ProspectionMail[] = []
    if (who?.contactId) {
      const { data } = await db.from('outreach_sends').select('id, message_id, sent_at').eq('contact_id', who.contactId).eq('status', 'envoye').not('sequence_id', 'is', null).order('sent_at', { ascending: false }).limit(6)
      const rendus = await Promise.all((data ?? []).filter(x => !x.message_id || !ids.has(x.message_id)).map(async x => {
        const r = await renderSentEmail(db, x.id).catch(() => null)
        return r ? { id: x.id as string, date: new Date(r.sent_at).toISOString(), subject: r.subject, text: r.text.split('\n\n--\n')[0].trim() } : null
      }))
      prospection = rendus.filter((x): x is ProspectionMail => !!x)
    }

    // Réponse ou relance proposée, à relire : seulement pour un pro de la prospection
    let proposition: Opened['proposition'] = null
    if (who?.kind === 'pro' && who.audience && ['a_repondu', 'interesse'].includes(who.stage ?? '')) {
      const recus = messages.filter(m => m.box === 'in')
      const last = messages[messages.length - 1], lastIn = recus[recus.length - 1]
      const moi = maDerniereReponse({ lastFromMe: last.box === 'sent', lastDate: last.date, lastInDate: lastIn?.date ?? null } as Conversation, who)
      const base = { prenom: who.prenom ?? null, audience: who.audience as Audience, ville: who.ville ?? null, objet: last.subject }
      const jours = moi ? Math.floor((Date.now() - new Date(moi).getTime()) / 86400_000) : null
      // D'abord la réponse écrite d'après tout l'échange (migration 229), si rien n'est arrivé depuis
      const { data: ecrit } = await db.from('outreach_contacts').select('proposition').eq('id', who.contactId ?? '').maybeSingle()
      const ecrite = propositionEcrite((ecrit as { proposition?: unknown } | null)?.proposition, last.date)
      const texteRecu = lastIn ? lastIn.main || (lastIn.html ? htmlToText(lastIn.html) : '') : ''
      const refus = ['non', 'stop'].includes(sensReponse(texteRecu))
      if (ecrite && (jours === null || jours >= 5)) proposition = { genre: !ecrite.texte ? 'aucune' : jours === null ? 'reponse' : 'relance', objet: ecrite.objet, texte: ecrite.texte, conseil: ecrite.conseil }
      else if (jours !== null && jours >= 5 && refus) proposition = { genre: 'aucune', objet: last.subject, texte: '', conseil: 'Il a dit non et tu lui as déjà répondu : pas de relance, passe-le en « Pas intéressé ».' }
      else if (jours !== null && jours >= 5) proposition = { genre: 'relance', ...proposerRappel({ ...base, joursDepuisMaReponse: jours }), conseil: null }
      else if (jours === null && lastIn) {
        const p = proposerRelance({ ...base, texteReponse: texteRecu, joursDepuisReponse: 0 })
        proposition = { genre: p.texte ? 'reponse' : 'aucune', objet: p.objet, texte: p.texte, conseil: p.conseil }
      }
    }
    return { messages, prospection, who, proposition }
  })
}

export async function flagMails(acc: string, path: string, uids: number[], flag: 'seen' | 'flagged' | 'answered', on: boolean): Promise<Res<null>> {
  return wrap(async () => {
    await requireAdmin()
    if (!accOk(acc)) throw new Error('Boîte inconnue.')
    await setFlag(acc, cleanPath(path), cleanUids(uids), flag === 'seen' ? '\\Seen' : flag === 'answered' ? '\\Answered' : '\\Flagged', !!on)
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

/** Alertes « nouvel e-mail » : réglage de l'admin connecté, pour lui seul. */
export async function setAlertes(actif: boolean): Promise<Res<null>> {
  return wrap(async () => {
    const db = await requireAdmin()
    const { data: { user } } = await (await createClient()).auth.getUser()
    if (!user) throw new Error('Non authentifié.')
    const { error } = await db.from('admin_mail_alertes').upsert({ user_id: user.id, actif: !!actif, updated_at: new Date().toISOString() })
    if (error) throw new Error('Réglage non enregistré.')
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
