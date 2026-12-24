// Relevé des statistiques Pinterest (24/12/2026) : à la connexion, puis avec la
// tâche « stats » (deux fois par jour). Sur erreur, les derniers chiffres restent.

import { getServiceClient } from '@/lib/supabase/service'
import { decryptToken, encryptToken } from '@/lib/security/crypto'
import { logger } from '@/lib/logger'
import { getAccount30, getPinterestAccount, listPinStats, refreshPinterestToken, type CompteStat } from './pinterest'

const log = logger('social/pinterest')
export const PINTEREST_COMPTE = 'pinterest_compte'

export async function syncPinterest(): Promise<{ connecte: boolean; epingles?: number }> {
  const db = getServiceClient()
  const { data: acc, error: lecture } = await db.from('social_accounts').select('id, access_token, refresh_token, token_expires_at')
    .eq('platform', 'pinterest').eq('status', 'active').order('updated_at', { ascending: false }).limit(1).maybeSingle()
  if (lecture) throw new Error(lecture.message)
  if (!acc) return { connecte: false }

  let token = decryptToken(acc.access_token as string)
  // Jeton de 30 jours, renouvelé 12 jours avant la fin
  if (acc.refresh_token && acc.token_expires_at && new Date(acc.token_expires_at as string).getTime() - Date.now() < 12 * 86_400_000) {
    try {
      const t = await refreshPinterestToken(decryptToken(acc.refresh_token as string))
      token = t.accessToken
      const { error } = await db.from('social_accounts').update({
        access_token: encryptToken(t.accessToken),
        ...(t.refreshToken ? { refresh_token: encryptToken(t.refreshToken) } : {}),
        token_expires_at: new Date(Date.now() + t.expiresIn * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      }).eq('id', acc.id)
      if (error) log.error('jeton Pinterest renouvelé mais non enregistré', { err: error.message })
    } catch (err) { log.warn('renouvellement Pinterest échoué, jeton actuel utilisé', { err: err instanceof Error ? err.message : String(err) }) }
  }

  const now = new Date().toISOString()
  const pins = await listPinStats(token)
  if (pins.length) {
    const { error } = await db.from('pinterest_pins').upsert(pins.map(p => ({ ...p, releve_le: now })), { onConflict: 'pin_id' })
    if (error) throw new Error(error.message)
  }
  // Totaux du compte : facultatifs, un refus ne perd pas les épingles
  try {
    const [compte, totaux] = await Promise.all([getPinterestAccount(token), getAccount30(token)])
    const value: CompteStat = { ...totaux, abonnes: compte.abonnes, releve_le: now }
    const { error } = await db.from('social_settings').upsert({ key: PINTEREST_COMPTE, value: JSON.stringify(value) }, { onConflict: 'key' })
    if (error) throw new Error(error.message)
  } catch (err) { log.warn('totaux du compte Pinterest non lus', { err: err instanceof Error ? err.message : String(err) }) }
  return { connecte: true, epingles: pins.length }
}
