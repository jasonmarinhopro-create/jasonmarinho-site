// GET /api/social/callback/youtube
// Retour de la connexion YouTube (22/12/2026) : échange le code contre un jeton
// (1 heure) et un jeton de renouvellement, lit la chaîne et l'enregistre
// (social_accounts, plateforme « youtube », jetons chiffrés).

import { getServiceClient as serviceClient } from '@/lib/supabase/service'
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { exchangeYouTubeCode, getMyChannel } from '@/lib/social/youtube'
import { encryptToken } from '@/lib/security/crypto'
import { logger } from '@/lib/logger'
import { publicOrigin } from '@/lib/http/public-origin'

const log = logger('api/social/callback/youtube')
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'
const ADMIN_SOCIAL_URL = `${APP_URL}/dashboard/admin/social`

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/auth/login', publicOrigin(req)))
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') return NextResponse.redirect(new URL('/dashboard', publicOrigin(req)))

  const sp = req.nextUrl.searchParams
  const fail = (m: string) => NextResponse.redirect(`${ADMIN_SOCIAL_URL}?youtube_error=${encodeURIComponent(m)}`)
  if (sp.get('error')) return fail(sp.get('error') || 'refus')
  const code = sp.get('code')
  const state = sp.get('state')
  const cookieStore = await cookies()
  const expected = cookieStore.get('youtube_oauth_state')?.value
  cookieStore.delete('youtube_oauth_state')
  if (!code || !state || !expected || state !== expected) return fail('state_invalide')

  try {
    const tok = await exchangeYouTubeCode(code, `${APP_URL}/api/social/callback/youtube`)
    if (!tok.refreshToken) return fail('Google n’a pas donné d’accès hors ligne : retire l’accès de l’application dans ton compte Google, puis reconnecte')
    const ch = await getMyChannel(tok.accessToken)
    const { error } = await serviceClient().from('social_accounts').upsert({
      user_id: user.id, platform: 'youtube', external_account_id: ch.id, display_name: ch.title,
      access_token: encryptToken(tok.accessToken), refresh_token: encryptToken(tok.refreshToken),
      token_expires_at: new Date(Date.now() + tok.expiresIn * 1000).toISOString(),
      status: 'active', updated_at: new Date().toISOString(),
    }, { onConflict: 'platform,external_account_id' })
    if (error) throw new Error(error.message)
    return NextResponse.redirect(`${ADMIN_SOCIAL_URL}?youtube_connected=1`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    log.error('callback YouTube échoué', { err: message.slice(0, 200) })
    return fail(message)
  }
}
