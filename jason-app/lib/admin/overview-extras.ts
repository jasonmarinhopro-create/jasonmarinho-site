// Chiffres des cartes Prospection, Réseaux sociaux et QG de la Vue d'ensemble
// (22/12/2026). Quatre lectures courtes, gardées 5 minutes (tag
// admin-overview, vidé par les actions admin). Une lecture qui échoue donne
// null (la carte affiche « – ») et l'ensemble n'est pas gardé en cache.
import 'server-only'
import { unstable_cache } from 'next/cache'
import { getServiceClient } from '@/lib/supabase/service'

export interface OverviewExtras {
  outreachSent7: number | null
  outreachErrors7: number | null
  outreachRunning: number | null
  socialPosts: Array<{ scheduled_at: string | null; status: string; platforms?: string[] | null; body?: string | null }> | null
  demandesOpen: number | null
}

class IncompleteRead extends Error { constructor(public value: OverviewExtras) { super('lecture incomplète') } }

const load = unstable_cache(async (): Promise<OverviewExtras> => {
  const db = getServiceClient()
  const week = new Date(Date.now() - 7 * 86_400_000).toISOString()
  const socialFrom = new Date(Date.now() - 8 * 86_400_000).toISOString()
  const socialTo = new Date(Date.now() + 86_400_000).toISOString()
  const [sent, errors, running, social, demandes] = await Promise.all([
    db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'envoye').gte('sent_at', week),
    db.from('outreach_sends').select('id', { count: 'exact', head: true }).eq('status', 'erreur').gte('sent_at', week),
    db.from('outreach_enrollments').select('id', { count: 'exact', head: true }).eq('status', 'en_cours'),
    db.from('social_posts').select('scheduled_at, status, platforms, body').gte('scheduled_at', socialFrom).lte('scheduled_at', socialTo).limit(300),
    db.from('demandes_hotes').select('id', { count: 'exact', head: true }).is('admin_done_at', null),
  ])
  const value: OverviewExtras = {
    outreachSent7: sent.error ? null : sent.count ?? 0,
    outreachErrors7: errors.error ? null : errors.count ?? 0,
    outreachRunning: running.error ? null : running.count ?? 0,
    socialPosts: social.error ? null : (social.data ?? []) as OverviewExtras['socialPosts'],
    demandesOpen: demandes.error ? null : demandes.count ?? 0,
  }
  // Une lecture manquante : rendu quand même, mais pas gardé en cache
  if (sent.error || errors.error || running.error || social.error || demandes.error) throw new IncompleteRead(value)
  return value
}, ['admin-overview-extras-v2'], { revalidate: 300, tags: ['admin-overview'] })

export async function getOverviewExtras(): Promise<OverviewExtras> {
  try {
    return await load()
  } catch (e) {
    if (e instanceof IncompleteRead) return e.value
    return { outreachSent7: null, outreachErrors7: null, outreachRunning: null, socialPosts: null, demandesOpen: null }
  }
}
