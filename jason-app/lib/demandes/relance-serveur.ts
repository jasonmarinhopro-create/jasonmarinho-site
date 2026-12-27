import 'server-only'
// Relance de l'hôte 48 h après sa demande, et ses trois réponses (06/12/2026).
// Règles pures : relance.ts. Appelé par le cron /api/cron/suivi-demandes et par
// la page /demande/reponse/[token].
import { Resend } from 'resend'
import { getServiceClient } from '@/lib/supabase/service'
import { logger } from '@/lib/logger'
import { memberMailSecret } from '@/lib/admin/member-mail-secret'
import { EMAIL_FROM, EMAIL_REPLY_TO } from '@/lib/email/template'
import { emailTags } from '@/lib/email/tracking'
import { lienDesinscription, entetesDesinscription, estDesinscrit } from '@/lib/email/desinscription-lien'
import { relanceDue, prosDeLaDemande, lienRelance, lireLienRelance, relanceHoteEmail, type ReponseHote } from './relance'
import { fermerDemandeParId, relancerMaintenant, prosPourRelance } from './send'
import { KIND_DE_METIER, type DemandeMetier } from './metier-kind'
import { lireReglage, relancesEnPause, CLE_PAUSE_RELANCES } from '@/lib/suivi/reglages'

const log = logger('demandes/relance')
const APP = 'https://app.guidhote.fr'

interface Row {
  id: string; metier: DemandeMetier; ville: string; nom: string; email: string; status: string; created_at: string
  host_closed_at: string | null; relance_hote_at: string | null; hote_reponse: string | null; sent_to: Array<{ id: string }>
}

const urlReponse = (token: string) => `${APP}/demande/reponse/${token}`

/** Cron quotidien : relance des demandes de 48 h à 7 jours, une seule fois chacune */
export async function envoyerRelancesHotes(now = new Date()): Promise<{ envoyees: number; ignorees: number }> {
  const out = { envoyees: 0, ignorees: 0 }
  const secret = memberMailSecret()
  const key = process.env.RESEND_API_KEY
  if (!secret || !key) return out
  // Pause décidée par Jason (table reglages) ; réglage illisible : rien ne part
  const pause = await lireReglage(CLE_PAUSE_RELANCES)
  if (pause.erreur || relancesEnPause(pause.valeur, now)) { log.info('relances en pause', { jusqua: pause.valeur }); return out }
  const db = getServiceClient()
  const { data, error } = await db.from('demandes_hotes')
    .select('id, metier, ville, nom, email, status, created_at, host_closed_at, relance_hote_at, hote_reponse, sent_to')
    .is('relance_hote_at', null).is('hote_reponse', null).in('status', ['envoyee', 'elargie'])
    .lte('created_at', new Date(now.getTime() - 48 * 3_600_000).toISOString())
    .gte('created_at', new Date(now.getTime() - 7 * 86_400_000).toISOString())
    .limit(60)
  if (error) {
    // Migration 209 pas encore appliquée : rien à faire
    if (!/relance_hote_at|hote_reponse/.test(error.message)) log.error('lecture des demandes', { err: error.message })
    return out
  }
  const resend = new Resend(key)
  for (const d of (data ?? []) as unknown as Row[]) {
    if (!relanceDue(d, now)) continue
    // Marquée d'abord, sous condition : deux passages simultanés n'envoient qu'une relance
    const { data: pris } = await db.from('demandes_hotes').update({ relance_hote_at: now.toISOString() }).eq('id', d.id).is('relance_hote_at', null).select('id')
    if (!pris?.length) continue
    if (await estDesinscrit(db, d.email)) { out.ignorees++; continue }
    const pros = await prosPourRelance(d.metier, prosDeLaDemande(d))
    if (!pros.length) { out.ignorees++; continue }
    const m = relanceHoteEmail({
      nom: d.nom, metier: d.metier, ville: d.ville,
      pros: pros.map(p => ({ nom: p.nom, url: p.url, lien: urlReponse(lienRelance(d.id, 'trouve', p.id, secret, now)) })),
      pasEncoreUrl: urlReponse(lienRelance(d.id, 'pas_encore', null, secret, now)),
      plusBesoinUrl: urlReponse(lienRelance(d.id, 'plus_besoin', null, secret, now)),
      desinscriptionUrl: lienDesinscription(d.email),
    })
    const { error: sendErr } = await resend.emails.send({ tags: emailTags('demande-hote'), from: EMAIL_FROM, to: d.email, replyTo: EMAIL_REPLY_TO, subject: m.subject, html: m.html, text: m.text, headers: entetesDesinscription(d.email) })
    if (sendErr) { log.error('envoi de la relance', { err: sendErr.message }); continue }
    out.envoyees++
  }
  return out
}

