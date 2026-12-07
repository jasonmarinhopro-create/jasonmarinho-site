'use server'
// Modération des avis signalés (06/12/2026) : Jason garde ou retire l'avis.
// Admin seulement, rôle vérifié côté serveur avant toute écriture.
import { revalidatePath, revalidateTag } from 'next/cache'
import { getProfile } from '@/lib/queries/profile'
import { modererAvis } from '@/lib/avis/serveur'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function modererAvisAction(id: string, decision: 'garder' | 'retirer'): Promise<{ ok: true } | { error: string }> {
  const me = await getProfile()
  if (me?.role !== 'admin') return { error: 'Accès refusé.' }
  if (!UUID.test(id) || (decision !== 'garder' && decision !== 'retirer')) return { error: 'Demande invalide.' }
  if (!(await modererAvis(id, decision))) return { error: 'Enregistrement impossible.' }
  revalidateTag('admin-suivi')
  revalidatePath('/dashboard/admin/suivi')
  return { ok: true }
}
