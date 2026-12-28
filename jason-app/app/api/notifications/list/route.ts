// Cloche de la personne connectée : « À faire » (calculé) et « Ce qui s'est
// passé » (alertes, Questions & réponses, nouveautés).
import { NextResponse } from 'next/server'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { chargerAFaire, phraseCalme } from '@/lib/notifications/afaire-load'
import { loadFeed } from '@/lib/notifications/feed'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const profile = await getProfile()
  if (!profile) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
  const limit = Math.min(100, Math.max(1, parseInt(new URL(req.url).searchParams.get('limit') ?? '15', 10) || 15))
  const db = await createClient()
  const [todos, feed] = await Promise.all([chargerAFaire(db, profile.userId, profile.role), loadFeed({ limit })])
  const calme = todos.length ? '' : await phraseCalme(db, profile.userId, profile.role)
  return NextResponse.json({ todos, items: feed.items, today: feed.today, calme }, { headers: { 'Cache-Control': 'no-store' } })
}