export interface EtatReponse {
  etat: 'invalide' | 'expire' | 'introuvable' | 'a_confirmer' | 'fait' | 'deja'
  reponse?: ReponseHote
  /** Réponse déjà donnée (si différente de celle du lien) */
  precedente?: string | null
  metier?: DemandeMetier
  ville?: string
  prenom?: string
  pro?: { id: string; nom: string; url: string } | null
  nouveaux?: number
  dateMission?: string | null
}

async function lire(token: string) {
  const l = lireLienRelance(token, memberMailSecret())
  if (!l.ok) return { l, d: null }
  const { data } = await getServiceClient().from('demandes_hotes')
    .select('id, metier, ville, nom, email, status, created_at, host_closed_at, relance_hote_at, hote_reponse, sent_to').eq('id', l.demandeId).maybeSingle()
  return { l, d: (data as unknown as Row | null) ?? null }
}

/** Ce que montre la page avant ou après la réponse (sans rien changer) */
export async function etatReponse(token: string): Promise<EtatReponse> {
  const { l, d } = await lire(token)
  if (!l.ok) return { etat: l.raison }
  if (!d) return { etat: 'introuvable' }
  const prenom = (d.nom || '').split(' ')[0]
  const pro = l.proId ? (await prosPourRelance(d.metier, [l.proId]))[0] ?? null : null
  if (l.reponse === 'trouve' && (!pro || !prosDeLaDemande(d).includes(l.proId!))) return { etat: 'invalide' }
  const base = { reponse: l.reponse, metier: d.metier, ville: d.ville, prenom, pro }
  if (d.hote_reponse) {
    if (d.hote_reponse !== l.reponse) return { ...base, etat: 'deja', precedente: d.hote_reponse }
    let dateMission: string | null = null
    if (l.reponse === 'trouve') {
      const { data: mer } = await getServiceClient().from('mises_en_relation').select('date_mission').eq('demande_id', d.id).maybeSingle()
      dateMission = (mer?.date_mission as string | null) ?? null
    }
    return { ...base, etat: 'fait', dateMission }
  }
  return { ...base, etat: 'a_confirmer' }
}

/** Applique la réponse de l'hôte (une seule réponse par demande) */
export async function appliquerReponse(token: string, now = new Date()): Promise<EtatReponse> {
  const { l, d } = await lire(token)
  if (!l.ok) return { etat: l.raison }
  if (!d) return { etat: 'introuvable' }
  if (d.hote_reponse) return etatReponse(token)
  if (l.reponse === 'trouve' && !prosDeLaDemande(d).includes(l.proId!)) return { etat: 'invalide' }
  const db = getServiceClient()
  // Écriture conditionnelle : deux clics simultanés n'appliquent qu'une réponse
  // Rangée toute seule entre-temps : la réponse de l'hôte la rouvre (colonne absente avant la migration 247 : sans effet)
  await db.from('demandes_hotes').update({ classee_at: null }).eq('id', d.id).not('classee_at', 'is', null)
  const { data: pris, error } = await db.from('demandes_hotes').update({ hote_reponse: l.reponse, hote_reponse_at: now.toISOString() }).eq('id', d.id).is('hote_reponse', null).select('id')
  if (error) { log.error('réponse de l’hôte', { err: error.message }); return { etat: 'introuvable' } }
  if (!pris?.length) return etatReponse(token)
  let nouveaux: number | undefined
  if (l.reponse === 'trouve') {
    const { error: merErr } = await db.from('mises_en_relation').insert({
      demande_id: d.id, pro_kind: KIND_DE_METIER[d.metier], pro_id: l.proId, metier: d.metier, ville: d.ville,
      hote_nom: d.nom, hote_email: d.email, confirmed_at: now.toISOString(),
    })
    if (merErr && merErr.code !== '23505') log.error('mise en relation', { err: merErr.message })
    await fermerDemandeParId(d.id, 'L’hôte a trouvé son pro (réponse à la relance) : mise en relation enregistrée.')
  } else if (l.reponse === 'plus_besoin') {
    await fermerDemandeParId(d.id, 'L’hôte n’a plus besoin de pro (réponse à la relance).')
  } else {
    nouveaux = (await relancerMaintenant(d.id, now)).nouveaux
  }
  return { ...(await etatReponse(token)), nouveaux }
}

/** Date de la mission (facultative) : la demande d'avis part 2 jours après */
export async function fixerDateMission(token: string, date: string): Promise<boolean> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const { l, d } = await lire(token)
  if (!l.ok || !d || l.reponse !== 'trouve' || d.hote_reponse !== 'trouve') return false
  const { error } = await getServiceClient().from('mises_en_relation').update({ date_mission: date })
    .eq('demande_id', d.id).eq('pro_id', l.proId!).is('avis_demande_at', null)
  return !error
}
