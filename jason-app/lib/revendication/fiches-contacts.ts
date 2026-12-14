// Fiches non revendiquées des contacts d'un passage d'envoi (14/12/2026) :
// variables {lien_fiche} et {lien_retrait} des e-mails, arrêt des relances
// d'une fiche retirée ou revendiquée. Fichier à part : lib/outreach/service.ts
// l'importe, et lib/revendication/service.ts importe lib/outreach/service.ts.
import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { StatutFiche } from './rules'

type Db = SupabaseClient<any, 'public', any>

/** Fiches des contacts d'un passage d'envoi (variables {lien_fiche}, {lien_retrait}) */
export async function fichesDesContacts(db: Db, contactIds: string[]): Promise<Map<string, { nom: string; statut: StatutFiche; claim_token: string }>> {
  if (!contactIds.length) return new Map()
  const { data, error } = await db.from('pros_non_revendiques').select('outreach_contact_id, nom, statut, claim_token').in('outreach_contact_id', contactIds)
  if (error) return new Map() // migration absente : rien à faire
  return new Map((data ?? []).map(r => [r.outreach_contact_id as string, { nom: r.nom as string, statut: r.statut as StatutFiche, claim_token: r.claim_token as string }]))
}

