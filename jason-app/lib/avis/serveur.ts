import 'server-only'
// Avis vérifiés, côté serveur (06/12/2026). Règles pures : regles.ts.
// L'avis ne s'écrit que par ce module (service role) avec un lien signé de la
// mise en relation : aucune règle RLS n'ouvre la table aux comptes ni au
// public, et la base impose le pro de la mise en relation (trigger, migration 209).
import { Resend } from 'resend'
import { getServiceClient } from '@/lib/supabase/service'
import { logger } from '@/lib/logger'
import { memberMailSecret } from '@/lib/admin/member-mail-secret'
import { EMAIL_FROM, EMAIL_REPLY_TO } from '@/lib/email/template'
import { emailTags } from '@/lib/email/tracking'
import { sendAdminEmail } from '@/lib/email/admin'
import { lienDesinscription, entetesDesinscription, estDesinscrit } from '@/lib/email/desinscription-lien'
import { triggerSiteRebuild } from '@/lib/pros/site-rebuild'
import { METIERS, isProKind, type ProKind } from '@/lib/pros/metiers'
import { etapeAvis, lienAvis, lireLienAvis, auteurAffiche, cleanAvis, cleanReponse, dateDemandeAvis, demandeAvisEmail, nouvelAvisProEmail, type MiseEnRelation } from './regles'
import type { AvisEnRoute } from './affichage'

const log = logger('avis')
const APP = 'https://app.guidhote.fr'

export interface AvisLigne {
  id: string; pro_kind: ProKind; pro_id: string; note: number; commentaire: string | null; auteur: string; ville: string | null
  created_at: string; reponse: string | null; reponse_at: string | null; statut: 'publie' | 'signale' | 'retire'
  signale_at: string | null; signale_par: string | null; signalement_motif: string | null; modere_at: string | null
}
const COLS = 'id, pro_kind, pro_id, note, commentaire, auteur, ville, created_at, reponse, reponse_at, statut, signale_at, signale_par, signalement_motif, modere_at'

type Mer = MiseEnRelation & { pro_kind: ProKind; pro_id: string; ville: string; hote_nom: string | null; demande_id: string | null }

async function fichePro(kind: ProKind, id: string): Promise<{ nom: string; prenom: string; email: string | null } | null> {
  const { data } = await getServiceClient().from(METIERS[kind].table).select('full_name, pseudo, email').eq('id', id).maybeSingle()
  if (!data) return null
  const nom = (data.pseudo as string | null) || (data.full_name as string) || 'ton prestataire'
  return { nom, prenom: nom.split(' ')[0], email: (data.email as string | null) ?? null }
}

export const urlAvis = (merId: string, now = new Date()) => `${APP}/avis/${lienAvis(merId, memberMailSecret(), now)}?e=1`

/** Cron quotidien : demandes d'avis (2 jours après la mission, ou 7 jours après la confirmation) et une relance */
export async function envoyerDemandesAvis(now = new Date()): Promise<{ demandes: number; relances: number }> {
  const out = { demandes: 0, relances: 0 }
  const key = process.env.RESEND_API_KEY
  if (!key || !memberMailSecret()) return out
  const db = getServiceClient()
  const { data, error } = await db.from('mises_en_relation')
    .select('id, demande_id, pro_kind, pro_id, ville, hote_nom, hote_email, confirmed_at, date_mission, avis_demande_at, avis_relance_at')
    .is('avis_relance_at', null).not('hote_email', 'is', null)
    .gte('confirmed_at', new Date(now.getTime() - 120 * 86_400_000).toISOString()).limit(100)
  if (error) { if (!/mises_en_relation/.test(error.message)) log.error('lecture', { err: error.message }); return out }
  const mers = (data ?? []) as unknown as Mer[]
  if (!mers.length) return out
  const { data: avis } = await db.from('avis_pros').select('mise_en_relation_id').in('mise_en_relation_id', mers.map(m => m.id))
  const notes = new Set(((avis ?? []) as Array<{ mise_en_relation_id: string }>).map(a => a.mise_en_relation_id))
  const resend = new Resend(key)
  for (const m of mers) {
    const etape = etapeAvis(m, notes.has(m.id), now)
    if (!etape) continue
    const col = etape === 'demande' ? 'avis_demande_at' : 'avis_relance_at'
    const { data: pris } = await db.from('mises_en_relation').update({ [col]: now.toISOString() }).eq('id', m.id).is(col, null).select('id')
    if (!pris?.length) continue
    if (await estDesinscrit(db, m.hote_email!)) continue
    const pro = await fichePro(m.pro_kind, m.pro_id)
    if (!pro) continue
    const mail = demandeAvisEmail({ hoteNom: m.hote_nom ?? '', proNom: pro.nom, proKind: m.pro_kind, ville: m.ville, lien: urlAvis(m.id, now), relance: etape === 'relance', desinscriptionUrl: lienDesinscription(m.hote_email!) })
    const { error: e } = await resend.emails.send({ tags: emailTags('demande-hote'), from: EMAIL_FROM, to: m.hote_email!, replyTo: EMAIL_REPLY_TO, subject: mail.subject, html: mail.html, text: mail.text, headers: entetesDesinscription(m.hote_email!) })
    if (e) { log.error('envoi de la demande d’avis', { err: e.message }); continue }
    if (etape === 'demande') out.demandes++; else out.relances++
  }
  // Données de l'hôte : effacées un an après la confirmation (l'avis publié garde le prénom et l'initiale)
  await db.from('mises_en_relation').update({ hote_email: null, hote_nom: null }).lt('confirmed_at', new Date(now.getTime() - 365 * 86_400_000).toISOString()).not('hote_email', 'is', null)
  return out
}

