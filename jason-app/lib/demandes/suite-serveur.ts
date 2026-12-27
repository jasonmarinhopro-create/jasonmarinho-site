import 'server-only'
// La suite automatique des demandes (26/12/2026) : 2e e-mail à l'hôte et
// « Où en es-tu ? » au pro (jour 5), réponse du pro, classement des demandes
// sans nouvelles (jour 14). Règles : suite.ts. Appelé chaque matin par
// /api/cron/suivi-demandes. Chaque envoi est marqué en base AVANT de partir.
import { Resend } from 'resend'
import { getServiceClient } from '@/lib/supabase/service'
import { logger } from '@/lib/logger'
import { memberMailSecret } from '@/lib/admin/member-mail-secret'
import { EMAIL_FROM, EMAIL_REPLY_TO } from '@/lib/email/template'
import { emailTags } from '@/lib/email/tracking'
import { lienDesinscription, entetesDesinscription, estDesinscrit } from '@/lib/email/desinscription-lien'
import { lireReglage, relancesEnPause, CLE_PAUSE_RELANCES } from '@/lib/suivi/reglages'
import { lienRelance, prosDeLaDemande, relanceHoteEmail } from './relance'
import { lienSuitePro, lireLienSuitePro, relanceProEmail } from './relance-pro'
import { aClasser, prosEnCharge, relanceHote2Due, relanceProDue, COLONNES_SUITE, type DemandeSuite, type ReponsePro } from './suite'
import { prosPourRelance, relancerMaintenant } from './send'
import type { DemandeMetier } from './metier-kind'
import type { EnvoiPro } from './rules'

const log = logger('demandes/suite')
const APP = 'https://app.guidhote.fr'
const CONTACTS: Record<DemandeMetier, string> = { photographe: 'photographer_contacts', menage: 'cleaner_contacts', depannage: 'depannage_contacts' }
const PROS: Record<DemandeMetier, string> = { photographe: 'photographers', menage: 'cleaners', depannage: 'depannage_pros' }

interface Row extends DemandeSuite { id: string; metier: DemandeMetier; ville: string; nom: string; email: string; source: string | null }

/** Statut de chaque demande chez les pros (jamais le contenu) ; lève une erreur si une lecture échoue */
export async function statutsChezLesPros(rows: Array<{ metier: DemandeMetier; sent_to: EnvoiPro[] | null }>): Promise<Map<string, string>> {
  const db = getServiceClient()
  const statuts = new Map<string, string>()
  await Promise.all((Object.keys(CONTACTS) as DemandeMetier[]).map(async metier => {
    const ids = rows.filter(r => r.metier === metier).flatMap(r => (r.sent_to ?? []).map(s => s.contact_id)).filter(Boolean) as string[]
    for (let i = 0; i < ids.length; i += 200) {
      const { data, error } = await db.from(CONTACTS[metier]).select('id, status').in('id', ids.slice(i, i + 200))
      if (error) throw new Error(`statuts ${metier} : ${error.message}`)
      for (const x of (data ?? []) as Array<{ id: string; status: string }>) statuts.set(x.id, x.status)
    }
  }))
  return statuts
}

/** Marque l'envoi sous condition : deux passages simultanés n'en envoient qu'un */
async function reserver(id: string, colonne: 'relance_hote2_at' | 'relance_pro_at', now: Date): Promise<boolean> {
  const { data, error } = await getServiceClient().from('demandes_hotes').update({ [colonne]: now.toISOString() }).eq('id', id).is(colonne, null).select('id')
  if (error) { log.error('marquage', { colonne, err: error.message }); return false }
  return !!data?.length
}

