'use server'

// Actions communes aux pages Hôtes, Pros et Investisseurs (27/12/2026).
import { revalidatePath } from 'next/cache'
import { getServiceClient } from '@/lib/supabase/service'
import { getProfile, invalidateProfileCache } from '@/lib/queries/profile'

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const REF = new RegExp(`^(hote|inv|pro:(photographer|cleaner|depannage)):${UUID}$`, 'i')
type Res = { error?: string }

const estAdmin = async () => (await getProfile())?.role === 'admin'

/** « C'est réglé » : la personne quitte « À voir en premier » pendant 14 jours */
export async function marquerRegle(ref: string): Promise<Res> {
  if (!(await estAdmin())) return { error: 'Accès refusé' }
  if (!REF.test(ref)) return { error: 'Personne inconnue' }
  const { error } = await getServiceClient().from('admin_suivi_personnes').upsert({ ref, regle_le: new Date().toISOString() })
  return error ? { error: 'Pas enregistré, réessaie dans un instant.' } : {}
}

/** Compte mis à part : hors des chiffres et des relances, plus aucune nouveauté annoncée */
export async function mettreAPart(userId: string, valeur: boolean): Promise<Res> {
  if (!(await estAdmin())) return { error: 'Accès refusé' }
  if (!new RegExp(`^${UUID}$`, 'i').test(userId)) return { error: 'Personne inconnue' }
  const { error } = await getServiceClient().from('profiles').update({ masquer_annonces_formations: valeur }).eq('id', userId).neq('role', 'admin')
  if (error) return { error: error.message }
  invalidateProfileCache(userId)
  revalidatePath('/dashboard/admin/membres')
  revalidatePath('/dashboard/admin/investisseurs')
  return {}
}
