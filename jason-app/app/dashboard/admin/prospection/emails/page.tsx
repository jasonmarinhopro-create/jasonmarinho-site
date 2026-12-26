// Admin > Prospection > E-mails de la plateforme (20/11/2026, demande de Jason :
// voir si les e-mails partent bien et ce qui est cliqué, « en faisant bien les
// choses »). Remise (webhook Resend), clics anonymes par bouton, bilan mensuel
// des pros. Aucune ouverture suivie (CNIL), aucune adresse de voyageur ni de
// client d'un pro (migration 20261120_196_suivi_emails.sql).
import { requireAdmin } from '@/lib/admin/require-admin'
import { getServiceClient } from '@/lib/supabase/service'
import { parisToday } from '@/lib/stripe/deposit-window'
import { buildEmailDashboard, type EmailDashboard, type RawEmailStats } from '@/lib/email/stats'
import { isPaidActive, previousMonth } from '@/lib/visibility/pro-monthly'
import { MONTHLY_OFF_FLAG, monthlySentFlag } from '@/lib/visibility/pro-stats'
import EmailPreview from './EmailPreview'
import EmailsScreen from './EmailsScreen'
import { emailCatalogue, PARCOURS } from '@/lib/email/catalogue'

export const metadata = { title: 'E-mails de la plateforme, Admin' }
export const dynamic = 'force-dynamic'

const JOURS = 30

/** Texte d'aperçu caché en tête de l'e-mail (celui que montre la boîte de réception) */
const previewText = (html: string) => (html.match(/<div style="display:none[^>]*>([^<&]*)/)?.[1] ?? '').trim()

async function bilanDuMois(db: ReturnType<typeof getServiceClient>, today: string) {
  const month = previousMonth(today)
  const tables = ['photographers', 'cleaners', 'depannage_pros']
  const fiches = (await Promise.all(tables.map(t => db.from(t).select('user_id, status, stripe_subscription_status').eq('status', 'active').then(r => r.data ?? []))))
    .flat().filter(f => isPaidActive(f as { status: string | null; stripe_subscription_status: string | null }) && f.user_id) as Array<{ user_id: string }>
  const ids = [...new Set(fiches.map(f => f.user_id))]
  if (!ids.length) return { label: month.label, total: 0, envoyes: 0, desabonnes: 0 }
  const { data } = await db.from('profiles').select('id, onboarding_completed_steps').in('id', ids)
  const steps = (data ?? []).map(p => (p.onboarding_completed_steps as string[] | null) ?? [])
  const desabonnes = steps.filter(s => s.includes(MONTHLY_OFF_FLAG)).length
  return { label: month.label, total: ids.length - desabonnes, envoyes: steps.filter(s => s.includes(monthlySentFlag(month.key))).length, desabonnes }
}

export default async function EmailsPage({ searchParams }: { searchParams?: { apercu?: string } }) {
  await requireAdmin()
  const db = getServiceClient()
  const today = parisToday()
  const webhookConfigured = !!process.env.RESEND_WEBHOOK_SECRET
  const [statsRes, bilan] = await Promise.all([
    db.rpc('email_stats', { p_jours: JOURS }),
    bilanDuMois(db, today).catch(() => null),
  ])
  // Fonction absente (migration pas passée) ou autre erreur, affichée telle quelle
  const missing = !!statsRes.error && /PGRST202|42883|42P01/.test(`${statsRes.error.code ?? ''} ${statsRes.error.message}`)
  const readError = statsRes.error && !missing ? statsRes.error.message.slice(0, 200) : null
  const catalogue = emailCatalogue()
  const choisi = catalogue.find(c => c.id === searchParams?.apercu) ?? catalogue.find(c => c.id === 'confirmation') ?? catalogue[0]
  const apercu = choisi.render()
  const d: EmailDashboard | null = statsRes.error ? null : buildEmailDashboard(statsRes.data as RawEmailStats, { today, jours: JOURS, webhookConfigured })
  const dernier = (statsRes.data as RawEmailStats | null)?.dernier_evenement ?? null

  return (
    <EmailsScreen d={d} bilan={bilan} dernier={dernier} webhookConfigured={webhookConfigured}
      probleme={missing ? 'Base pas encore prête : la migration 20261120_196_suivi_emails.sql s’applique au prochain passage du workflow « Migrations Supabase ».' : readError ? `Lecture des chiffres impossible. ${readError}` : null}>
      <EmailPreview
        journeys={PARCOURS.map(p => ({
          key: p.public,
          label: p.label,
          etapes: p.etapes.map(e => ({ etape: e.etape, items: e.ids.map(id => catalogue.find(c => c.id === id)).filter(c => !!c).map(c => ({ id: c!.id, label: c!.when, to: c!.to })) })),
        }))}
        current={choisi.id}
        subject={apercu.subject}
        preview={previewText(apercu.html)}
        html={apercu.html}
        open={!!searchParams?.apercu}
      />
    </EmailsScreen>
  )
}
