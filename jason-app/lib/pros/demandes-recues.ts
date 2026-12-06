import 'server-only'
// Demandes reçues d'un pro, avec les aperçus verrouillés (offre des pros,
// 06/12/2026). Lecture par le client du pro (règles d'accès : seulement sa
// fiche) ; l'état des demandes verrouillées (fermée ou non) est lu par le
// serveur, filtré sur les demandes de ce pro, sans aucune coordonnée.
import type { SupabaseClient } from '@supabase/supabase-js'
import { getServiceClient } from '@/lib/supabase/service'
import { deblocable, type ApercuDemande } from '@/lib/demandes/rules'
import { logger } from '@/lib/logger'
import { METIERS, type ProKind } from './metiers'
import type { ProContact } from '@/components/pros/DemandesRecues'

const log = logger('pros/demandes-recues')
const BASE = 'id, contact_name, contact_email, contact_phone, message, status, pro_notes, created_at'

export async function chargerDemandesRecues(db: SupabaseClient, kind: ProKind, proId: string): Promise<{ contacts: ProContact[]; gratuit: boolean }> {
  const m = METIERS[kind]
  const q = (cols: string) => db.from(m.contactsTable).select(cols).eq(m.idColumn, proId).order('created_at', { ascending: false }).limit(200)
  let res = await q(`${BASE}, verrouillee, apercu, demande_id`)
  // Migration 206 pas encore passée : comme avant
  if (res.error) res = await q(BASE)
  if (res.error) log.error('lecture des demandes', { kind, err: res.error.message })
  const rows = (res.data ?? []) as unknown as Array<ProContact & { verrouillee?: boolean; apercu?: ApercuDemande | null; demande_id?: string | null }>

  const { data: f } = await db.from(m.table).select('tier').eq('id', proId).maybeSingle()
  const gratuit = (f as { tier?: string } | null)?.tier === 'gratuit'

  const ids = [...new Set(rows.filter(r => r.verrouillee && r.demande_id).map(r => r.demande_id as string))]
  const etats = new Map<string, { status: string | null; host_closed_at: string | null }>()
  if (ids.length) {
    const { data } = await getServiceClient().from('demandes_hotes').select('id, status, host_closed_at').in('id', ids)
    for (const d of (data ?? []) as Array<{ id: string; status: string | null; host_closed_at: string | null }>) etats.set(d.id, d)
  }
  const now = new Date()
  const contacts = rows.map(r => r.verrouillee
    ? { ...r, verrouillee: true, deblocable: deblocable(r.created_at, r.demande_id ? etats.get(r.demande_id) ?? { status: 'close' } : null, now) }
    : { ...r, verrouillee: false })
  return { contacts, gratuit }
}
