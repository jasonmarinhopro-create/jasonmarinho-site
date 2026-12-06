// Outil admin « Créer le compte et inviter » (06/12/2026, accord de Jason) :
// une fiche pro en ligne sans compte (compte supprimé, fiche restée seule)
// retrouve un propriétaire sans rien demander au pro.
//  1. compte créé avec l'e-mail de la fiche, comme une inscription du site
//     (adresse déjà confirmée, sans mot de passe) ;
//  2. fiche rattachée (seulement si elle n'a toujours pas de compte), puis
//     son SIRET et son téléphone au registre pro_identifiants ;
//  3. invitation envoyée par Resend : lien vers « Choisis ton mot de passe ».
// Rien ne change sur la fiche elle-même (palier, statut, abonnement Stripe).
import 'server-only'
import { Resend } from 'resend'
import { getServiceClient } from '@/lib/supabase/service'
import { requireAdmin, type AdminResult } from '@/lib/pros/admin-fiche'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { invitationProEmail } from '@/lib/email/auth-emails'
import { EMAIL_FROM, EMAIL_REPLY_TO } from '@/lib/email/template'
import { emailTags } from '@/lib/email/tracking'
import { logger } from '@/lib/logger'

const log = logger('pros/inviter-pro')
const APP = process.env.NEXT_PUBLIC_APP_URL || 'https://app.jasonmarinho.com'

/** Source d'inscription, la même que les inscriptions du site (scripts/api-pro/<métier>/signup.cjs) */
export const SOURCE: Record<ProKind, string> = {
  photographer: 'annuaire_photographes',
  cleaner: 'annuaire_menage',
  depannage: 'annuaire_depannage',
}
const ESPACE: Record<ProKind, string> = {
  photographer: 'photographe',
  cleaner: 'équipe de ménage',
  depannage: 'dépannage et maintenance',
}

/** Lien de l'invitation : jeton vérifié par la page, pas par un simple clic (antivirus des messageries) */
export const lienInvitation = (hashedToken: string) =>
  `${APP}/auth/reset-password?t=${encodeURIComponent(hashedToken)}&bienvenue=1`

export async function inviterProSansCompte(kind: ProKind, ficheId: string): Promise<AdminResult & { avertissement?: string }> {
  const auth = await requireAdmin()
  if ('error' in auth) return { error: auth.error }
  const M = METIERS[kind]
  const db = getServiceClient()

  const { data: f } = await db.from(M.table)
    .select('id, user_id, email, full_name, pseudo')
    .eq('id', ficheId).maybeSingle()
  if (!f) return { error: 'Fiche introuvable' }
  if (f.user_id) return { error: 'Cette fiche a déjà un compte.' }
  const email = String(f.email || '').trim().toLowerCase()
  if (!email) return { error: 'Cette fiche n’a pas d’adresse e-mail.' }

  // 1. Compte (refus si un compte existe déjà à cet e-mail : on ne rattache pas à l'aveugle)
  const { data: created, error: createErr } = await db.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { full_name: f.full_name ?? '', signup_source: SOURCE[kind] },
  })
  if (createErr || !created?.user) {
    const existe = /already|exists|registered/i.test(createErr?.message ?? '')
    if (!existe) log.error('createUser', { msg: createErr?.message })
    return { error: existe ? 'Un compte existe déjà à cet e-mail : rattachement à faire à la main.' : 'Création du compte impossible, réessaie.' }
  }
  const userId = created.user.id
  await db.from('profiles').upsert({ id: userId, email, full_name: f.full_name ?? null }, { onConflict: 'id', ignoreDuplicates: true })

  // 2. Rattachement, seulement si la fiche n'a toujours pas de compte
  const { data: lie, error: lieErr } = await db.from(M.table)
    .update({ user_id: userId })
    .eq('id', ficheId)
    .is('user_id', null)
    .select('id')
  if (lieErr || !lie?.length) {
    await db.auth.admin.deleteUser(userId).catch(() => {})
    return { error: 'La fiche a changé entre-temps : rien n’a été fait.' }
  }
  // Registre SIRET et téléphone (table absente avant la migration 205 : sans effet)
  await db.from('pro_identifiants').update({ user_id: userId })
    .eq('fiche_kind', kind).eq('fiche_id', ficheId).is('user_id', null)

  // 3. Invitation
  const { data: link, error: linkErr } = await db.auth.admin.generateLink({ type: 'recovery', email })
  if (linkErr || !link?.properties?.hashed_token) {
    log.error('generateLink', { msg: linkErr?.message })
    return { success: true, avertissement: 'Compte créé et fiche rattachée, mais l’invitation n’est pas partie : le pro peut passer par « Mot de passe oublié ».' }
  }
  const mail = invitationProEmail({
    prenom: String(f.full_name ?? '').trim().split(/\s+/)[0] || null,
    nomFiche: String(f.pseudo || f.full_name || ''),
    espaceLabel: ESPACE[kind],
    link: lienInvitation(link.properties.hashed_token),
  })
  try {
    const key = process.env.RESEND_API_KEY
    if (!key) throw new Error('RESEND_API_KEY manquante')
    const { error: sendErr } = await new Resend(key).emails.send({
      tags: emailTags('compte'), from: EMAIL_FROM, replyTo: EMAIL_REPLY_TO, to: email,
      subject: mail.subject, html: mail.html,
    })
    if (sendErr) throw new Error(sendErr.message)
  } catch (e) {
    log.error('resend', { err: String(e) })
    return { success: true, avertissement: 'Compte créé et fiche rattachée, mais l’e-mail d’invitation n’est pas parti : le pro peut passer par « Mot de passe oublié ».' }
  }
  return { success: true }
}
