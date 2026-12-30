// Demande inversée, côté serveur : enregistrement, envoi aux pros, e-mails,
// relances (cron notifications-engine) et purge. Règles pures : rules.ts.
// E-mails par Resend (offre gratuite : 100 par jour) : au plus 3 pros + l'hôte
// + Jason par demande, plus 3 aperçus au plus (pros gratuits, 06/12/2026).
// Offre des pros (06/12/2026) : seuls les pros capables de répondre reçoivent
// la demande en entier (payants, gratuits avec leur demande offerte) ; un
// gratuit qui l'a utilisée reçoit un aperçu, ligne verrouillée sans aucune
// coordonnée (contrainte en base), coordonnées dans contacts_coordonnees
// (serveur seulement) jusqu'au paiement (debloquer_demandes, webhook Stripe).
// Fiche incomplète : rien. Relais de 48 h par pro (rules.ts, prosARelayer).

import { priseToken } from './prise'
import { memberMailSecret } from '@/lib/admin/member-mail-secret'
import 'server-only'
import { Resend } from 'resend'
import { EMAIL_REPLY_TO } from '@/lib/email/template'
import { randomBytes, randomUUID } from 'node:crypto'
import { unstable_cache } from 'next/cache'
import { getServiceClient } from '@/lib/supabase/service'
import { logger } from '@/lib/logger'
import { adminUserIds, isDemoFiche } from '@/lib/pros/demo'
import { sendAdminEmail } from '@/lib/email/admin'
import { proEmail, apercuProEmail, hoteEmail, hoteMultiEmail, hoteManuelEmail, adminEmail, adminMultiEmail, type ProMail } from './emails'
import {
  choisirPros, messagePourPro, anonymizedNeed, prochaineAction, prosARelayer, CONSERVATION_MOIS,
  memeDemande, DOUBLON_JOURS,
  besoinPhoto, convientAuBesoin, pourquoiCePro, manquesDuPro, adequationLabel,
  droitDuPro, peutRepondre, apercuDemande as apercuDuBesoin, APERCUS_MAX, PROS_MAX_PAR_DEMANDE, PROS_PAR_VAGUE, DEBLOCAGE_JOURS,
  type DemandeInput, type DemandeMetier, type ProCandidat, type DemandeEtat, type EnvoiPro, type AbonnementPro,
} from './rules'
import type { ProChoix } from './admin'
import { cartePro, suiviVue, apercuPhrase, isSuiviToken, type CartePro, type ProPublic, type SuiviRow, type SuiviVue } from './public'
import { emailTags } from '@/lib/email/tracking'
import { createNotification } from '@/lib/notifications/create'

const log = logger('demandes')
const FROM = 'Guidhôte <notifications@guidhote.fr>'
const SITE = 'https://guidhote.fr'
const APP = 'https://app.guidhote.fr'

type Pro = ProCandidat & AbonnementPro & { slug: string; full_name: string; pseudo: string | null; email: string; user_id: string | null; portfolio_photos?: unknown; logo_url?: string | null }
/** Métier de la demande → métier du registre et de contacts_coordonnees */
const KIND: Record<DemandeMetier, 'photographer' | 'cleaner' | 'depannage'> = { photographe: 'photographer', menage: 'cleaner', depannage: 'depannage' }
type Apercu = { id: string; contact_id: string; at: string; manual?: true }
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''

const T = {
  photographe: { table: 'photographers', contacts: 'contacts' as const, contactTable: 'photographer_contacts', fk: 'photographer_id', rpc: 'increment_photographer_contacts', dir: 'photographes', dash: 'ma-fiche-photographe', label: 'photographe', labels: 'photographes', un: 'un photographe' },
  menage: { table: 'cleaners', contacts: 'contacts' as const, contactTable: 'cleaner_contacts', fk: 'cleaner_id', rpc: 'increment_cleaner_contacts', dir: 'menage', dash: 'ma-fiche-menage', label: 'équipe de ménage', labels: 'équipes de ménage', un: 'une équipe de ménage' },
  depannage: { table: 'depannage_pros', contacts: 'contacts' as const, contactTable: 'depannage_contacts', fk: 'depannage_id', rpc: 'increment_depannage_contacts', dir: 'depannage', dash: 'ma-fiche-depannage', label: 'pro du dépannage', labels: 'pros du dépannage', un: 'un pro du dépannage' },
} as const

interface DemandeRow extends DemandeEtat {
  apercus_to?: Apercu[] | null
  id: string; metier: DemandeMetier; etablissement?: DemandeInput['etablissement']; ville: string; logement: string | null; quand: string | null; frequence: string | null
  budget: string | null; message: string | null; nom: string; email: string; telephone: string | null; source: string | null
  suivi_token?: string | null; host_closed_at?: string | null
}

function resend(): Resend | null {
  const key = process.env.RESEND_API_KEY
  return key ? new Resend(key) : null
}

