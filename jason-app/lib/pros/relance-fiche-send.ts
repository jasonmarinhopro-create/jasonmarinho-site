// Envoi de la relance « fiche incomplète » depuis l'admin Pros (voir relance-fiche.ts).
import 'server-only'
import { Resend } from 'resend'
import { getServiceClient } from '@/lib/supabase/service'
import { requireAdmin, type AdminResult } from '@/lib/pros/admin-fiche'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { etatVisibilite } from '@/lib/pros/fiche-visible'
import { relanceFicheEmail, relanceTropTot } from '@/lib/pros/relance-fiche'
import { EMAIL_FROM, EMAIL_REPLY_TO } from '@/lib/email/template'
import { emailTags } from '@/lib/email/tracking'
import { logger } from '@/lib/logger'

const log = logger('pros/relance-fiche')
const APP = process.env.NEXT_PUBLIC_APP_URL || 'https://app.jasonmarinho.com'

export async function relancerFicheIncomplete(kind: ProKind, ficheId: string): Promise<AdminResult & { relanceAt?: string }> {
  const auth = await requireAdmin()
  if ('error' in auth) return { error: auth.error }
  const M = METIERS[kind]
  const db = getServiceClient()

  const { data: f, error } = await db.from(M.table)
    .select('id, user_id, email, full_name, pseudo, prenom, nom, status, logo_url, portfolio_photos, bio, ville, telephone_e164, siret_verifie_at, dispense_fiche_complete, fiche_complete')
    .eq('id', ficheId).maybeSingle()
  if (error || !f) return { error: 'Fiche introuvable' }
  if (f.status !== 'active') return { error: 'Seule une fiche active peut être relancée.' }
  const vis = etatVisibilite(f)
  if (vis.etat !== 'invisible') return { error: 'Cette fiche est déjà complète.' }

  // Une relance par 24 h (colonne absente avant la migration 212 : pas de limite)
  const { data: last } = await db.from(M.table).select('relance_fiche_at').eq('id', ficheId).maybeSingle()
  const lastAt = (last as { relance_fiche_at?: string | null } | null)?.relance_fiche_at ?? null
  if (relanceTropTot(lastAt)) return { error: 'Déjà relancé il y a moins de 24 h.' }

  let email = String(f.email || '').trim().toLowerCase()
  if (!email && f.user_id) {
    const { data: u } = await db.auth.admin.getUserById(f.user_id)
    email = String(u?.user?.email || '').toLowerCase()
  }
  if (!email) return { error: 'Cette fiche n’a pas d’adresse e-mail.' }

  const mail = relanceFicheEmail({
    prenom: String(f.prenom || String(f.full_name ?? '').trim().split(/\s+/)[0] || '') || null,
    nomFiche: String(f.pseudo || f.full_name || ''),
    manques: vis.manques,
    lien: `${APP}${M.espace}`,
  })
  try {
    const key = process.env.RESEND_API_KEY
    if (!key) throw new Error('RESEND_API_KEY manquante')
    const { error: sendErr } = await new Resend(key).emails.send({
      tags: emailTags('bienvenue-pro'), from: EMAIL_FROM, replyTo: EMAIL_REPLY_TO, to: email,
      subject: mail.subject, html: mail.html, text: mail.text,
    })
    if (sendErr) throw new Error(sendErr.message)
  } catch (e) {
    log.error('resend', { err: String(e) })
    return { error: 'L’e-mail n’est pas parti, réessaie dans un instant.' }
  }
  const relanceAt = new Date().toISOString()
  const { error: upErr } = await db.from(M.table).update({ relance_fiche_at: relanceAt }).eq('id', ficheId)
  if (upErr) log.warn('relance_fiche_at', { msg: upErr.message })
  return { success: true, relanceAt }
}
