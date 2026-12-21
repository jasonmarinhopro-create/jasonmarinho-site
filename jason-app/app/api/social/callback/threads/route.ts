// GET /api/social/callback/threads
// Retour de la connexion Threads (22/12/2026) : échange le code contre un
// jeton long (60 jours), lit le compte et l'enregistre (social_accounts,
// plateforme « threads », jeton chiffré, date de fin gardée).

import { getServiceClient as serviceClient } from '@/lib/supabase/service'
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { exchangeThreadsCode, getThreadsProfile } from '@/lib/social/threads'
import { encryptToken } from '@/lib/security/crypto'
import { logger } from '@/lib/logger'
import { publicOrigin } from '@/lib/http/public-origin'

const log = logger('api/social/callback/threads')
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'
const ADMIN_SOCIAL_URL = `${APP_URL}/dashboard/admin/social`

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/auth/login', publicOrigin(req)))

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') return NextResponse.redirect(new URL('/dashboard', publicOrigin(req)))

  const sp = req.nextUrl.searchParams
  const fail = (m: string) => NextResponse.redirect(`${ADMIN_SOCIAL_URL}?threads_error=${encodeURIComponent(m)}`)
  if (sp.get('error')) return fail(sp.get('error_description') || sp.get('error') || 'refus')

  // Threads ajoute parfois « #_ » à la fin du code
  const code = sp.get('code')?.replace(/#_$/, '')
  const state = sp.get('state')
  const cookieStore = await cookies()
  const expected = cookieStore.get('threads_oauth_state')?.value
  cookieStore.delete('threads_oauth_state')
  if (!code || !state || !expected || state !== expected) return fail('state_invalide')

  try {
    const tok = await exchangeThreadsCode(code, `${APP_URL}/api/social/callback/threads`)
    const me = await getThreadsProfile(tok.accessToken)
    const { error } = await serviceClient().from('social_accounts').upsert({
      user_id: user.id,
      platform: 'threads',
      external_account_id: me.id,
      display_name: `@${me.username}`,
      access_token: encryptToken(tok.accessToken),
      refresh_token: null,
      token_expires_at: tok.expiresIn ? new Date(Date.now() + tok.expiresIn * 1000).toISOString() : null,
      status: 'active',
      updated_at: new Date().toISOString(),
    }, { onConflict: 'platform,external_account_id' })
    if (error) throw new Error(error.message)
    return NextResponse.redirect(`${ADMIN_SOCIAL_URL}?threads_connected=1`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    log.error('callback Threads échoué', { err: message.slice(0, 200) })
    return fail(message)
  }
}