async function loadPros(metier: DemandeMetier): Promise<Pro[]> {
  const db = getServiceClient()
  const t = T[metier]
  const cols = 'id, slug, full_name, pseudo, email, ville, zone_couverte, villes_couvertes, contacts_count, created_at, user_id'
  const q = (c: string) => db.from(t.table).select(c).eq('status', 'active').eq('is_public', true).not('slug', 'is', null).limit(1000)
  // Photographes : métier et options pour servir d'abord ceux qui font de la vidéo ou du drone (migration 136)
  // Photo et logo : cartes montrées à l'hôte avant l'envoi et dans son suivi (migration 131 pour les photos des équipes)
  const visuel = ', portfolio_photos, logo_url'
  // Dépannage : spécialités, pour servir d'abord ceux qui font ce que l'hôte demande
  const extra = metier === 'photographe' ? ', metier, options' : metier === 'depannage' ? ', specialites' : ''
  let res: { data: unknown; error: { message: string } | null } = await q(`${cols}${extra}${visuel}`)
  if (res.error && /portfolio_photos|logo_url/.test(res.error.message)) res = await q(`${cols}${extra}`)
  if (res.error && /metier|options/.test(res.error.message)) res = await q(cols)
  if (res.error && /villes_couvertes/.test(res.error.message)) res = await q(cols.replace(' villes_couvertes,', ''))
  // Clientèles (hôtels, conciergeries, gîtes ; migration 154) : lues à part, sans bloquer si la colonne manque
  if (!res.error && Array.isArray(res.data) && res.data.length) {
    const { data: cl, error: clErr } = await db.from(t.table).select('id, clienteles').in('id', (res.data as Array<{ id: string }>).map(p => p.id))
    if (!clErr) {
      const byId = new Map(((cl ?? []) as Array<{ id: string; clienteles: string[] | null }>).map(r => [r.id, r.clienteles ?? []]))
      for (const p of res.data as Array<{ id: string; clienteles?: string[] }>) p.clienteles = byId.get(p.id) ?? []
    }
  }
  if (res.error) { log.error('lecture des pros', { metier, err: res.error.message }); return [] }
  // Palier, demande offerte, fiche complète (migration 205) : sans elles, tout le monde reçoit comme avant
  if (Array.isArray(res.data) && res.data.length) {
    const { data: ab, error: abErr } = await db.from(t.table).select('id, tier, demande_offerte_at, fiche_complete').in('id', (res.data as Array<{ id: string }>).map(p => p.id))
    if (abErr) log.error('lecture des paliers', { metier, err: abErr.message })
    else {
      const byId = new Map(((ab ?? []) as Array<AbonnementPro & { id: string }>).map(r => [r.id, r]))
      for (const p of res.data as Array<Pro>) Object.assign(p, { tier: byId.get(p.id)?.tier ?? null, demande_offerte_at: byId.get(p.id)?.demande_offerte_at ?? null, fiche_complete: byId.get(p.id)?.fiche_complete ?? null })
    }
  }
  const admins = await adminUserIds(db)
  // Fiche incomplète : aucune demande (06/12/2026)
  return ((res.data ?? []) as unknown as Pro[]).filter(p => p.email && !isDemoFiche(p, admins) && droitDuPro(p) !== 'aucun')
}

const firstName = (p: Pro) => (p.pseudo || p.full_name || '').split(' ')[0]
const displayName = (p: Pro) => p.pseudo || p.full_name

const proMail = (p: Pro, metier: DemandeMetier): ProMail => ({ nom: displayName(p), ville: p.ville ?? null, url: `${SITE}/annuaires/${T[metier].dir}/${p.slug}` })
const qgUrl = (id: string) => `${APP}/dashboard/admin/qg?onglet=hotes&demande=${id}`

async function emailPro(d: DemandeInput, pro: Pro, metier: DemandeMetier, manuel = false, contactId: string | null = null, offerte = false) {
  const r = resend(); if (!r) return
  const secret = memberMailSecret()
  const { subject, html, text } = proEmail(d, {
    proPrenom: firstName(pro),
    manuel,
    adequation: metier === 'photographe' ? pourquoiCePro(pro, d.frequence) : null,
    filtre: metier === 'photographe' && !!besoinPhoto(d.frequence),
    demandesUrl: `${APP}/dashboard/${T[metier].dash}/demandes`,
    priseUrl: contactId && secret ? `${APP}/demande/prise/${priseToken(metier, contactId, secret)}` : null,
    offerte,
  })
  await r.emails.send({ tags: emailTags('demande-pro'), from: FROM, to: pro.email, replyTo: d.email, subject, html, text })
    .catch(e => log.error('e-mail au pro', { err: e instanceof Error ? e.message : String(e) }))
}

/** Hôte prévenu quand aucun des pros choisis ne fait tout ce qu'il demande (ex. drone pas indiqué sur leur fiche) */
function partiel(d: DemandeInput, metier: DemandeMetier, pros: Pro[]): string | null {
  if (metier !== 'photographe' || !pros.length || pros.some(p => convientAuBesoin(p, d.frequence) === 2)) return null
  const manque = [...new Set(pros.flatMap(p => manquesDuPro(p, d.frequence)))]
  return `Aucun pro près de chez toi n’indique encore ${manque.join(' ni ')} sur sa fiche : ta demande est partie chez ceux qui s’en approchent le plus. Demande-leur s’ils peuvent s’en charger.`
}

const suiviUrl = (token: string) => `${SITE}/ma-demande?t=${token}`

async function emailHote(d: DemandeInput, metier: DemandeMetier, pros: Pro[], vague: number, token?: string | null) {
  const r = resend(); if (!r) return
  const { subject, html } = hoteEmail(d, {
    pros: pros.map(p => proMail(p, metier)),
    vague,
    suiviUrl: token ? suiviUrl(token) : null,
    sansProQui: metier === 'menage' ? 'd’équipe de ménage inscrite' : metier === 'depannage' ? 'de pro du dépannage inscrit' : besoinPhoto(d.frequence)?.video ? 'de vidéaste inscrit' : 'de photographe inscrit',
    guideUrl: `${SITE}/annuaires/${T[metier].dir}`,
    partielNote: partiel(d, metier, pros),
    inscriptionUrl: `${SITE}/annuaires/${T[metier].dir}/inscription`,
  })
  await r.emails.send({ tags: emailTags('demande-hote'), from: FROM, to: d.email, replyTo: EMAIL_REPLY_TO, subject, html })
    .catch(e => log.error('e-mail à l’hôte', { err: e instanceof Error ? e.message : String(e) }))
}

/**
 * Pro gratuit : marque sa demande offerte comme utilisée, sur sa fiche et au
 * registre (un nouveau compte au même SIRET ou téléphone ne la retrouve pas).
 * Écriture conditionnelle : deux envois simultanés n'en offrent qu'une.
 */
async function utiliserOffre(metier: DemandeMetier, pro: Pro): Promise<boolean> {
  const db = getServiceClient()
  const now = new Date().toISOString()
  const { data, error } = await db.from(T[metier].table).update({ demande_offerte_at: now })
    .eq('id', pro.id).eq('tier', 'gratuit').is('demande_offerte_at', null).select('id')
  if (error) { log.error('demande offerte : marquage', { err: error.message }); return false }
  if (!data?.length) return false
  const { error: regErr } = await db.from('pro_identifiants').update({ offre_utilisee_at: now })
    .eq('fiche_kind', KIND[metier]).eq('fiche_id', pro.id).is('offre_utilisee_at', null)
  if (regErr) log.error('demande offerte : registre', { err: regErr.message })
  pro.demande_offerte_at = now
  return true
}

