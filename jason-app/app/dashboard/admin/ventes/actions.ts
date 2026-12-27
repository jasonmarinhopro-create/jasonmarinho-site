'use server'
// Coûts de la page Ventes (table admin_couts). Rôle admin vérifié avant toute écriture.
import { revalidatePath } from 'next/cache'
import { getProfile } from '@/lib/queries/profile'
import { getServiceClient } from '@/lib/supabase/service'
import { lireCout } from '@/lib/admin/couts'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
type Res = { ok: true } | { error: string }
const RATE: Res = { error: 'L’enregistrement n’est pas passé. Essaie encore dans un instant.' }

async function admin(): Promise<boolean> { return (await getProfile())?.role === 'admin' }

export async function enregistrerCout(id: string | null, x: { nom: string; montant: string; periode: string; detail: string }): Promise<Res> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  if (id !== null && !UUID.test(id)) return RATE
  const l = lireCout(x)
  if (!l.ok) return { error: l.erreur }
  const t = getServiceClient().from('admin_couts')
  const { error } = id ? await t.update({ ...l.cout, updated_at: new Date().toISOString() }).eq('id', id) : await t.insert(l.cout)
  if (error) return RATE
  revalidatePath('/dashboard/admin/ventes')
  return { ok: true }
}

export async function supprimerCout(id: string): Promise<Res> {
  if (!(await admin())) return { error: 'Accès refusé.' }
  if (!UUID.test(id)) return RATE
  const { error } = await getServiceClient().from('admin_couts').delete().eq('id', id)
  if (error) return RATE
  revalidatePath('/dashboard/admin/ventes')
  return { ok: true }
}
