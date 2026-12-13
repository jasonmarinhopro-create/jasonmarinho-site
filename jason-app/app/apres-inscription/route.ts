// Arrivée connectée dans son espace après une inscription GRATUITE depuis le
// site (06/12/2026) : pas de paiement, donc pas de session Stripe comme dans
// /apres-paiement. Le site renvoie ici avec un jeton signé valable 15 minutes
// (lib/pros/jeton-inscription.ts). Le compte doit avoir une fiche gratuite
// créée il y a moins de 30 minutes. Sinon : page de connexion.
import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient, signerAvecCleServeur } from '@/lib/supabase/service'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { METIERS } from '@/lib/pros/metiers'
import { lireJetonInscription } from '@/lib/pros/jeton-inscription'
import { publicOrigin } from '@/lib/http/public-origin'

export const dynamic = 'force-dynamic'
const log = logger('apres-inscription')

export async function GET(req: NextRequest) {
  const login = NextResponse.redirect(new URL('/auth/login', publicOrigin(req)))
  const jeton = lireJetonInscription(req.nextUrl.searchParams.get('t'), signerAvecCleServeur)
  if (!jeton) return login
  const m = METIERS[jeton.kind]
  try {
    const db = getServiceClient()
    const depuis = new Date(Date.now() - 30 * 60_000).toISOString()
    const { data: fiche } = await db.from(m.table).select('id')
      .eq('user_id', jeton.userId).eq('tier', 'gratuit').gte('created_at', depuis).maybeSingle()
    if (!fiche) return login
    const { data: u } = await db.auth.admin.getUserById(jeton.userId)
    const email = u?.user?.email
    if (!email) return login
    const { data: link, error: linkErr } = await db.auth.admin.generateLink({ type: 'magiclink', email })
    const tokenHash = link?.properties?.hashed_token
    if (linkErr || !tokenHash) { log.error('lien de connexion', { err: linkErr?.message }); return login }
    const supabase = await createClient()
    const { error: otpErr } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' })
    if (otpErr) { log.error('connexion après inscription', { err: otpErr.message }); return login }
    return NextResponse.redirect(new URL(`${m.espace}?bienvenue=1&gratuit=1`, publicOrigin(req)))
  } catch (e) {
    log.error('retour d’inscription', { err: e instanceof Error ? e.message : String(e) })
    return login
  }
}
