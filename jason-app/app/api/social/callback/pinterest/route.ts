// GET /api/social/callback/pinterest
// Retour de la connexion Pinterest (24/12/2026) : échange le code contre un
// jeton (30 jours, renouvelé tout seul), enregistre le compte (jetons chiffrés),
// puis relève les chiffres une première fois.

import { getServiceClient as serviceClient } from '@/lib/supabase/service'
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { exchangePinterestCode, getPinterestAccount } from '@/lib/social/pinterest'
import { syncPinterest } from '@/lib/social/pinterest-sync'
import { encryptToken } from '@/lib/security/crypto'
import { logger } from '@/lib/logger'
import { publicOrigin } from '@/lib/http/public-origin'

const log = logger('api/social/callback/pinterest')
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'
const ADMIN_SOCIAL_URL = `${APP_URL}/dashboard/admin/social`

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/auth/login', publicOrigin(req)))

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') return NextResponse.redirect(new URL('/dashboard', publicOrigin(req)))

  const sp = req.nextUrl.searchParams
  const fail = (m: string) => NextResponse.redirect(`${ADMIN_SOCIAL_URL}?pinterest_error=${encodeURIComponent(m)}`)
  if (sp.get('error')) return fail(sp.get('error_description') || sp.get('error') || 'refus')

  const code = sp.get('code')
  const state = sp.get('state')
  const cookieStore = await cookies()
  const expected = cookieStore.get('pinterest_oauth_state')?.value
  cookieStore.delete('pinterest_oauth_state')
  if (!code || !state || !expected || state !== expected) return fail('state_invalide')

  try {
    const tok = await exchangePinterestCode(code, `${APP_URL}/api/social/callback/pinterest`)
    const me = await getPinterestAccount(tok.accessToken)
    const { error } = await serviceClient().from('social_accounts').upsert({
      user_id: user.id,
      platform: 'pinterest',
      external_account_id: me.id,
      display_name: `@${me.username}`,
      access_token: encryptToken(tok.accessToken),
      refresh_token: tok.refreshToken ? encryptToken(tok.refreshToken) : null,
      token_expires_at: tok.expiresIn ? new Date(Date.now() + tok.expiresIn * 1000).toISOString() : null,
      status: 'active',
      updated_at: new Date().toISOString(),
    }, { onConflict: 'platform,external_account_id' })
    if (error) throw new Error(error.message)
    // Compte enregistré : un relevé en échec sera refait par la tâche du jour
    await syncPinterest().catch(err => log.warn('premier relevé Pinterest échoué', { err: err instanceof Error ? err.message.slice(0, 200) : String(err) }))
    return NextResponse.redirect(`${ADMIN_SOCIAL_URL}?pinterest_connected=1&reseau=pinterest`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    log.error('callback Pinterest échoué', { err: message.slice(0, 200) })
    return fail(message)
  }
}
