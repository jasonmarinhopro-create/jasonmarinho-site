// Toutes les 5 minutes (crontab du serveur) : recopie les réponses écrites depuis
// Gmail, puis prévient sur le téléphone des nouveaux e-mails à traiter. Résumé à
// 8 h en semaine. Réponse en nombres seulement : aucun nom, aucune adresse.
import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase/service'
import { createNotification } from '@/lib/notifications/create'
import { accountsFromEnv, loadEnvelopes, nonLusRecents } from '@/lib/mail/imap'
import { copierReponsesGmail, gmailBranche } from '@/lib/mail/gmail'
import { aSignaler, MAX_ALERTES, momentResume, texteAlerte, texteResume } from '@/lib/mail/alertes'
import { buildConversations, inView } from '@/lib/mail/threads'
import { whoIs } from '@/lib/mail/contacts'
import { noterMaReponse } from '@/lib/outreach/service'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  const db = getServiceClient()
  const comptes = accountsFromEnv()
  if (!comptes.length) return NextResponse.json({ ok: true, boites: 0 })
  const mine = comptes.map(a => a.email.toLowerCase())
  const etat: Record<string, string | null> = { verifie_at: new Date().toISOString() }

  // 1. D'abord Gmail : un e-mail auquel Jason vient de répondre ne doit pas sonner
  let copiees = 0
  if (gmailBranche()) {
    try {
      const faits = await copierReponsesGmail()
      copiees = faits.length
      for (const f of faits) await noterMaReponse(db, f.to, f.at)
      Object.assign(etat, { gmail_ok_at: new Date().toISOString(), gmail_erreur: null })
    } catch (e) {
      const refus = !!(e as { authenticationFailed?: boolean }).authenticationFailed
      etat.gmail_erreur = refus ? 'mot de passe refusé par Google' : 'Gmail ne répond pas'
      console.error('[cron mails] gmail', etat.gmail_erreur)
    }
  }
  await db.from('admin_mail_etat').update(etat).eq('id', 1)

  // 2. Qui prévenir : les admins qui ont activé leurs alertes, et eux seuls
  const { data: abonnes } = await db.from('admin_mail_alertes').select('user_id, profiles!inner(role)').eq('actif', true).eq('profiles.role', 'admin')
  const ids = (abonnes ?? []).map(a => a.user_id as string)
  let alertes = 0
  if (ids.length) {
    const { msgs } = await nonLusRecents()
    const nouveaux = aSignaler(msgs, mine)
    if (nouveaux.length) {
      const cles = nouveaux.map(m => texteAlerte(m).dedupKey)
      const { data: deja } = await db.from('notifications').select('recipient_id, dedup_key').in('recipient_id', ids).in('dedup_key', cles)
      const vus = new Set((deja ?? []).map(d => `${d.recipient_id}|${d.dedup_key}`))
      const who = await whoIs(db, nouveaux.map(m => m.fromAddr ?? ''))
      for (const id of ids) {
        for (const m of nouveaux.filter(x => !vus.has(`${id}|${texteAlerte(x).dedupKey}`)).slice(0, MAX_ALERTES)) {
          const t = texteAlerte(m, who[(m.fromAddr ?? '').toLowerCase()]?.label)
          if (await createNotification({ recipientId: id, category: 'system', type: 'admin_mail', title: t.title, body: t.body, ctaLabel: 'Ouvrir', ctaHref: t.href, dedupKey: t.dedupKey, expiresAt: new Date(Date.now() + 14 * 86400_000) })) alertes++
        }
      }
    }
    // 3. Résumé du matin
    const jour = momentResume()
    if (jour) {
      const { data: fait } = await db.from('notifications').select('recipient_id').in('recipient_id', ids).eq('dedup_key', `admin_mail_resume:${jour}`)
      const reste = ids.filter(id => !(fait ?? []).some(f => f.recipient_id === id))
      if (reste.length) {
        const { msgs: tous, errors } = await loadEnvelopes({ accounts: comptes.map(a => a.id), box: 'main', q: '' })
        const convs = buildConversations(tous, mine)
        const w = await whoIs(db, convs.filter(c => !c.automated).map(c => c.other.address ?? '').slice(0, 300))
        const n = (k: 'repondre' | 'relancer') => convs.filter(c => inView(c, k, c.other.address ? w[c.other.address] : undefined)).length
        // Une boîte illisible donnerait un compte faux : on réessaie au passage suivant
        const t = errors.length ? null : texteResume(n('repondre'), n('relancer'))
        if (t) for (const id of reste) await createNotification({ recipientId: id, category: 'system', type: 'admin_mail_resume', ...t, ctaLabel: 'Ouvrir', ctaHref: '/dashboard/admin/mails', dedupKey: `admin_mail_resume:${jour}`, expiresAt: new Date(Date.now() + 2 * 86400_000) })
      }
    }
  }
  return NextResponse.json({ ok: true, boites: comptes.length, copiees, alertes })
}
