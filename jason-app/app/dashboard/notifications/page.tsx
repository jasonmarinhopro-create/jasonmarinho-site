import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { loadFeed } from '@/lib/notifications/feed'
import { chargerAFaire, enModeAdmin, phraseCalme } from '@/lib/notifications/afaire-load'
import { lireReglages } from '@/lib/notifications/reglages'
import { createClient } from '@/lib/supabase/server'
import { vapidPublicKey } from '@/lib/notifications/push'
import { KINDS, METIERS } from '@/lib/pros/metiers'
import NotificationsView from './NotificationsView'

// Toujours l'état réel. Les règles qui créent les alertes ne bloquent pas
// l'affichage : la cloche les lance en tâche de fond.
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Notifications' }

export default async function NotificationsPage() {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  const db = await createClient(), id = profile.userId
  const [todos, feed, reglages, appareils, logements, ...fiches] = await Promise.all([
    chargerAFaire(db, id, profile.role),
    loadFeed({ limit: 60 }),
    lireReglages(db, id),
    // Appareils abonnés aux notifications sur le téléphone (migration 119)
    db.from('push_subscriptions').select('id', { count: 'exact', head: true }).eq('user_id', id),
    db.from('logements').select('id', { count: 'exact', head: true }).eq('user_id', id),
    ...KINDS.map(k => db.from(METIERS[k].table).select('id', { count: 'exact', head: true }).eq('user_id', id)),
  ])
  const pro = fiches.some(f => (f.count ?? 0) > 0)
  return (
    <NotificationsView
      todos={todos} items={feed.items} today={feed.today} calme={todos.length ? '' : await phraseCalme(db, id, profile.role)}
      reglages={reglages} appareils={appareils.count ?? 0} cle={vapidPublicKey()}
      auto={enModeAdmin(profile.role) ? null : { hote: (logements.count ?? 0) > 0 || !pro, pro }}
    />
  )
}
