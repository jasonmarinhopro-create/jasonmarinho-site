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


/** Délais du retrait automatique (14/12/2026, accord de Jason) */
export const EXPIRATION_JOURS = 14
export const SANS_EMAIL_JOURS = 30

/** Premier e-mail de revendication parti : la fiche expire 14 jours plus tard (annoncé dans l'e-mail) */
export async function programmerExpiration(db: Db, contactId: string, now = new Date()): Promise<void> {
  const fin = new Date(now.getTime() + EXPIRATION_JOURS * 86_400_000).toISOString()
  await db.from('pros_non_revendiques').update({ expire_le: fin, updated_at: now.toISOString() })
    .eq('outreach_contact_id', contactId).eq('statut', 'visible').is('expire_le', null)
}

/**
 * Entretien quotidien (passage de la prospection) :
 *  1. fiches expirées : « retire » / « expire », SIREN jamais réimporté ;
 *  2. fiches sans parcours de revendication depuis 30 jours (pas d'e-mail
 *     possible, contact qui avait déjà répondu) : expiration posée à maintenant.
 * Nombres seulement. Table ou colonne absente : rien (migration 217 pas encore passée).
 */
export async function entretenirFiches(db: Db, now = new Date()): Promise<{ expirees: number; sans_email: number }> {
  const out = { expirees: 0, sans_email: 0 }
  const iso = now.toISOString()
  const { data: seqs } = await db.from('outreach_sequences').select('id').like('playbook_key', 'revendication_%')
  const seqIds = (seqs ?? []).map(x => x.id as string)
  const limite = new Date(now.getTime() - SANS_EMAIL_JOURS * 86_400_000).toISOString()
  const { data: vieilles, error: e0 } = await db.from('pros_non_revendiques').select('id, outreach_contact_id')
    .eq('statut', 'visible').is('expire_le', null).lt('collecte_at', limite).limit(500)
  if (e0) return out
  const contacts = (vieilles ?? []).map(v => v.outreach_contact_id).filter(Boolean) as string[]
  const { data: inscrits } = contacts.length && seqIds.length
    ? await db.from('outreach_enrollments').select('contact_id').in('contact_id', contacts).in('sequence_id', seqIds)
    : { data: [] as Array<{ contact_id: string }> }
  const dejaEcrits = new Set((inscrits ?? []).map(x => x.contact_id))
  const sansEmail = (vieilles ?? []).filter(v => !v.outreach_contact_id || !dejaEcrits.has(v.outreach_contact_id)).map(v => v.id)
  if (sansEmail.length) {
    await db.from('pros_non_revendiques').update({ expire_le: iso, updated_at: iso }).in('id', sansEmail)
    out.sans_email = sansEmail.length
  }
  const { data: expirees } = await db.from('pros_non_revendiques').select('id, siret')
    .eq('statut', 'visible').lte('expire_le', iso).limit(500)
  if (expirees?.length) {
    await db.from('pros_non_revendiques').update({ statut: 'retire', retire_at: iso, retrait_origine: 'expire', updated_at: iso })
      .in('id', expirees.map(x => x.id)).eq('statut', 'visible')
    const sirens = Array.from(new Set(expirees.map(x => String(x.siret).slice(0, 9)).filter(x => /^[0-9]{9}$/.test(x))))
    if (sirens.length) await db.from('pros_non_revendiques_retraits').upsert(sirens.map(siren => ({ siren })), { onConflict: 'siren', ignoreDuplicates: true })
    out.expirees = expirees.length
  }
  return out
}