/** Ligne « Demandes reçues » ; `demande_id` (migration 206) retiré si la colonne manque */
async function insererContact(metier: DemandeMetier, row: Record<string, unknown>): Promise<string | null> {
  const db = getServiceClient()
  const t = T[metier]
  let { data, error } = await db.from(t.contactTable).insert(row).select('id').maybeSingle()
  if (error && /demande_id/.test(error.message) && !row.verrouillee) {
    const { demande_id: _d, ...sans } = row
    void _d
    ;({ data, error } = await db.from(t.contactTable).insert(sans).select('id').maybeSingle())
  }
  if (error) { log.error('ligne Demandes reçues', { err: error.message }); return null }
  return (data as { id: string } | null)?.id ?? null
}

/**
 * Aperçu verrouillé pour un pro gratuit qui a utilisé sa demande offerte : la
 * ligne ne contient aucune coordonnée (refusé par la base sinon) ; nom, e-mail,
 * téléphone et message attendent dans contacts_coordonnees. Si elles ne peuvent
 * pas y être gardées, la ligne est retirée (un aperçu qu'on ne pourrait jamais
 * débloquer n'est pas envoyé).
 */
async function envoyerApercu(d: DemandeInput, metier: DemandeMetier, pro: Pro, demandeId: string, manuel = false): Promise<Apercu | null> {
  const db = getServiceClient()
  const t = T[metier]
  const at = new Date().toISOString()
  const contactId = await insererContact(metier, { [t.fk]: pro.id, verrouillee: true, demande_id: demandeId, apercu: apercuDuBesoin(d, at), source_url: `${SITE}/trouver-un-pro#demande-${demandeId}` })
  if (!contactId) return null
  const { error } = await db.from('contacts_coordonnees').insert({
    kind: KIND[metier], contact_id: contactId, demande_id: demandeId,
    contact_email: d.email, contact_name: d.nom, contact_phone: d.telephone, message: messagePourPro(d),
  })
  if (error) {
    log.error('aperçu : coordonnées', { err: error.message })
    await db.from(t.contactTable).delete().eq('id', contactId)
    return null
  }
  const r = resend()
  if (r) {
    const a = apercuDuBesoin(d, at)
    const { subject, html, text } = apercuProEmail({ metier, etablissement: d.etablissement, ville: a.ville, besoin: a.besoin, logement: a.logement, quand: a.quand }, {
      proPrenom: firstName(pro), debloquerUrl: `${APP}/dashboard/${t.dash}/demandes?debloquer=1`,
    })
    await r.emails.send({ tags: emailTags('demande-pro'), from: FROM, to: pro.email, replyTo: EMAIL_REPLY_TO, subject, html, text })
      .catch(e => log.error('e-mail d’aperçu', { err: e instanceof Error ? e.message : String(e) }))
  }
  return { id: pro.id, contact_id: contactId, at, ...(manuel ? { manual: true as const } : {}) }
}

/**
 * Envoie une vague : ligne dans Demandes reçues + e-mail, pour chaque pro.
 * Un gratuit dont la demande offerte vient d'être prise ailleurs reçoit un aperçu à la place.
 */
async function envoyerVague(d: DemandeInput, metier: DemandeMetier, pros: Pro[], round: number, demandeId: string, manuel = false): Promise<{ sent: EnvoiPro[]; apercus: Apercu[] }> {
  const db = getServiceClient()
  const t = T[metier]
  const sent: EnvoiPro[] = []
  const apercus: Apercu[] = []
  for (const pro of pros) {
    let offerte = false
    if (droitDuPro(pro) === 'offerte') {
      offerte = await utiliserOffre(metier, pro)
      if (!offerte) {
        const a = await envoyerApercu(d, metier, pro, demandeId, manuel)
        if (a) apercus.push(a)
        continue
      }
    }
    const contactId = await insererContact(metier, { [t.fk]: pro.id, contact_email: d.email, contact_name: d.nom, message: messagePourPro(d), demande_id: demandeId, source_url: `${SITE}/trouver-un-pro#demande-${demandeId}` })
    await db.rpc(t.rpc, { p_id: pro.id })
    await emailPro(d, pro, metier, manuel, contactId, offerte)
    // Sur le téléphone aussi (28/12/2026) : la cloche du pro la montre dans « À faire »
    if (pro.user_id && contactId) await createNotification({
      recipientId: pro.user_id, category: 'system', type: 'demande_recue', title: `Un hôte te cherche à ${d.ville}`,
      body: 'Regarde sa demande et réponds en deux lignes, le devis peut attendre.', ctaLabel: 'Répondre', ctaHref: `/dashboard/${t.dash}/demandes`,
      dedupKey: `demande_recue:${contactId}`, expiresAt: new Date(Date.now() + 30 * 86_400_000),
    })
    sent.push({ id: pro.id, contact_id: contactId, round, at: new Date().toISOString(), ...(manuel ? { manual: true } : {}) })
  }
  return { sent, apercus }
}

/**
 * Pros à qui envoyer : les plus proches parmi ceux qui peuvent répondre, et
 * des aperçus pour les gratuits qui ont utilisé leur demande offerte (3 au plus
 * par demande, jamais un pro qui a déjà reçu la demande ou un aperçu).
 */
function selection(tous: Pro[], d: Pick<DemandeInput, 'ville' | 'frequence' | 'etablissement'>, deja: Set<string>, n: number, apercusDeja: number): { pros: Pro[]; apercus: Pro[] } {
  const pros = n > 0 ? choisirPros(tous.filter(peutRepondre), d.ville, deja, n, d.frequence, d.etablissement) : []
  const exclus = new Set([...deja, ...pros.map(p => p.id)])
  const reste = APERCUS_MAX - apercusDeja
  const apercus = reste > 0 ? choisirPros(tous.filter(p => droitDuPro(p) === 'apercu'), d.ville, exclus, reste, d.frequence, d.etablissement) : []
  return { pros, apercus }
}

