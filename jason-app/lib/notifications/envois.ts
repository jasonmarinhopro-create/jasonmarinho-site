import 'server-only'
// Envois lancés depuis la cloche, la page Notifications ou l'accueil, et envois
// automatiques (28/12/2026). Jamais deux fois le même message : la ligne
// message_sends est posée avant l'envoi, et retirée s'il échoue.
import type { SupabaseClient } from '@supabase/supabase-js'
import { getServiceClient } from '@/lib/supabase/service'
import { sendEmail } from '@/lib/email/send'
import { buildEmail, emailP, escHtml } from '@/lib/email/template'
import { contractFrom, contractInviteEmail } from '@/lib/email/contract-emails'
import { toEmailLang } from '@/lib/email/contract-i18n'
import { cleanCgv, type ContractDetails } from '@/lib/contracts/details'
import type { PretComplet } from '@/lib/messages/prets'
import { objetMessage } from './objet'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'
export type Resultat = { ok: true; deja?: boolean } | { ok: false; error: string }

/** « clé|moment » : la clé du séjour contient elle-même un « | » */
export function couperId(id: string): { cle: string; moment: string } | null {
  const i = id.lastIndexOf('|')
  return i > 0 ? { cle: id.slice(0, i), moment: id.slice(i + 1) } : null
}

const paragraphes = (t: string) => t.trim().split(/\n{2,}/).map(p => emailP(escHtml(p).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" style="color:#004C3F;font-weight:600;">$1</a>').replace(/\n/g, '<br>'))).join('')

/** Un message aux voyageurs, par e-mail, au nom de l'hôte */
export async function envoyerMessage(userId: string, m: PretComplet, hote: { nom: string | null; email: string | null }): Promise<Resultat> {
  if (!m.email) return { ok: false, error: 'Pas d’e-mail pour ce voyageur.' }
  if (m.trous.length) return { ok: false, error: 'Il manque une info dans ce message. Complète-le d’abord.' }
  const id = couperId(m.id)
  if (!id) return { ok: false, error: 'Message inconnu.' }
  const db = getServiceClient()
  const pose = await db.from('message_sends').insert({ user_id: userId, reservation_key: id.cle, moment: id.moment })
  if (pose.error?.code === '23505') return { ok: true, deja: true }
  if (pose.error) return { ok: false, error: 'L’envoi n’a pas pu démarrer. Réessaie.' }
  const nom = hote.nom?.trim() || 'Ton hôte'
  const objet = objetMessage(m)
  const r = await sendEmail({
    to: m.email, subject: objet, categorie: 'voyageur', from: contractFrom(hote.nom ?? ''), replyTo: hote.email,
    html: buildEmail({ title: escHtml(objet), preview: m.texte.replace(/\s+/g, ' ').slice(0, 110), body: paragraphes(m.texte), footer: `E-mail envoyé pour le compte de ${escHtml(nom)} par Guidhôte.${hote.email ? '<br>Pour répondre à ton hôte, réponds simplement à cet e-mail.' : ''}` }),
  })
  if (!r.ok) {
    await db.from('message_sends').delete().eq('user_id', userId).eq('reservation_key', id.cle).eq('moment', id.moment)
    return { ok: false, error: 'L’e-mail n’est pas parti. Réessaie dans un instant.' }
  }
  return { ok: true }
}

export async function noterRelance(userId: string, cle: string) {
  await getServiceClient().from('notification_relances').upsert({ user_id: userId, cle, fait_at: new Date().toISOString() }, { onConflict: 'user_id,cle' })
}

/** Relance de signature : l'e-mail d'invitation, dans la langue du contrat */
export async function relancerSignature(userId: string, contratId: string, db: SupabaseClient = getServiceClient()): Promise<Resultat> {
  const { data: c } = await db.from('contracts')
    .select('id, token, statut, langue, details, bailleur_prenom, bailleur_nom, bailleur_email, locataire_prenom, locataire_nom, locataire_email, logement_nom, logement_adresse, date_arrivee, date_depart')
    .eq('id', contratId).eq('user_id', userId).maybeSingle()
  if (!c) return { ok: false, error: 'Contrat introuvable.' }
  if (c.statut !== 'en_attente') return { ok: true, deja: true }
  if (!c.locataire_email) return { ok: false, error: 'Pas d’e-mail pour ce voyageur.' }
  const lang = toEmailLang(c.langue)
  const jour = (iso: string) => new Date(iso).toLocaleDateString(lang === 'pt' ? 'pt-PT' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  const hostName = `${c.bailleur_prenom ?? ''} ${c.bailleur_nom ?? ''}`.trim()
  const mail = contractInviteEmail({
    lang, hostName, guestName: `${c.locataire_prenom ?? ''} ${c.locataire_nom ?? ''}`.trim(), property: c.logement_nom ?? c.logement_adresse ?? '',
    adresse: c.logement_nom ? c.logement_adresse : null, arrivee: jour(c.date_arrivee), depart: jour(c.date_depart),
    signUrl: `${APP_URL}/sign/${c.token}`, cgv: !!cleanCgv((c.details as ContractDetails | null)?.cgv),
  })
  const r = await sendEmail({ to: c.locataire_email, subject: `${lang === 'pt' ? 'Lembrete:' : 'Rappel :'} ${mail.subject}`, html: mail.html, from: contractFrom(hostName), replyTo: c.bailleur_email || null, categorie: 'voyageur' })
  if (!r.ok) return { ok: false, error: 'L’e-mail n’est pas parti. Réessaie dans un instant.' }
  await noterRelance(userId, `contrat:${contratId}`)
  return { ok: true }
}

