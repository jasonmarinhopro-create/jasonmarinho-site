'use server'

// QG : suivi des demandes d'hôtes (vue, note interne, traitée, envoi à un pro).
// Admin seulement, service role après vérification du rôle.

import { revalidatePath, revalidateTag } from 'next/cache'
import { getProfile } from '@/lib/queries/profile'
import { getServiceClient } from '@/lib/supabase/service'
import { envoyerAUnPro } from '@/lib/demandes/send'

async function requireAdmin(): Promise<boolean> {
  const profile = await getProfile()
  return profile?.role === 'admin'
}

async function update(id: string, values: Record<string, unknown>): Promise<{ ok: true } | { error: string }> {
  if (!(await requireAdmin())) return { error: 'Accès refusé.' }
  const { error } = await getServiceClient().from('demandes_hotes').update(values).eq('id', id)
  if (error) return { error: 'L’enregistrement n’est pas passé. Essaie encore dans un instant.' }
  return { ok: true }
}

const rafraichir = () => { revalidatePath('/dashboard/admin/qg'); revalidateTag('admin-qg-count') }

export async function saveDemandeNote(id: string, note: string) {
  return update(id, { admin_note: note.trim().slice(0, 4000) || null })
}

/** « C'est réglé » */
export async function reglerDemande(id: string) {
  const now = new Date().toISOString()
  const res = await update(id, { admin_done_at: now, admin_seen_at: now })
  if ('ok' in res) rafraichir()
  return res
}

/** Rouvrir une demande réglée ou rangée toute seule (7 jours de plus avant d'être rangée à nouveau) */
export async function rouvrirDemande(id: string) {
  const res = await update(id, { admin_done_at: null, classee_at: null, admin_attente_at: null, rouverte_at: new Date().toISOString() })
  if ('ok' in res) rafraichir()
  return res
}

/** Laisser la demande attendre qu'un pro s'inscrive dans la zone (30 jours après sa réception) */
export async function attendreUnPro(id: string) {
  const res = await update(id, { admin_attente_at: new Date().toISOString() })
  if ('ok' in res) rafraichir()
  return res
}

export async function sendDemandeToPro(id: string, proId: string) {
  if (!(await requireAdmin())) return { error: 'Accès refusé.' }
  const res = await envoyerAUnPro(id, proId)
  if ('ok' in res) rafraichir()
  return res
}