async function envoyerApercus(d: DemandeInput, metier: DemandeMetier, pros: Pro[], demandeId: string): Promise<Apercu[]> {
  const out: Apercu[] = []
  for (const p of pros) { const a = await envoyerApercu(d, metier, p, demandeId); if (a) out.push(a) }
  return out
}

/** sent_to et apercus_to (migration 206 ; sans elle, apercus_to est retiré) */
async function majDemande(id: string, patch: Record<string, unknown>) {
  const db = getServiceClient()
  let { error } = await db.from('demandes_hotes').update(patch).eq('id', id)
  if (error && /apercus_to/.test(error.message)) {
    const { apercus_to: _a, ...sans } = patch
    void _a
    ;({ error } = await db.from('demandes_hotes').update(sans).eq('id', id))
  }
  if (error) log.error('mise à jour de la demande', { err: error.message })
}

/** Nouvelle demande : enregistrement, première vague, e-mails. */
type DemandeCreee = { ok: true; envoyes: number; suivi: string | null; pros: CartePro[]; deja?: true }
/** Ce qu'il faut pour les e-mails regroupés d'une demande en plusieurs villes (jamais renvoyé au navigateur) */
type Interne = { id: string; token: string | null; pros: Pro[]; prosNoms: string[] }

/**
 * Demande en plusieurs villes (29/10/2026) : une demande par ville, chacune
 * avec ses pros, son relais et son lien de suivi, liées par `groupe`
 * (migration 168). Les pros ne voient que la ville qui les concerne.
 */
export async function creerDemandeMultiVilles(d: DemandeInput, acquisition: unknown): Promise<(DemandeCreee & { villes: Array<{ ville: string; envoyes: number; suivi: string | null; pros: CartePro[] }> }) | { error: string }> {
  const villes = [d.ville, ...(d.autresVilles ?? [])]
  const groupe = villes.length > 1 ? randomUUID() : null
  const out: Array<{ ville: string; envoyes: number; suivi: string | null; pros: CartePro[] }> = []
  const internes: Interne[] = []
  let deja = false
  for (const ville of villes) {
    // Une seule ville : e-mails habituels. Plusieurs : les pros de chaque ville reçoivent
    // leur e-mail tout de suite ; l'hôte et Jason reçoivent un seul e-mail regroupé (plus bas).
    const r = await creerDemande({ ...d, ville, autresVilles: [] }, acquisition, groupe, villes.length === 1)
    if ('error' in r) {
      // La première ville est obligatoire ; une ville suivante en échec n'annule pas les autres
      if (!out.length) return r
      log.error('demande multi-villes : une ville en échec', { err: r.error })
      continue
    }
    out.push({ ville, envoyes: r.envoyes, suivi: r.suivi, pros: r.pros })
    if (r.deja) deja = true
    if (r.interne) internes.push(r.interne)
  }
  if (villes.length > 1 && internes.length) await emailsRegroupes(d, out.map((v, i) => ({ ville: v.ville, ...internes[i] })))
  return { ok: true, ...(deja ? { deja: true as const } : {}), envoyes: out.reduce((n, v) => n + v.envoyes, 0), suivi: out[0].suivi, pros: out[0].pros, villes: out }
}

async function emailsRegroupes(d: DemandeInput, villes: Array<{ ville: string } & Interne>) {
  const r = resend()
  if (r) {
    const { subject, html } = hoteMultiEmail(d, villes.map(v => ({ ville: v.ville, pros: v.pros.map(p => proMail(p, d.metier)), suiviUrl: v.token ? suiviUrl(v.token) : null })), { inscriptionUrl: `${SITE}/annuaires/${T[d.metier].dir}/inscription` })
    await r.emails.send({ tags: emailTags('demande-hote'), from: FROM, to: d.email, replyTo: EMAIL_REPLY_TO, subject, html })
      .catch(e => log.error('e-mail à l’hôte (plusieurs villes)', { err: e instanceof Error ? e.message : String(e) }))
  }
  const sansPro = villes.filter(v => !v.pros.length)
  await sendAdminEmail({
    subject: `Demande d’hôte : ${T[d.metier].label} dans ${villes.length} villes${sansPro.length ? ` (${sansPro.length} SANS PRO)` : ''}`,
    text: `${anonymizedNeed(d)}\n\n${villes.map(v => `${v.ville} : ${v.pros.length ? `envoyée à ${v.prosNoms.join(', ')}` : 'sans pro, à transmettre'} (${qgUrl(v.id)})`).join('\n')}`,
    html: adminMultiEmail(d, villes.map(v => ({ ville: v.ville, pros: v.pros.length ? v.prosNoms : [], qgUrl: qgUrl(v.id) }))),
  })
}

/**
 * La même demande déjà envoyée il y a moins de 7 jours et encore ouverte
 * (30/12/2026 : un hôte l'avait envoyée depuis les fiches de deux pros, le QG
 * en montrait deux et le pro recevait un aperçu à débloquer d'un hôte qu'il
 * avait déjà). En cas de doute (lecture impossible), la demande part normalement.
 */
async function demandeDejaEnvoyee(d: DemandeInput): Promise<DemandeRow | null> {
  const { data, error } = await getServiceClient().from('demandes_hotes').select('*')
    .eq('email', d.email).eq('metier', d.metier).in('status', ['envoyee', 'elargie', 'sans_pro'])
    .is('admin_done_at', null).is('host_closed_at', null)
    .gte('created_at', new Date(Date.now() - DOUBLON_JOURS * 86_400_000).toISOString())
    .order('created_at', { ascending: false }).limit(20)
  if (error) { log.error('recherche d’une demande identique', { err: error.message }); return null }
  return ((data ?? []) as unknown as DemandeRow[]).find(r => r.source !== 'exemple' && memeDemande(r, d)) ?? null
}