export interface EtatAvis {
  etat: 'invalide' | 'expire' | 'introuvable' | 'a_donner' | 'deja'
  proNom?: string; proKind?: ProKind; ville?: string; prenom?: string
  avis?: Pick<AvisLigne, 'note' | 'commentaire'> | null
}

async function merDuLien(token: string): Promise<{ ok: false; raison: 'invalide' | 'expire' | 'introuvable' } | { ok: true; m: Mer }> {
  const l = lireLienAvis(token, memberMailSecret())
  if (!l.ok) return l
  const { data } = await getServiceClient().from('mises_en_relation')
    .select('id, demande_id, pro_kind, pro_id, ville, hote_nom, hote_email, confirmed_at, date_mission, avis_demande_at, avis_relance_at').eq('id', l.miseEnRelationId).maybeSingle()
  return data ? { ok: true, m: data as unknown as Mer } : { ok: false, raison: 'introuvable' }
}

export async function etatAvis(token: string): Promise<EtatAvis> {
  const r = await merDuLien(token)
  if (!r.ok) return { etat: r.raison }
  const pro = await fichePro(r.m.pro_kind, r.m.pro_id)
  if (!pro) return { etat: 'introuvable' }
  const { data: a } = await getServiceClient().from('avis_pros').select('note, commentaire').eq('mise_en_relation_id', r.m.id).maybeSingle()
  const base = { proNom: pro.nom, proKind: r.m.pro_kind, ville: r.m.ville, prenom: auteurAffiche(r.m.hote_nom).split(' ')[0] }
  return a ? { ...base, etat: 'deja', avis: a as EtatAvis['avis'] } : { ...base, etat: 'a_donner' }
}

/** Dépose l'avis de l'hôte : un seul par mise en relation, pour le pro de la mise en relation */
export async function deposerAvis(token: string, noteBrute: unknown, commentaireBrut: unknown): Promise<{ ok: true } | { error: string }> {
  const r = await merDuLien(token)
  if (!r.ok) return { error: r.raison === 'expire' ? 'Ce lien a expiré.' : 'Ce lien n’est pas valable.' }
  const v = cleanAvis(noteBrute, commentaireBrut)
  if ('error' in v) return v
  const db = getServiceClient()
  const auteur = auteurAffiche(r.m.hote_nom)
  const { error } = await db.from('avis_pros').insert({ mise_en_relation_id: r.m.id, pro_kind: r.m.pro_kind, pro_id: r.m.pro_id, note: v.note, commentaire: v.commentaire, auteur })
  if (error) {
    if (error.code === '23505') return { error: 'Tu as déjà donné ton avis pour cette mission. Merci !' }
    log.error('dépôt de l’avis', { err: error.message })
    return { error: 'Ton avis n’a pas pu être enregistré. Réessaie dans un instant.' }
  }
  const pro = await fichePro(r.m.pro_kind, r.m.pro_id)
  const key = process.env.RESEND_API_KEY
  if (pro?.email && key) {
    const mail = nouvelAvisProEmail({ proPrenom: pro.prenom, note: v.note, commentaire: v.commentaire, auteur, espaceUrl: `${APP}${METIERS[r.m.pro_kind].espace}/avis` })
    await new Resend(key).emails.send({ tags: emailTags('demande-pro'), from: EMAIL_FROM, to: pro.email, replyTo: EMAIL_REPLY_TO, subject: mail.subject, html: mail.html, text: mail.text })
      .catch(e => log.error('e-mail au pro', { err: e instanceof Error ? e.message : String(e) }))
  }
  await sendAdminEmail({ subject: `Nouvel avis vérifié : ${v.note}/5 (${METIERS[r.m.pro_kind].pro}, ${r.m.ville})`, text: `${auteur} : ${v.note}/5${v.commentaire ? `\n« ${v.commentaire} »` : ''}\n\n${APP}/dashboard/admin/suivi` }).catch(() => {})
  await triggerSiteRebuild('avis')
  return { ok: true }
}

/** Avis d'une fiche (espace du pro, aperçu admin) */
export async function avisDuPro(kind: ProKind, proId: string): Promise<AvisLigne[]> {
  const { data, error } = await getServiceClient().from('avis_pros').select(COLS).eq('pro_kind', kind).eq('pro_id', proId).order('created_at', { ascending: false }).limit(200)
  if (error) { if (!/avis_pros/.test(error.message)) log.error('avis du pro', { err: error.message }); return [] }
  return (data ?? []) as unknown as AvisLigne[]
}

