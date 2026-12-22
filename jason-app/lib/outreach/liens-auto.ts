import 'server-only'

// Liens vers guidhote.fr en automatique (22/12/2026, Jason : « chaque action, tu
// l'automatises à 100 %, je ne suis pas censé m'occuper de quoi que ce soit »).
// À chaque passage de la prospection (runOutreach) :
// 1. cherche l'adresse e-mail publiée de quelques sites (même domaine que le site) ;
// 2. chaque jour d'envoi, inscrit 2 sites dans la séquence « Liens » (2 e-mails sur
//    7 jours, dans le plafond partagé de la boîte, désinscription en un clic) ;
// 3. recopie l'avancement de la prospection dans la table des sites (répondu,
//    sans réponse, refusé).
// Les réponses arrivent dans la boîte et dans l'onglet Liens.

import type { SupabaseClient } from '@supabase/supabase-js'
import { parisToday } from '@/lib/stripe/deposit-window'
import { findEmailOnSite } from './sources'
import { emailDuSite, statutDepuisStage, LIENS_PAR_JOUR, LIENS_RECHERCHES_PAR_PASSAGE } from './liens'
import { enroll, installPlaybookSequences } from './service'
import { isoWeekday } from './engine'

type Db = SupabaseClient
const KEY = 'liens_site'

export async function entretenirLiens(db: Db, sendDays: number[], now = new Date()): Promise<{ adresses: number; inscrits: number; suivis: number }> {
  const out = { adresses: 0, inscrits: 0, suivis: 0 }
  const today = parisToday(now)
  const { data: rows, error } = await db.from('backlink_cibles')
    .select('id, nom, domaine, url, contact_url, email, statut, outreach_contact_id, email_cherche_le, contacte_le, dr')
    .order('dr', { ascending: false, nullsFirst: false }).limit(500)
  if (error || !rows) return out // migration 222 absente : rien à faire

  // 3. Suivi depuis la prospection
  const linked = rows.filter(r => r.outreach_contact_id)
  if (linked.length) {
    const { data: cs } = await db.from('outreach_contacts').select('id, stage, replied_at').in('id', linked.map(r => r.outreach_contact_id as string))
    const byId = new Map((cs ?? []).map(c => [c.id as string, c]))
    for (const r of linked) {
      const c = byId.get(r.outreach_contact_id as string)
      if (!c || r.statut === 'lien_obtenu' || r.statut === 'ecarte') continue
      const st = statutDepuisStage(c.stage as string, !!c.replied_at)
      if (st && st !== r.statut) {
        await db.from('backlink_cibles').update({ statut: st, updated_at: now.toISOString() }).eq('id', r.id)
        r.statut = st
        out.suivis++
      }
    }
  }

  // 1. Adresses e-mail publiées (quelques sites par passage)
  const aChercher = rows.filter(r => r.statut === 'a_contacter' && !r.email && !r.email_cherche_le).slice(0, LIENS_RECHERCHES_PAR_PASSAGE)
  for (const r of aChercher) {
    let email: string | null = null
    for (const page of [r.contact_url, `https://${r.domaine}`].filter(Boolean) as string[]) {
      try { email = emailDuSite((await findEmailOnSite(page)).email, r.domaine as string) } catch { email = null }
      if (email) break
    }
    await db.from('backlink_cibles').update({ email, email_cherche_le: today, updated_at: now.toISOString(), ...(email ? {} : { statut: 'ecarte', notes: 'Aucune adresse e-mail publiée trouvée sur le site (formulaire de contact seulement).' }) }).eq('id', r.id)
    r.email = email
    if (!email) r.statut = 'ecarte'
    if (email) out.adresses++
  }

  // 2. Nouveaux sites contactés, les jours d'envoi seulement
  if (!sendDays.includes(isoWeekday(today))) return out
  const dejaAujourdhui = rows.filter(r => r.contacte_le === today).length
  let place = Math.max(0, LIENS_PAR_JOUR - dejaAujourdhui)
  if (!place) return out
  const prets = rows.filter(r => r.statut === 'a_contacter' && r.email && !r.outreach_contact_id)
  if (!prets.length) return out
  const seqId = await sequenceLiens(db)
  if (!seqId) return out
  for (const r of prets) {
    if (!place) break
    const email = (r.email as string).toLowerCase()
    const { data: supp } = await db.from('outreach_suppressions').select('email_norm').eq('email_norm', email).limit(1)
    if (supp?.length) { await db.from('backlink_cibles').update({ statut: 'refuse', notes: 'Adresse désinscrite.' }).eq('id', r.id); continue }
    let { data: c } = await db.from('outreach_contacts').select('id, stage').eq('email_norm', email).maybeSingle()
    if (!c) {
      const ins = await db.from('outreach_contacts').insert({
        audience: 'autre', email, entreprise: (r.nom as string).slice(0, 200), site_web: `https://${r.domaine}`, source: 'site',
        source_detail: `Adresse publiée sur ${r.domaine} (liens vers guidhote.fr)`.slice(0, 300), stage: 'a_contacter', tags: ['liens'],
      }).select('id, stage').single()
      c = ins.data
    }
    if (!c) continue
    // Déjà en discussion dans la prospection : on ne double pas
    if (c.stage !== 'a_contacter') { await db.from('backlink_cibles').update({ outreach_contact_id: c.id }).eq('id', r.id); continue }
    const n = await enroll(db, seqId, [c.id as string], { today })
    await db.from('backlink_cibles').update({ outreach_contact_id: c.id, ...(n ? { statut: 'contacte', contacte_le: today } : {}), updated_at: now.toISOString() }).eq('id', r.id)
    if (n) { out.inscrits++; place-- }
  }
  return out
}

/** Séquence « Liens » : créée et activée la première fois ; si Jason la coupe ensuite, elle reste coupée. */
async function sequenceLiens(db: Db): Promise<string | null> {
  const find = async () => (await db.from('outreach_sequences').select('id, enabled').eq('playbook_key', KEY).maybeSingle()).data
  let seq = await find()
  if (!seq) {
    await installPlaybookSequences(db)
    seq = await find()
    if (!seq) return null
    await db.from('outreach_sequences').update({ enabled: true }).eq('id', seq.id)
    return seq.id as string
  }
  return seq.enabled ? seq.id as string : null
}