export async function creerDemande(d: DemandeInput, acquisition: unknown, groupe: string | null = null, emailsSeuls = true): Promise<(DemandeCreee & { interne?: Interne }) | { error: string }> {
  const db = getServiceClient()
  // Une seule ville : la demande identique déjà partie est rendue telle quelle, sans nouvel envoi ni e-mail
  const deja = groupe ? null : await demandeDejaEnvoyee(d)
  if (deja) {
    const recus = new Set(deja.sent_to.map(s => s.id))
    const pros = recus.size ? (await loadPros(d.metier)).filter(p => recus.has(p.id)) : []
    return { ok: true, deja: true, envoyes: deja.sent_to.length, suivi: deja.suivi_token ?? null, pros: pros.map(p => cartePro(p, d.metier, d.frequence, SUPABASE_URL)) }
  }
  const base = {
    // Demandes envoyées ensemble dans plusieurs villes (migration 168) : retiré plus bas si la colonne manque
    ...(groupe ? { groupe } : {}),
    metier: d.metier, ville: d.ville, logement: d.logement, quand: d.quand, frequence: d.frequence, budget: d.budget,
    message: d.message, nom: d.nom, email: d.email, telephone: d.telephone, source: d.source,
    // Type d'hébergement (migration 154) : retiré plus bas si la colonne manque
    ...(d.etablissement ? { etablissement: d.etablissement } : {}),
    acquisition: acquisition && typeof acquisition === 'object' ? acquisition : null,
    consent_at: new Date().toISOString(),
  }
  // Lien de suivi secret (migration 139 ; sans elle, la demande part sans lien de suivi)
  let token: string | null = randomBytes(16).toString('hex')
  let { data: row, error } = await db.from('demandes_hotes').insert({ ...base, suivi_token: token }).select('id').maybeSingle()
  if (error && /groupe/.test(error.message)) {
    delete (base as { groupe?: string }).groupe
    ;({ data: row, error } = await db.from('demandes_hotes').insert({ ...base, suivi_token: token }).select('id').maybeSingle())
  }
  if (error && /etablissement/.test(error.message)) {
    delete (base as { etablissement?: string }).etablissement
    ;({ data: row, error } = await db.from('demandes_hotes').insert({ ...base, suivi_token: token }).select('id').maybeSingle())
  }
  if (error && /suivi_token/.test(error.message)) {
    token = null
    ;({ data: row, error } = await db.from('demandes_hotes').insert(base).select('id').maybeSingle())
  }
  if (error || !row) {
    log.error('enregistrement de la demande', { err: error?.message })
    return { error: 'Envoi impossible pour le moment. Réessaie dans quelques minutes.' }
  }
  const id = (row as { id: string }).id
  const choix = selection(await loadPros(d.metier), d, new Set(), PROS_PAR_VAGUE, 0)
  const vague = choix.pros.length ? await envoyerVague(d, d.metier, choix.pros, 1, id) : { sent: [], apercus: [] }
  const sent = vague.sent
  const apercus = [...vague.apercus, ...await envoyerApercus(d, d.metier, choix.apercus.slice(0, Math.max(0, APERCUS_MAX - vague.apercus.length)), id)]
  // Pros qui ont vraiment reçu la demande en entier (cartes, e-mails, QG)
  const pros = choix.pros.filter(p => sent.some(s => s.id === p.id))
  await majDemande(id, {
    sent_to: sent, apercus_to: apercus, status: sent.length ? 'envoyee' : 'sans_pro', last_round_at: new Date().toISOString(),
    admin_notified_at: sent.length ? null : new Date().toISOString(),
  })
  const prosNoms = pros.map(p => d.metier === 'photographe' && besoinPhoto(d.frequence) ? `${displayName(p)} (${adequationLabel(convientAuBesoin(p, d.frequence)).toLowerCase()})` : displayName(p))
  const publique = { ok: true as const, envoyes: sent.length, suivi: token, pros: pros.map(p => cartePro(p, d.metier, d.frequence, SUPABASE_URL)) }
  // Demande en plusieurs villes : e-mails à l'hôte et à Jason regroupés par l'appelant
  if (!emailsSeuls) return { ...publique, interne: { id, token, pros: sent.length ? pros : [], prosNoms } }
  await emailHote(d, d.metier, pros, 1, token)
  const suite = sent.length ? `Envoyée à : ${prosNoms.join(', ')}.` : 'Aucun pro de l’annuaire dans la zone qui propose ce besoin : à transmettre à la main depuis le QG, ou à présenter aux pros de la ville (sans les coordonnées de l’hôte).'
  await sendAdminEmail({
    subject: sent.length ? `Demande d’hôte : ${T[d.metier].label} à ${d.ville} (${sent.length} pro${sent.length > 1 ? 's' : ''})` : `Demande d’hôte SANS PRO : ${T[d.metier].label} à ${d.ville}`,
    text: `${anonymizedNeed(d)}\n\n${suite}\n\nLa fiche de la demande : ${qgUrl(id)}`,
    html: adminEmail(d, {
      etiquette: sent.length ? 'Nouvelle demande' : 'Nouvelle demande · sans pro',
      title: `Un hôte cherche ${T[d.metier].un} à ${d.ville}`,
      texte: sent.length ? `Partie chez ${sent.length} pro${sent.length > 1 ? 's' : ''} de l’annuaire.` : 'Aucun pro de l’annuaire dans la zone qui propose ce besoin : à transmettre à la main depuis le QG, ou à présenter aux pros de la ville (sans les coordonnées de l’hôte).',
      pros: sent.length ? prosNoms : [],
      qgUrl: qgUrl(id),
    }),
  })
  return publique
}

