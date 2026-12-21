// GET /api/social/connect/threads
// Démarre la connexion du compte Threads de Guidhôte (22/12/2026). Admin
// seulement. Même principe que Meta : state anti-CSRF en cookie httpOnly,
// vérifié au retour.

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { randomBytes } from 'crypto'
import { createClient } from '@/lib/supabase/server'
import { buildThreadsAuthorizeUrl } from '@/lib/social/threads'
import { publicOrigin } from '@/lib/http/public-origin'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/auth/login', publicOrigin(req)))

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') return NextResponse.redirect(new URL('/dashboard', publicOrigin(req)))

  if (!process.env.THREADS_APP_ID || !process.env.THREADS_APP_SECRET) {
    return NextResponse.redirect(`${APP_URL}/dashboard/admin/social?threads_error=${encodeURIComponent('Clés de l’application Threads absentes du serveur (THREADS_APP_ID, THREADS_APP_SECRET)')}`)
  }

  const state = randomBytes(16).toString('hex')
  const cookieStore = await cookies()
  cookieStore.set('threads_oauth_state', state, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600, path: '/' })
  return NextResponse.redirect(buildThreadsAuthorizeUrl(`${APP_URL}/api/social/callback/threads`, state))
}
