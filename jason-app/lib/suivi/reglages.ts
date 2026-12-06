import 'server-only'
// Réglages lus en base (table reglages, migration 210) : modifiables sans redéploiement.
import { getServiceClient } from '@/lib/supabase/service'

/** Valeur d'un réglage ; null s'il n'existe pas. `erreur` : lecture impossible (hors table absente). */
export async function lireReglage(cle: string): Promise<{ valeur: string | null; erreur: boolean }> {
  const { data, error } = await getServiceClient().from('reglages').select('valeur').eq('cle', cle).maybeSingle()
  if (error) return { valeur: null, erreur: !/reglages/.test(error.message) }
  return { valeur: (data?.valeur as string | null) ?? null, erreur: false }
}

/** Pause des relances d'hôtes : rien ne part avant cette date (décision de Jason, 06/12/2026) */
export const CLE_PAUSE_RELANCES = 'relances_hote_pause_jusqu_a'

export function relancesEnPause(valeur: string | null, now: Date): boolean {
  if (!valeur) return false
  const t = new Date(valeur).getTime()
  return Number.isFinite(t) && now.getTime() < t
}