/** Avis attendus : missions confirmées par l'hôte, sans avis encore (prénom et initiale seulement, jamais l'e-mail) */
export async function avisEnRoute(kind: ProKind, proId: string, now = new Date()): Promise<AvisEnRoute[]> {
  const db = getServiceClient()
  const { data, error } = await db.from('mises_en_relation').select('id, ville, hote_nom, hote_email, confirmed_at, date_mission, avis_demande_at')
    .eq('pro_kind', kind).eq('pro_id', proId).not('hote_email', 'is', null)
    .gte('confirmed_at', new Date(now.getTime() - 120 * 86_400_000).toISOString()).order('confirmed_at', { ascending: false }).limit(10)
  if (error || !data?.length) return []
  const { data: faits } = await db.from('avis_pros').select('mise_en_relation_id').in('mise_en_relation_id', data.map(m => m.id))
  const donnes = new Set((faits ?? []).map(a => a.mise_en_relation_id))
  const out: AvisEnRoute[] = []
  for (const m of data) {
    if (donnes.has(m.id)) continue
    // Un mois sans réponse après la demande : l'avis ne viendra sans doute plus
    if (m.avis_demande_at && now.getTime() - new Date(m.avis_demande_at).getTime() > 30 * 86_400_000) continue
    // Un hôte désinscrit ne recevra rien : ne pas l'annoncer
    if (await estDesinscrit(db, m.hote_email as string)) continue
    out.push({ auteur: auteurAffiche(m.hote_nom), ville: m.ville as string, etat: m.avis_demande_at ? 'demande' : 'prevu', date: m.avis_demande_at ?? dateDemandeAvis(m).toISOString() })
  }
  return out
}

/** Le compte connecté est-il le pro de cet avis ? */
async function avisDuCompte(userId: string, avisId: string): Promise<AvisLigne | null> {
  const db = getServiceClient()
  const { data } = await db.from('avis_pros').select(COLS).eq('id', avisId).maybeSingle()
  const a = data as unknown as AvisLigne | null
  if (!a || !isProKind(a.pro_kind)) return null
  const { data: f } = await db.from(METIERS[a.pro_kind].table).select('id').eq('id', a.pro_id).eq('user_id', userId).maybeSingle()
  return f ? a : null
}

/** Réponse publique du pro : une seule fois, jamais de modification de l'avis */
export async function repondreAvis(userId: string, avisId: string, texte: unknown): Promise<{ ok: true } | { error: string }> {
  const a = await avisDuCompte(userId, avisId)
  if (!a) return { error: 'Avis introuvable.' }
  if (a.reponse) return { error: 'Tu as déjà répondu à cet avis.' }
  const v = cleanReponse(texte)
  if ('error' in v) return v
  const { data, error } = await getServiceClient().from('avis_pros').update({ reponse: v.texte, reponse_at: new Date().toISOString() }).eq('id', avisId).is('reponse', null).select('id')
  if (error || !data?.length) return { error: 'Ta réponse n’a pas pu être publiée.' }
  await triggerSiteRebuild('avis')
  return { ok: true }
}

/** Signalement (par le pro depuis son espace, ou par un visiteur) : Jason relit et décide */
export async function signalerAvis(avisId: string, par: 'pro' | 'public', motif: unknown, userId?: string): Promise<{ ok: true } | { error: string }> {
  const m = (typeof motif === 'string' ? motif : '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 1000)
  if (m.length < 5) return { error: 'Explique en quelques mots ce qui pose problème.' }
  const db = getServiceClient()
  if (par === 'pro' && (!userId || !(await avisDuCompte(userId, avisId)))) return { error: 'Avis introuvable.' }
  const { data, error } = await db.from('avis_pros').update({ statut: 'signale', signale_at: new Date().toISOString(), signale_par: par, signalement_motif: m })
    .eq('id', avisId).eq('statut', 'publie').is('modere_at', null).select('id, note, auteur')
  if (error) return { error: 'Le signalement n’a pas pu être envoyé.' }
  if (!data?.length) return { ok: true } // déjà signalé, retiré ou déjà relu par Jason
  await sendAdminEmail({ subject: 'Avis signalé à relire', text: `Avis de ${data[0].auteur} (${data[0].note}/5), signalé par ${par === 'pro' ? 'le pro' : 'un visiteur'} :\n« ${m} »\n\n${APP}/dashboard/admin/suivi` }).catch(() => {})
  return { ok: true }
}

/** Décision de Jason sur un avis signalé : le garder (publié) ou le retirer */
export async function modererAvis(avisId: string, decision: 'garder' | 'retirer'): Promise<boolean> {
  const { error } = await getServiceClient().from('avis_pros').update({ statut: decision === 'retirer' ? 'retire' : 'publie', modere_at: new Date().toISOString() }).eq('id', avisId)
  if (error) { log.error('modération', { err: error.message }); return false }
  await triggerSiteRebuild('avis')
  return true
}