/** Cron quotidien : relances (48 h sans réponse), nouveaux pros, purge 12 mois. */
export async function traiterDemandes(now = new Date()): Promise<{ elargies: number; transmises: number; sansPro: number; purgees: number }> {
  const db = getServiceClient()
  const out = { elargies: 0, transmises: 0, sansPro: 0, purgees: 0 }
  const { data, error } = await db.from('demandes_hotes')
    .select('*')
    .in('status', ['envoyee', 'elargie', 'sans_pro']).gte('created_at', new Date(now.getTime() - 35 * 86_400_000).toISOString()).limit(200)
  if (error) { if (!/demandes_hotes/.test(error.message)) log.error('relances des demandes', { err: error.message }); return out }
  const rows = (data ?? []) as unknown as DemandeRow[]

  // Statuts des lignes « Demandes reçues » des dernières vagues
  const statuts = new Map<string, string>()
  // Tous les métiers (avant le 06/12/2026 : le dépannage était oublié, ses demandes étaient relancées
  // même quand le pro avait répondu)
  for (const metier of Object.keys(T) as DemandeMetier[]) {
    const ids = rows.filter(r => r.metier === metier).flatMap(r => r.sent_to.map(s => s.contact_id)).filter(Boolean) as string[]
    if (!ids.length) continue
    const { data: c } = await db.from(T[metier].contactTable).select('id, status').in('id', ids)
    for (const x of (c ?? []) as Array<{ id: string; status: string }>) statuts.set(x.id, x.status)
  }

  const prosCache = new Map<DemandeMetier, Pro[]>()
  for (const r of rows) {
    const action = prochaineAction(r, statuts, now)
    if (action === 'rien') continue
    if (!prosCache.has(r.metier)) prosCache.set(r.metier, await loadPros(r.metier))
    // Relais par pro : chaque pro silencieux depuis 48 h est remplacé par un autre (9 pros au plus par demande)
    const aRelayer = action === 'elargir' ? prosARelayer(r, statuts, now) : []
    const relayes = new Set(aRelayer.map(s => s.contact_id ?? s.id))
    const sentTo = r.sent_to.map(s => relayes.has(s.contact_id ?? s.id) ? { ...s, relaye_at: now.toISOString() } : s)
    const n = action === 'elargir' ? Math.min(aRelayer.length, PROS_MAX_PAR_DEMANDE - r.sent_to.length) : PROS_PAR_VAGUE
    const apercusTo = r.apercus_to ?? []
    const deja = new Set([...r.sent_to.map(s => s.id), ...apercusTo.map(a => a.id)])
    const choix = selection(prosCache.get(r.metier)!, r, deja, n, apercusTo.length)
    const pros = choix.pros
    if (!pros.length) {
      const nouveauxApercus = await envoyerApercus(r, r.metier, choix.apercus, r.id)
      if (action === 'elargir') {
        // Plus aucun pro en attente de réponse : la demande passe sans pro (Jason prévenu)
        const enAttente = sentTo.some(s => !s.relaye_at && !s.manual)
        await majDemande(r.id, { sent_to: sentTo, apercus_to: [...apercusTo, ...nouveauxApercus], ...(enAttente || sentTo.some(s => s.manual) ? {} : { status: 'sans_pro', admin_notified_at: now.toISOString() }) })
        if (enAttente || sentTo.some(s => s.manual)) continue
        out.sansPro++
        const texte = 'Aucun des pros sollicités n’a répondu sous 48 h et il n’y en a pas d’autres dans la zone.'
        await sendAdminEmail({
          subject: `Demande d’hôte sans réponse : ${T[r.metier].label} à ${r.ville}`,
          text: `${anonymizedNeed(r)}\n\n${texte}\n\n${qgUrl(r.id)}`,
          html: adminEmail(r, { etiquette: 'Sans réponse sous 48 h', title: `Un hôte cherche ${T[r.metier].un} à ${r.ville}`, texte, pros: [], qgUrl: qgUrl(r.id) }),
        })
      }
      else if (nouveauxApercus.length) await majDemande(r.id, { apercus_to: [...apercusTo, ...nouveauxApercus] })
      continue
    }
    const round = Math.max(0, ...(aRelayer.length ? aRelayer : r.sent_to).map(s => s.round)) + 1
    const vague = await envoyerVague(r, r.metier, pros, round, r.id)
    const nouveauxApercus = [...vague.apercus, ...await envoyerApercus(r, r.metier, choix.apercus.slice(0, Math.max(0, APERCUS_MAX - apercusTo.length - vague.apercus.length)), r.id)]
    await majDemande(r.id, {
      sent_to: [...sentTo, ...vague.sent], apercus_to: [...apercusTo, ...nouveauxApercus],
      ...(vague.sent.length ? { status: 'elargie', last_round_at: now.toISOString() } : {}),
    })
    const recus = pros.filter(p => vague.sent.some(s => s.id === p.id))
    if (recus.length) await emailHote(r, r.metier, recus, round, r.suivi_token)
    if (action === 'elargir') out.elargies++; else out.transmises++
  }

  // Coordonnées des aperçus jamais débloqués : effacées après 30 jours (l'aperçu reste, sans rien à débloquer)
  const { error: coordErr } = await db.from('contacts_coordonnees').delete().lt('created_at', new Date(now.getTime() - DEBLOCAGE_JOURS * 86_400_000).toISOString())
  if (coordErr && !/contacts_coordonnees/.test(coordErr.message)) log.error('purge des coordonnées en attente', { err: coordErr.message })

  const limite = new Date(now); limite.setMonth(limite.getMonth() - CONSERVATION_MOIS)
  const { count } = await db.from('demandes_hotes').delete({ count: 'exact' }).lt('created_at', limite.toISOString())
  out.purgees = count ?? 0
  return out
}

/** Pros proposés dans le QG pour un envoi à la main (sans leur e-mail) */
export async function listProsChoix(metier: DemandeMetier): Promise<ProChoix[]> {
  return (await loadPros(metier)).map(p => ({
    id: p.id, nom: displayName(p), slug: p.slug, ville: p.ville, zone_couverte: p.zone_couverte,
    villes_couvertes: p.villes_couvertes ?? null, contacts_count: p.contacts_count ?? null,
    metier: p.metier ?? null, options: p.options ?? null,
  }))
}

async function emailHoteManuel(d: DemandeInput & { suivi_token?: string | null }, metier: DemandeMetier, pro: Pro, premier: boolean) {
  const r = resend(); if (!r) return
  const { subject, html } = hoteManuelEmail(d, proMail(pro, metier), d.suivi_token ? suiviUrl(d.suivi_token) : null, premier)
  await r.emails.send({ tags: emailTags('demande-hote'), from: FROM, to: d.email, replyTo: EMAIL_REPLY_TO, subject, html })
    .catch(e => log.error('e-mail à l’hôte (envoi manuel)', { err: e instanceof Error ? e.message : String(e) }))
}

