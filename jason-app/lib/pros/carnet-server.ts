import 'server-only'
// « Mes clients » : lecture du carnet et de l'histoire de chaque client, passage
// automatique de prospect à client (23/12/2026).
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { METIERS, type ProKind } from './metiers'
import type { ProClient } from '@/components/pros/ClientsCrm'
import type { CarnetAvis, CarnetDemande, CarnetDoc } from './carnet'

const CLIENT = 'id, nom, email, telephone, ville, logement, statut, notes, created_at, source_contact_id'
export const MAX_CLIENTS = 1000

/** Client utilisateur (RLS : le pro connecté) ; les avis, fermés aux comptes, passent par le service role filtré sur ce pro */
export async function chargerCarnet(kind: ProKind, proId: string) {
  const m = METIERS[kind]
  const db = await createClient()
  const lire = (cols: string) => db.from('pro_clients').select(cols).eq('owner_kind', kind).eq('owner_id', proId).order('created_at', { ascending: false }).limit(MAX_CLIENTS)
  const [clients, docs, demandes, avis] = await Promise.all([
    // Colonne de la migration 232 : sans elle, le reste marche pareil
    lire(`${CLIENT}, recontacte_at`).then(r => (r.error ? lire(CLIENT) : r)),
    db.from('pro_documents').select('id, status, number, title, total_ttc, client_id, client_email, client_name, issue_date, valid_until, sent_at, accepted_at, refused_at, created_at, public_token')
      .eq('owner_kind', kind).eq('owner_id', proId).eq('kind', 'devis').neq('status', 'brouillon').order('created_at', { ascending: false }).limit(1000),
    db.from(m.contactsTable).select('id, created_at, contact_email, message').eq(m.idColumn, proId).not('contact_email', 'is', null).order('created_at', { ascending: false }).limit(500),
    getServiceClient().from('avis_pros').select('note, created_at, mises_en_relation(hote_email)').eq('pro_kind', kind).eq('pro_id', proId).eq('statut', 'publie').limit(200),
  ])
  return {
    clients: (clients.data ?? []) as unknown as ProClient[],
    docs: ((docs.data ?? []) as unknown as CarnetDoc[]).map(d => ({ ...d, total_ttc: Number(d.total_ttc) || 0 })),
    demandes: (demandes.data ?? []) as unknown as CarnetDemande[],
    avis: ((avis.data ?? []) as unknown as Array<{ note: number; created_at: string; mises_en_relation: { hote_email: string | null } | null }>)
      .map((a): CarnetAvis => ({ note: a.note, created_at: a.created_at, email: a.mises_en_relation?.hote_email ?? null })),
  }
}

/** Devis accepté ou demande gagnée : le prospect devient client (un fidèle le reste) */
export async function devenirClient(kind: ProKind, proId: string, clientId: string | null | undefined): Promise<void> {
  if (!clientId) return
  await getServiceClient().from('pro_clients').update({ statut: 'client' })
    .eq('id', clientId).eq('owner_kind', kind).eq('owner_id', proId).eq('statut', 'prospect')
}
