import { requireAdmin } from '@/lib/admin/require-admin'
import { accountSlots, mailAccounts, MODELES } from '@/lib/mail/pure'
import { gmailBranche } from '@/lib/mail/gmail'
import { getServiceClient } from '@/lib/supabase/service'
import MailsScreen, { type SlotView } from './MailsScreen'

export const metadata = { title: 'Mails, Admin' }
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function MailsPage({ searchParams }: { searchParams?: { m?: string | string[] } }) {
  const admin = await requireAdmin()
  const db = getServiceClient()
  // Tolérant tant que la migration 228 manque
  const [{ data: al }, { data: etat }] = await Promise.all([
    db.from('admin_mail_alertes').select('actif').eq('user_id', admin.userId).maybeSingle(),
    db.from('admin_mail_etat').select('gmail_ok_at, gmail_erreur').eq('id', 1).maybeSingle(),
  ])
  const m = typeof searchParams?.m === 'string' ? searchParams.m.slice(0, 300) : null
  const branchees = new Map(mailAccounts(process.env).map(a => [a.id, a]))
  // Jamais de mot de passe vers la page : adresse, couleur, état et signature seulement
  const slots: SlotView[] = accountSlots(process.env).map(s => ({
    id: s.id, email: s.email, label: s.label, color: s.color, secret: s.secret,
    connected: branchees.has(s.id), signature: branchees.get(s.id)?.signature ?? '',
  }))
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px' }}>
      <MailsScreen key={m ?? ''} slots={slots} modeles={MODELES} ouvrir={m} alertes={al?.actif ?? false} gmail={gmailBranche() ? { okAt: etat?.gmail_ok_at ?? null, erreur: etat?.gmail_erreur ?? null } : null} />
    </div>
  )
}
