// GET /api/social/callback/linkedin
// Retour de la connexion LinkedIn : échange le code, cherche les pages dont
// le membre est administrateur et enregistre chacune (social_accounts,
// plateforme « linkedin », jeton chiffré). Jeton valable 60 jours : sa date
// de fin est gardée pour prévenir avant expiration.

import { getServiceClient as serviceClient } from '@/lib/supabase/service'
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { exchangeLinkedInCode, getAdministeredOrganizations, isGuidhotePage } from '@/lib/social/linkedin'
import { encryptToken } from '@/lib/security/crypto'
import { logger } from '@/lib/logger'
import { publicOrigin } from '@/lib/http/public-origin'

const log = logger('api/social/callback/linkedin')
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'
const ADMIN_SOCIAL_URL = `${APP_URL}/dashboard/admin/social`

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.redirect(new URL('/auth/login', publicOrigin(req)))

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') return NextResponse.redirect(new URL('/dashboard', publicOrigin(req)))

  const sp = req.nextUrl.searchParams
  const fail = (m: string) => NextResponse.redirect(`${ADMIN_SOCIAL_URL}?linkedin_error=${encodeURIComponent(m)}`)
  if (sp.get('error')) return fail(sp.get('error_description') || sp.get('error') || 'refus')

  const code = sp.get('code')
  const state = sp.get('state')
  const cookieStore = await cookies()
  const expected = cookieStore.get('linkedin_oauth_state')?.value
  cookieStore.delete('linkedin_oauth_state')
  if (!code || !state || !expected || state !== expected) return fail('state_invalide')

  try {
    const tok = await exchangeLinkedInCode(code, `${APP_URL}/api/social/callback/linkedin`)
    // Seule la page Guidhôte est enregistrée (Jason administre aussi Driing : jamais de publication dessus)
    const vues = await getAdministeredOrganizations(tok.accessToken)
    const orgs = vues.filter(isGuidhotePage)
    if (!orgs.length) return fail(`ce compte LinkedIn ${vues.length ? `gère ${vues.map(o => o.name).join(', ')}, mais pas Guidhôte` : 'ne gère aucune page'}. L’ancienne connexion reste en place, rien n’est perdu.`)
    const db = serviceClient()
    const expires = tok.expiresIn ? new Date(Date.now() + tok.expiresIn * 1000).toISOString() : null
    for (const org of orgs) {
      const { error } = await db.from('social_accounts').upsert({
        user_id: user.id,
        platform: 'linkedin',
        external_account_id: org.id,
        display_name: org.name,
        access_token: encryptToken(tok.accessToken),
        refresh_token: tok.refreshToken ? encryptToken(tok.refreshToken) : null,
        token_expires_at: expires,
        status: 'active',
        updated_at: new Date().toISOString(),
      }, { onConflict: 'platform,external_account_id' })
      if (error) throw new Error(error.message)
    }
    return NextResponse.redirect(`${ADMIN_SOCIAL_URL}?linkedin_connected=${orgs.length}`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    log.error('callback LinkedIn échoué', { err: message.slice(0, 200) })
    return fail(message)
  }
}
