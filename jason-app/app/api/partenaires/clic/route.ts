// POST /api/partenaires/clic : un membre ouvre le lien d'un partenaire. On garde
// le partenaire, la page de l'app et la date, rien sur le membre : session_id
// (colonne obligatoire, partagée avec le site) est tiré au hasard à chaque clic.
// Les clics des admins ne comptent pas.
import { randomUUID } from 'crypto'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { rateLimit } from '@/lib/security/rate-limit'
import { pageDeLApp, partenaireDuLien } from '@/lib/ecosysteme/clics'
import { PARTNERS } from '@/lib/visibility/partners'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  let body: Record<string, unknown> = {}
  try { body = await req.json() } catch { return NextResponse.json({ ok: false }, { status: 400 }) }
  const href = typeof body?.href === 'string' ? body.href : ''
  const page = typeof body?.page === 'string' ? body.page : ''
  const partner = partenaireDuLien(href)
  if (!Object.hasOwn(PARTNERS, partner)) return NextResponse.json({ ok: false }, { status: 400 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ ok: false }, { status: 401 })
  const [rl, { data: profile }] = await Promise.all([
    rateLimit('partenaires:clic', user.id, 30, 60_000),
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
  ])
  if (!rl.allowed || !profile || profile.role === 'admin') return NextResponse.json({ ok: true })

  const { error } = await getServiceClient().from('affiliate_clicks')
    .insert({ session_id: randomUUID(), path: pageDeLApp(page), url: href.slice(0, 500), partner })
  if (error) { console.warn('[partenaires/clic]', error.message); return NextResponse.json({ ok: false }, { status: 500 }) }
  return NextResponse.json({ ok: true })
}