export async function suivreDemandes(now = new Date()): Promise<{ hotes: number; pros: number; classees: number }> {
  const out = { hotes: 0, pros: 0, classees: 0 }
  const db = getServiceClient()
  const { data, error } = await db.from('demandes_hotes').select(`id, metier, ville, nom, email, source, ${COLONNES_SUITE}`)
    .in('status', ['envoyee', 'elargie', 'sans_pro']).is('admin_done_at', null).is('classee_at', null).is('host_closed_at', null)
    .order('created_at', { ascending: true }).limit(500)
  if (error) {
    // Migration 247 pas encore appliquée : rien à faire
    if (!/relance_hote2_at|relance_pro_at|pro_reponse|classee_at|admin_attente_at/.test(error.message)) log.error('lecture', { err: error.message })
    return out
  }
  const rows = ((data ?? []) as unknown as Row[]).filter(r => r.source !== 'exemple').map(r => ({ ...r, sent_to: r.sent_to ?? [] }))
  const statuts = await statutsChezLesPros(rows)

  // Classement : rien n'est effacé, la demande se rouvre depuis le QG ou par une réponse de l'hôte
  for (const d of rows) {
    if (!aClasser(d, statuts, now)) continue
    const { data: ok, error: e } = await db.from('demandes_hotes').update({ classee_at: now.toISOString() }).eq('id', d.id).is('classee_at', null).select('id')
    if (e) log.error('classement', { err: e.message })
    else if (ok?.length) out.classees++
  }

  const secret = memberMailSecret()
  const key = process.env.RESEND_API_KEY
  if (!secret || !key) return out
  // Pause décidée par Jason (table reglages) ; réglage illisible : rien ne part
  const pause = await lireReglage(CLE_PAUSE_RELANCES)
  if (pause.erreur || relancesEnPause(pause.valeur, now)) return out
  const resend = new Resend(key)

  let restant = 40
  for (const d of rows) {
    if (restant <= 0) break
    if (relanceHote2Due(d, now) && await reserver(d.id, 'relance_hote2_at', now) && !(await estDesinscrit(db, d.email))) {
      const pros = await prosPourRelance(d.metier, prosDeLaDemande(d))
      if (pros.length) {
        const url = (t: string) => `${APP}/demande/reponse/${t}`
        const m = relanceHoteEmail({
          nom: d.nom, metier: d.metier, ville: d.ville, dernier: true,
          pros: pros.map(p => ({ nom: p.nom, url: p.url, lien: url(lienRelance(d.id, 'trouve', p.id, secret, now)) })),
          pasEncoreUrl: url(lienRelance(d.id, 'pas_encore', null, secret, now)),
          plusBesoinUrl: url(lienRelance(d.id, 'plus_besoin', null, secret, now)),
          desinscriptionUrl: lienDesinscription(d.email),
        })
        const { error: e } = await resend.emails.send({ tags: emailTags('demande-hote'), from: EMAIL_FROM, to: d.email, replyTo: EMAIL_REPLY_TO, subject: m.subject, html: m.html, text: m.text, headers: entetesDesinscription(d.email) })
        if (e) log.error('2e relance de l’hôte', { err: e.message }); else { out.hotes++; restant-- }
      }
    }
    if (relanceProDue(d, statuts, now) && await reserver(d.id, 'relance_pro_at', now)) {
      for (const s of prosEnCharge(d, statuts)) {
        const { data: pro } = await db.from(PROS[d.metier]).select('email, full_name, pseudo').eq('id', s.id).maybeSingle()
        const p = pro as { email: string | null; full_name: string | null; pseudo: string | null } | null
        if (!p?.email || await estDesinscrit(db, p.email)) continue
        const url = (r: ReponsePro) => `${APP}/demande/suite/${lienSuitePro(d.id, s.contact_id!, r, secret, now)}`
        const m = relanceProEmail({ proNom: p.pseudo || p.full_name || '', hoteNom: d.nom, ville: d.ville, faitUrl: url('fait'), enCoursUrl: url('en_cours'), nonUrl: url('non'), desinscriptionUrl: lienDesinscription(p.email) })
        const { error: e } = await resend.emails.send({ tags: emailTags('demande-pro'), from: EMAIL_FROM, to: p.email, replyTo: EMAIL_REPLY_TO, subject: m.subject, html: m.html, text: m.text, headers: entetesDesinscription(p.email) })
        if (e) log.error('relance du pro', { err: e.message }); else { out.pros++; restant-- }
      }
    }
  }
  return out
}

// ── Réponse du pro (page /demande/suite/[token]) ─────────────────────────

export type EtatSuitePro = { etat: 'invalide' } | { etat: 'a_confirmer' | 'fait'; reponse: ReponsePro; prenom: string; ville: string; metier: DemandeMetier }

async function lire(token: string) {
  const l = lireLienSuitePro(token, memberMailSecret())
  if (!l.ok) return null
  const { data } = await getServiceClient().from('demandes_hotes').select('id, metier, ville, nom, sent_to').eq('id', l.demandeId).maybeSingle()
  const d = data as unknown as { id: string; metier: DemandeMetier; ville: string; nom: string; sent_to: EnvoiPro[] | null } | null
  const envoi = d?.sent_to?.find(s => s.contact_id === l.contactId)
  return d && envoi ? { l, d, envoi } : null
}

export async function etatSuitePro(token: string, fait: boolean): Promise<EtatSuitePro> {
  const x = await lire(token)
  if (!x) return { etat: 'invalide' }
  return { etat: fait ? 'fait' : 'a_confirmer', reponse: x.l.reponse, prenom: (x.d.nom || '').split(' ')[0], ville: x.d.ville, metier: x.d.metier }
}

export async function appliquerSuitePro(token: string, now = new Date()): Promise<boolean> {
  const x = await lire(token)
  if (!x) return false
  const { l, d, envoi } = x
  // Déjà écarté : un deuxième clic ne relance rien
  if (envoi.ecarte_at) return true
  const db = getServiceClient()
  // Dit « non » : on l'écarte de la demande ; un autre pro s'en occupe déjà ? rien d'autre à faire
  const sentTo = l.reponse === 'non' ? (d.sent_to ?? []).map(s => s.contact_id === l.contactId ? { ...s, relaye_at: s.relaye_at ?? now.toISOString(), ecarte_at: now.toISOString() } : s) : null
  const { error } = await db.from('demandes_hotes').update({
    pro_reponse: l.reponse, pro_reponse_at: now.toISOString(), classee_at: null, ...(sentTo ? { sent_to: sentTo } : {}),
  }).eq('id', d.id)
  if (error) { log.error('réponse du pro', { err: error.message }); return false }
  if (l.reponse !== 'en_cours') {
    const { error: e } = await db.from(CONTACTS[d.metier]).update({ status: l.reponse === 'fait' ? 'gagnee' : 'perdue' }).eq('id', l.contactId)
    if (e) log.error('statut chez le pro', { err: e.message })
  }
  if (sentTo) {
    const statuts = await statutsChezLesPros([{ metier: d.metier, sent_to: sentTo }])
    if (!sentTo.some(s => !s.ecarte_at && s.contact_id && (statuts.get(s.contact_id) ?? 'nouvelle') !== 'nouvelle')) await relancerMaintenant(d.id, now, 'pro')
  }
  return true
}
