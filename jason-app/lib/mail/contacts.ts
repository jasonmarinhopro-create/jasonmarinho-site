// Qui écrit ? Pastilles de l'onglet Mails (pro de la prospection, membre, site
// des liens), d'après les tables de l'app. Jamais le contenu des demandes.
import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { normEmail } from './pure'
import { partenaireDe } from './partenaires'

export interface WhoTag {
  kind: 'pro' | 'membre' | 'lien' | 'inscrit' | 'partenaire'
  label: string
  contactId?: string
  stage?: string
  audience?: string
  prenom?: string | null
  ville?: string | null
  replySubject?: string | null
  lastContactedAt?: string | null
  myReplyAt?: string | null
  /** Date d'un avis « ne pas répondre » (proposition écrite au texte vide) */
  sansReponse?: string | null
}

const METIER: Record<string, string> = { photographe: 'Photographe', menage: 'Ménage', depannage: 'Dépannage', hote: 'Hôte', autre: 'Contact' }
export const STAGE_LABEL: Record<string, string> = {
  a_trouver: 'À trouver', a_contacter: 'À contacter', contacte: 'Contacté', a_repondu: 'A répondu', interesse: 'Intéressé',
  inscrit: 'Inscrit', client: 'Client', pas_interesse: 'Pas intéressé', desinscrit: 'Désinscrit', invalide: 'Adresse invalide',
}

export async function whoIs(db: SupabaseClient, emails: string[]): Promise<Record<string, WhoTag>> {
  const list = [...new Set(emails.map(normEmail).filter(e => e.includes('@')))].slice(0, 300)
  const out: Record<string, WhoTag> = {}
  if (!list.length) return out
  const [contacts, profiles, photos, menage, cibles] = await Promise.all([
    db.from('outreach_contacts').select('id, email_norm, audience, stage, prenom, ville, tags, reply_subject, last_contacted_at, my_reply_at').in('email_norm', list),
    db.from('profiles').select('email').in('email', list),
    db.from('photographers').select('email, ville').in('email', list),
    db.from('cleaners').select('email, ville').in('email', list),
    db.from('backlink_cibles').select('nom, domaine').limit(500),
  ])
  // Affiliation et sites des liens, reconnus à leur nom de domaine
  for (const e of list) {
    const nom = partenaireDe(e, (cibles.data ?? []) as Array<{ nom: string; domaine: string }>)
    if (nom) out[e] = { kind: 'partenaire', label: `Partenaire · ${nom}` }
  }
  for (const r of (profiles.data ?? []) as Array<{ email: string | null }>) {
    if (r.email) out[normEmail(r.email)] = { kind: 'membre', label: 'Membre' }
  }
  for (const [rows, metier] of [[photos.data, 'Photographe'], [menage.data, 'Ménage']] as const) {
    for (const r of (rows ?? []) as Array<{ email: string | null; ville: string | null }>) {
      if (r.email) out[normEmail(r.email)] = { kind: 'inscrit', label: `${metier} inscrit${r.ville ? ` · ${r.ville}` : ''}`, ville: r.ville }
    }
  }
  for (const r of (contacts.data ?? []) as Array<{ id: string; email_norm: string; audience: string; stage: string; prenom: string | null; ville: string | null; tags: string[] | null; reply_subject?: string | null; last_contacted_at: string | null; my_reply_at?: string | null }>) {
    const isLien = (r.tags ?? []).includes('liens')
    const prev = out[r.email_norm]
    if (prev?.kind === 'inscrit' && !isLien) { Object.assign(prev, { contactId: r.id, stage: r.stage, audience: r.audience, prenom: r.prenom, myReplyAt: r.my_reply_at ?? null }); continue }
    out[r.email_norm] = {
      kind: isLien ? 'lien' : 'pro',
      label: isLien ? 'Lien · site partenaire' : `${METIER[r.audience] ?? 'Contact'}${r.ville ? ` · ${r.ville}` : ''}`,
      contactId: r.id, stage: r.stage, audience: r.audience, prenom: r.prenom, ville: r.ville,
      replySubject: r.reply_subject ?? null, lastContactedAt: r.last_contacted_at, myReplyAt: r.my_reply_at ?? null,
    }
  }
  // Avis « ne pas répondre » (migration 229 ; sans elle, rien)
  const avis = await db.from('outreach_contacts').select('email_norm, proposition').in('email_norm', list).not('proposition', 'is', null)
  for (const r of (avis.data ?? []) as Array<{ email_norm: string; proposition: { texte?: string; ecrit_le?: string } }>) {
    if (r.proposition?.texte === '' && out[r.email_norm]) out[r.email_norm].sansReponse = r.proposition.ecrit_le ?? null
  }
  return out
}