/** QG : l'admin transmet la demande à un pro de l'annuaire qu'il a choisi */
export async function envoyerAUnPro(demandeId: string, proId: string): Promise<{ ok: true; nom: string; apercu?: boolean } | { error: string }> {
  const db = getServiceClient()
  const { data, error } = await db.from('demandes_hotes')
    .select('*')
    .eq('id', demandeId).maybeSingle()
  if (error || !data) return { error: 'Demande introuvable.' }
  const d = data as unknown as DemandeRow
  if (d.sent_to.some(s => s.id === proId)) return { error: 'Ce pro a déjà reçu la demande.' }
  const apercusTo = d.apercus_to ?? []
  const pro = (await loadPros(d.metier)).find(p => p.id === proId)
  if (!pro) return { error: 'Ce pro n’est pas (ou plus) en ligne dans l’annuaire, ou sa fiche est incomplète.' }
  // Pro gratuit qui a utilisé sa demande offerte : même règle qu'à l'envoi automatique, un aperçu seulement
  if (droitDuPro(pro) === 'apercu') {
    if (apercusTo.some(a => a.id === proId)) return { error: 'Ce pro a déjà reçu un aperçu de la demande.' }
    const a = await envoyerApercu(d, d.metier, pro, d.id, true)
    if (!a) return { error: 'L’aperçu n’a pas pu être envoyé. Réessaie dans un instant.' }
    await majDemande(d.id, { apercus_to: [...apercusTo, a] })
    return { ok: true, nom: displayName(pro), apercu: true }
  }
  const round = Math.max(1, ...d.sent_to.map(s => s.round))
  const { sent, apercus } = await envoyerVague(d, d.metier, [pro], round, d.id, true)
  await majDemande(d.id, {
    sent_to: [...d.sent_to, ...sent],
    ...(apercus.length ? { apercus_to: [...apercusTo, ...apercus] } : {}),
    ...(sent.length ? { status: d.status === 'sans_pro' ? 'elargie' : d.status, last_round_at: new Date().toISOString() } : {}),
  })
  if (!sent.length) return apercus.length ? { ok: true, nom: displayName(pro), apercu: true } : { error: 'L’envoi n’a pas pu se faire. Réessaie dans un instant.' }
  await emailHoteManuel(d, d.metier, pro, d.sent_to.length === 0)
  return { ok: true, nom: displayName(pro) }
}

// ── Ce que voit l'hôte : aperçu avant l'envoi, suivi après ──────────

/** Fiches en ligne d'un métier, sans e-mail, gardées 5 min (la page d'envoi interroge à chaque ville tapée) */
const prosPublics = (metier: DemandeMetier) => unstable_cache(
  async (): Promise<ProPublic[]> => (await loadPros(metier)).map(p => ({
    id: p.id, slug: p.slug, full_name: p.full_name, pseudo: p.pseudo, ville: p.ville, zone_couverte: p.zone_couverte,
    villes_couvertes: p.villes_couvertes ?? null, contacts_count: p.contacts_count ?? null, created_at: p.created_at ?? null,
    metier: p.metier ?? null, options: p.options ?? null, clienteles: p.clienteles ?? null, portfolio_photos: p.portfolio_photos ?? null, logo_url: p.logo_url ?? null,
    tier: p.tier ?? null, demande_offerte_at: p.demande_offerte_at ?? null, fiche_complete: p.fiche_complete ?? null,
  })),
  ['demandes-pros-publics-v3', metier],
  { revalidate: 300, tags: ['demandes-pros'] },
)()

/** Les pros qui recevraient la demande maintenant (même règle que l'envoi) */
export async function apercuDemande(metier: DemandeMetier, ville: string, besoin: string | null, etablissement: string | null = null): Promise<{ pros: CartePro[]; phrase: string }> {
  const pros = choisirPros((await prosPublics(metier)).filter(peutRepondre), ville, new Set(), undefined, besoin, etablissement)
  return { pros: pros.map(p => cartePro(p, metier, besoin, SUPABASE_URL)), phrase: apercuPhrase(metier, pros.length, ville, besoin) }
}

async function demandeParJeton(token: string): Promise<(DemandeRow & { id: string }) | null> {
  if (!isSuiviToken(token)) return null
  const { data, error } = await getServiceClient().from('demandes_hotes').select('*').eq('suivi_token', token).maybeSingle()
  if (error) { if (!/suivi_token/.test(error.message)) log.error('suivi : lecture', { err: error.message }); return null }
  return (data as unknown as DemandeRow & { id: string }) ?? null
}

/** Suivi de l'hôte : à qui la demande est partie, qui l'a prise en main, prochain relais */
export async function suiviDemande(token: string): Promise<SuiviVue | null> {
  const r = await demandeParJeton(token)
  if (!r) return null
  const db = getServiceClient()
  const t = T[r.metier]
  const ids = r.sent_to.map(s => s.contact_id).filter(Boolean) as string[]
  const statuts = new Map<string, string>()
  if (ids.length) {
    const { data } = await db.from(t.contactTable).select('id, status').in('id', ids)
    for (const x of (data ?? []) as Array<{ id: string; status: string }>) statuts.set(x.id, x.status)
  }
  const fiches = new Map((await prosPublics(r.metier)).filter(p => r.sent_to.some(s => s.id === p.id)).map(p => {
    const { adequation: _a, ...c } = cartePro(p, r.metier, r.frequence, SUPABASE_URL)
    void _a
    return [p.id, c] as const
  }))
  return suiviVue(r as SuiviRow, statuts, fiches, new Date())
}

/** « J'ai trouvé mon pro » : la demande est fermée, plus aucun relais */
export async function fermerDemande(token: string): Promise<boolean> {
  const r = await demandeParJeton(token)
  if (!r) return false
  if (r.status === 'close') return true
  return fermerDemandeParId(r.id, 'L’hôte indique avoir trouvé son pro.')
}

