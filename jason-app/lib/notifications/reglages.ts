import 'server-only'
// Réglages des notifications (migration 254) : ce qui sonne sur le téléphone et
// ce qui part tout seul. Valeurs par défaut tant que la ligne ou la table manque.
import type { SupabaseClient } from '@supabase/supabase-js'
import { REGLAGES_TEL_DEFAUT, type ReglagesTel } from './push-rules'

export interface Reglages extends ReglagesTel { auto_arrivee: boolean; auto_contrat: boolean; auto_devis: boolean }
export const REGLAGES_DEFAUT: Reglages = { ...REGLAGES_TEL_DEFAUT, auto_arrivee: false, auto_contrat: false, auto_devis: false }

export async function lireReglages(db: SupabaseClient, userId: string): Promise<Reglages> {
  const { data } = await db.from('notification_reglages').select('tel_actions, tel_nouvelles, tel_resume, auto_arrivee, auto_contrat, auto_devis').eq('user_id', userId).maybeSingle()
  return { ...REGLAGES_DEFAUT, ...((data as Partial<Reglages> | null) ?? {}) }
}
