'use server'
// Actions de « Messages à envoyer » (08/12/2026). Client utilisateur (RLS) :
// chaque hôte ne touche que ses lignes.
import { createClient } from '@/lib/supabase/server'
import { MOMENT_BY_KEY, type MomentKey } from '@/lib/messages/sequence'

type Res = { error?: string }

function validMoment(m: string): m is MomentKey { return m in MOMENT_BY_KEY }

export async function markMessageSent(reservationKey: string, moment: string, sent: boolean): Promise<Res> {
  if (!validMoment(moment) || !reservationKey || reservationKey.length > 300) return { error: 'Message inconnu' }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non connecté' }
  const q = sent
    ? supabase.from('message_sends').upsert({ user_id: user.id, reservation_key: reservationKey, moment }, { onConflict: 'user_id,reservation_key,moment' })
    : supabase.from('message_sends').delete().eq('user_id', user.id).eq('reservation_key', reservationKey).eq('moment', moment)
  const { error } = await q
  return error ? { error: error.message } : {}
}

export async function saveMomentSetting(moment: string, patch: { enabled?: boolean; template_id?: string | null }): Promise<Res> {
  if (!validMoment(moment)) return { error: 'Moment inconnu' }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non connecté' }
  const { data: prev } = await supabase.from('message_moments').select('enabled, template_id').eq('user_id', user.id).eq('moment', moment).maybeSingle()
  const row = {
    user_id: user.id, moment,
    enabled: patch.enabled ?? prev?.enabled ?? true,
    template_id: patch.template_id !== undefined ? patch.template_id : (prev?.template_id ?? null),
    updated_at: new Date().toISOString(),
  }
  const { error } = await supabase.from('message_moments').upsert(row, { onConflict: 'user_id,moment' })
  return error ? { error: error.message } : {}
}