/** Ferme une demande (suivi de l'hôte, relance de 48 h) : plus aucun relais, coordonnées en attente effacées */
export async function fermerDemandeParId(id: string, raison: string): Promise<boolean> {
  const db = getServiceClient()
  const { data: r, error: lecture } = await db.from('demandes_hotes').select('id, metier, ville, status').eq('id', id).maybeSingle()
  if (lecture || !r) return false
  if (r.status === 'close') return true
  const { error } = await db.from('demandes_hotes').update({ status: 'close', host_closed_at: new Date().toISOString() }).eq('id', id)
  if (error) { log.error('suivi : fermeture', { err: error.message }); return false }
  // Demande fermée : plus rien à débloquer, les coordonnées en attente sont effacées
  const { error: coordErr } = await db.from('contacts_coordonnees').delete().eq('demande_id', id)
  if (coordErr && !/contacts_coordonnees/.test(coordErr.message)) log.error('suivi : effacement des coordonnées', { err: coordErr.message })
  const metier = r.metier as DemandeMetier
  await sendAdminEmail({ subject: `Demande d’hôte fermée par l’hôte : ${T[metier].label} à ${r.ville}`, text: `${raison}\n\n${APP}/dashboard/admin/qg?onglet=hotes&demande=${id}` })
  return true
}

/**
 * « Pas encore » (relance de 48 h, 06/12/2026) : la demande repart tout de
 * suite chez d'autres pros proches. Les pros qui l'avaient sont considérés
 * comme relayés ; sans autre pro dans la zone, Jason est prévenu (QG).
 */
export async function relancerMaintenant(demandeId: string, now = new Date(), qui: 'hote' | 'pro' = 'hote'): Promise<{ nouveaux: number }> {
  const db = getServiceClient()
  const { data, error } = await db.from('demandes_hotes').select('*').eq('id', demandeId).maybeSingle()
  if (error || !data) return { nouveaux: 0 }
  const r = data as unknown as DemandeRow
  // Demande d'exemple (e-mails de démonstration envoyés à Jason) : jamais transmise à de vrais pros
  if (r.status === 'close' || (r as { source?: string | null }).source === 'exemple') return { nouveaux: 0 }
  // Les pros qui l'avaient prise sont écartés : sinon la demande resterait « prise en charge »
  // et ne serait plus jamais relayée si les nouveaux pros ne répondent pas (26/12/2026)
  const contactIds = r.sent_to.map(s => s.contact_id).filter(Boolean) as string[]
  const { data: lignes } = contactIds.length ? await db.from(T[r.metier].contactTable).select('id, status').in('id', contactIds) : { data: [] }
  const pris = new Set(((lignes ?? []) as Array<{ id: string; status: string }>).filter(c => c.status !== 'nouvelle').map(c => c.id))
  const sentTo = r.sent_to.map(s => ({
    ...s, relaye_at: s.relaye_at ?? now.toISOString(),
    ...(!s.ecarte_at && s.contact_id && pris.has(s.contact_id) ? { ecarte_at: now.toISOString() } : {}),
  }))
  const n = Math.max(0, Math.min(PROS_PAR_VAGUE, PROS_MAX_PAR_DEMANDE - r.sent_to.length))
  const apercusTo = r.apercus_to ?? []
  const deja = new Set([...r.sent_to.map(s => s.id), ...apercusTo.map(a => a.id)])
  const choix = selection(await loadPros(r.metier), r, deja, n, apercusTo.length)
  if (!choix.pros.length) {
    const nouveauxApercus = await envoyerApercus(r, r.metier, choix.apercus, r.id)
    await majDemande(r.id, { sent_to: sentTo, apercus_to: [...apercusTo, ...nouveauxApercus], status: 'sans_pro', admin_notified_at: now.toISOString() })
    const texte = `${qui === 'pro' ? 'Le pro qui s’en occupait ne peut finalement pas' : 'L’hôte n’a pas encore trouvé (réponse à la relance)'} et il n’y a plus d’autre pro dans la zone : à transmettre à la main.`
    await sendAdminEmail({
      subject: `Demande d’hôte à relancer à la main : ${T[r.metier].label} à ${r.ville}`,
      text: `${anonymizedNeed(r)}\n\n${texte}\n\n${qgUrl(r.id)}`,
      html: adminEmail(r, { etiquette: 'Pas encore trouvé', title: `Un hôte cherche toujours ${T[r.metier].un} à ${r.ville}`, texte, pros: [], qgUrl: qgUrl(r.id) }),
    })
    return { nouveaux: 0 }
  }
  const round = Math.max(0, ...r.sent_to.map(s => s.round)) + 1
  const vague = await envoyerVague(r, r.metier, choix.pros, round, r.id)
  const nouveauxApercus = [...vague.apercus, ...await envoyerApercus(r, r.metier, choix.apercus.slice(0, Math.max(0, APERCUS_MAX - apercusTo.length - vague.apercus.length)), r.id)]
  await majDemande(r.id, {
    sent_to: [...sentTo, ...vague.sent], apercus_to: [...apercusTo, ...nouveauxApercus],
    ...(vague.sent.length ? { status: 'elargie', last_round_at: now.toISOString() } : {}),
  })
  const recus = choix.pros.filter(p => vague.sent.some(s => s.id === p.id))
  if (recus.length) await emailHote(r, r.metier, recus, round, r.suivi_token)
  return { nouveaux: vague.sent.length }
}

/** Noms affichés et adresses des fiches des pros d'une demande (relance de l'hôte) */
export async function prosPourRelance(metier: DemandeMetier, ids: string[]): Promise<Array<{ id: string; nom: string; url: string }>> {
  if (!ids.length) return []
  const { data, error } = await getServiceClient().from(T[metier].table).select('id, full_name, pseudo, slug').in('id', ids)
  if (error) { log.error('relance : fiches', { err: error.message }); return [] }
  const byId = new Map(((data ?? []) as Array<{ id: string; full_name: string; pseudo: string | null; slug: string | null }>).map(p => [p.id, p]))
  return ids.map(id => byId.get(id)).filter(Boolean).map(p => ({ id: p!.id, nom: p!.pseudo || p!.full_name, url: p!.slug ? `${SITE}/annuaires/${T[metier].dir}/${p!.slug}` : SITE }))
}
