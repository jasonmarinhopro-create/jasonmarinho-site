// Dernier résumé des boîtes, gardé en mémoire du serveur (jamais dans Supabase) :
// l'accueil de l'admin et les menus l'affichent sans attendre les boîtes.
// Rafraîchi par la tâche des 5 minutes et à chaque ouverture de l'onglet Mails.
import 'server-only'
import { getServiceClient } from '@/lib/supabase/service'
import { whoIs, type WhoTag } from './contacts'
import { accountsFromEnv, loadEnvelopes } from './imap'
import { poserResume, resumeConnu } from './resume-etat'
import { resumeDe, type ResumeMails } from './resume-pure'
import { buildConversations, type Conversation } from './threads'

// globalThis : chaque route a sa propre copie des modules
const G = globalThis as typeof globalThis & { __mailsResumeJob?: Promise<ResumeMails | null> }
const FRAIS = 10 * 60_000

export function garderResume(convs: Conversation[], who: Record<string, WhoTag>) { poserResume(resumeDe(convs, who)) }

export async function rafraichirResume(): Promise<ResumeMails | null> {
  if (G.__mailsResumeJob) return G.__mailsResumeJob
  const job = (async () => {
    const comptes = accountsFromEnv()
    if (!comptes.length) return null
    const { msgs, errors } = await loadEnvelopes({ accounts: comptes.map(a => a.id), box: 'main', q: '' })
    // Une boîte illisible donnerait un compte faux : on garde le résumé d'avant
    if (errors.length) return null
    const convs = buildConversations(msgs, comptes.map(a => a.email.toLowerCase())).slice(0, 400)
    const adr = convs.filter(c => !c.automated).map(c => c.other.address ?? '')
    const db = getServiceClient()
    const [a, b] = await Promise.all([whoIs(db, adr.slice(0, 300)), whoIs(db, adr.slice(300))])
    garderResume(convs, { ...a, ...b })
    return resumeConnu()
  })().catch(() => null)
  G.__mailsResumeJob = job
  try { return await job } finally { G.__mailsResumeJob = undefined }
}

/** Résumé récent, sinon relu (8 s au plus ; à défaut, le dernier connu). */
export async function lireResume(): Promise<ResumeMails | null> {
  const r = resumeConnu()
  if (r && Date.now() - r.at < FRAIS) return r
  return await Promise.race([rafraichirResume(), new Promise<null>(res => setTimeout(() => res(null), 8000))]) ?? r
}
