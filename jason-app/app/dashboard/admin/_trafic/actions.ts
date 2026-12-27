'use server'

// « C'est fait » sur un conseil de Trafic & SEO (migration 20261227_250).
import { getServiceClient } from '@/lib/supabase/service'
import { getProfile } from '@/lib/queries/profile'

export async function marquerConseil(ref: string, semaine: string, fait: boolean): Promise<{ error?: string }> {
  if ((await getProfile())?.role !== 'admin') return { error: 'Accès refusé' }
  if (!/^[a-z]+:.{1,400}$/.test(ref) || !/^\d{4}-\d{2}-\d{2}$/.test(semaine)) return { error: 'Conseil inconnu' }
  const { error } = await getServiceClient().from('admin_conseils')
    .upsert({ ref, semaine, regle_le: fait ? new Date().toISOString() : null, regle_semaine: fait ? semaine : null })
  return error ? { error: 'Pas enregistré, réessaie dans un instant.' } : {}
}
