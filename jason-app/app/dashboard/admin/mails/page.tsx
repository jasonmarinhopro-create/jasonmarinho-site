import { requireAdmin } from '@/lib/admin/require-admin'
import { accountSlots, mailAccounts, MODELES } from '@/lib/mail/pure'
import MailsScreen, { type SlotView } from './MailsScreen'

export const metadata = { title: 'Mails, Admin' }
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function MailsPage() {
  await requireAdmin()
  const branchees = new Map(mailAccounts(process.env).map(a => [a.id, a]))
  // Jamais de mot de passe vers la page : adresse, couleur, état et signature seulement
  const slots: SlotView[] = accountSlots(process.env).map(s => ({
    id: s.id, email: s.email, label: s.label, color: s.color, secret: s.secret,
    connected: branchees.has(s.id), signature: branchees.get(s.id)?.signature ?? '',
  }))
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px' }}>
      <MailsScreen slots={slots} modeles={MODELES} />
    </div>
  )
}
