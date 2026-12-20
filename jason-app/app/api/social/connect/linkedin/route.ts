// GET /api/social/connect/linkedin
// Démarre la connexion de la page entreprise LinkedIn (20/12/2026). Admin
// seulement. Même principe que Meta : state anti-CSRF en cookie httpOnly,
// vérifié au retour.

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { randomBytes } from 'crypto'
import { createClient } from '@/lib/supabase/server'
import { buildLinkedInAuthorizeUrl } from '@/lib/social/linkedin'
import { publicOrigin } from '@/lib/http/public-origin'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/auth/login', publicOrigin(req)))

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') return NextResponse.redirect(new URL('/dashboard', publicOrigin(req)))

  if (!process.env.LINKEDIN_CLIENT_ID || !process.env.LINKEDIN_CLIENT_SECRET) {
    return NextResponse.redirect(`${APP_URL}/dashboard/admin/social?linkedin_error=${encodeURIComponent('Clés de l’application LinkedIn absentes du serveur (LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET)')}`)
  }

  const state = randomBytes(16).toString('hex')
  const cookieStore = await cookies()
  cookieStore.set('linkedin_oauth_state', state, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600, path: '/' })
  return NextResponse.redirect(buildLinkedInAuthorizeUrl(`${APP_URL}/api/social/callback/linkedin`, state))
}
