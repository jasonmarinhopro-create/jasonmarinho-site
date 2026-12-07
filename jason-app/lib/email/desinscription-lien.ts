import 'server-only'
// Désinscription des e-mails de suivi (relance de l'hôte, demandes d'avis,
// parrainage), 06/12/2026. Le jeton est l'adresse signée (lib/liens-signes.ts) ;
// la désinscription rejoint la liste d'opposition commune (outreach_suppressions),
// lue avant chaque envoi. Page : /desinscription/e/[token].
import { signerLien, verifierLien, emailVersPart, partVersEmail } from '@/lib/liens-signes'
import { memberMailSecret } from '@/lib/admin/member-mail-secret'
import type { SupabaseClient } from '@supabase/supabase-js'

const APP = 'https://app.jasonmarinho.com'

export function lienDesinscription(email: string): string {
  const exp = new Date(Date.now() + 5 * 365 * 86_400_000)
  return `${APP}/desinscription/e/${signerLien('desinscription', [emailVersPart(email)], exp, memberMailSecret())}`
}

export function emailDuLien(token: string): string | null {
  const v = verifierLien('desinscription', token, 1, memberMailSecret())
  if (!v.ok) return null
  const e = partVersEmail(v.parts[0])
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null
}

/** En-têtes de désinscription en un clic (RFC 8058) */
export function entetesDesinscription(email: string): Record<string, string> {
  const token = signerLien('desinscription', [emailVersPart(email)], new Date(Date.now() + 5 * 365 * 86_400_000), memberMailSecret())
  return { 'List-Unsubscribe': `<${APP}/api/outreach/unsubscribe?e=${token}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
}

/** L'adresse s'est-elle désinscrite (ou a-t-elle rebondi) ? En cas d'erreur de lecture : on n'envoie pas. */
export async function estDesinscrit(db: SupabaseClient, email: string): Promise<boolean> {
  const { data, error } = await db.from('outreach_suppressions').select('email_norm').eq('email_norm', email.trim().toLowerCase()).limit(1)
  if (error) return true
  return !!data?.length
}
