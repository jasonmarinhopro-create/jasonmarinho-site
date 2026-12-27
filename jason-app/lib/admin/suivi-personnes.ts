import 'server-only'
// « C'est réglé » des pages Hôtes, Pros et Investisseurs (migration
// 20261227_248). Table absente ou illisible : personne n'est retiré.
import type { SupabaseClient } from '@supabase/supabase-js'
import { REGLE_JOURS } from './a-voir'

export async function chargerRegles(db: SupabaseClient, prefixe: 'hote' | 'inv' | 'pro'): Promise<Record<string, string>> {
  const depuis = new Date(Date.now() - REGLE_JOURS * 86_400_000).toISOString()
  try {
    const { data, error } = await db.from('admin_suivi_personnes').select('ref, regle_le').like('ref', `${prefixe}:%`).gte('regle_le', depuis).limit(1000)
    if (error) return {}
    return Object.fromEntries(((data ?? []) as Array<{ ref: string; regle_le: string }>).map(r => [r.ref, r.regle_le]))
  } catch { return {} }
}
