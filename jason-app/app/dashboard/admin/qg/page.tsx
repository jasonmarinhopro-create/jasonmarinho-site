import { getServiceClient } from '@/lib/supabase/service'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/admin/require-admin'
import { createClient } from '@/lib/supabase/server'
import AdminQG, { type QGTab } from './AdminQG'
import QgView, { type AutreAFaire } from './QgView'
import { loadDemandesQG } from './demandes-load'

export const metadata = { title: 'QG, Admin' }
export const dynamic = 'force-dynamic'

const TABS: QGTab[] = ['driing', 'reports', 'suggestions']

export default async function AdminQGPage({ searchParams }: { searchParams: { onglet?: string; demande?: string } }) {
  const supabase = await createClient()
  await requireAdmin()

  // Fetchs en parallèle (service role bypass RLS).
  const admin = getServiceClient()
  const [
    { data: driingMembers },
    { data: reports },
    { data: suggestions },
    demandes,
  ] = await Promise.all([
    admin
      .from('profiles')
      .select('id, email, full_name, created_at, driing_status, plan, stripe_customer_id')
      .in('driing_status', ['pending', 'confirmed'])
      .order('created_at', { ascending: false })
      .limit(500),
    admin
      .from('reported_guests')
      .select('id, identifier, identifier_type, name, incident_type, is_validated, reporter_city, reporter_id, reported_at, description')
      .order('reported_at', { ascending: false })
      .limit(500),
    admin
      .from('suggestions')
      .select('id, type, message, user_email, user_id, created_at, treated_at')
      .order('created_at', { ascending: false })
      .limit(500),
    loadDemandesQG(),
  ])
  const onglet = TABS.find(t => t === searchParams.onglet)
  if (onglet) return <AdminQG initialDriing={driingMembers ?? []} initialReports={reports ?? []} initialSuggestions={suggestions ?? []} tab={onglet} />

  const demandeId = typeof searchParams.demande === 'string' && /^[0-9a-f-]{36}$/i.test(searchParams.demande) ? searchParams.demande : null
  const jour = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
  const autres: AutreAFaire[] = [
    ...(reports ?? []).filter(r => !r.is_validated).map(r => ({ id: r.id, type: 'signalement' as const, titre: 'Signalement', sous: [r.reporter_city, `reçu le ${jour(r.reported_at)}`].filter(Boolean).join(', '), texte: 'À relire avant qu’il apparaisse chez les autres hôtes.' })),
    ...(driingMembers ?? []).filter(m => m.driing_status === 'pending').map(m => ({ id: m.id, type: 'driing' as const, titre: 'Accès Driing', sous: `${m.full_name || m.email}, le ${jour(m.created_at)}`, texte: 'Vérifie son inscription chez Driing, puis confirme.' })),
    ...(suggestions ?? []).filter(x => !x.treated_at).map(x => ({ id: x.id, type: 'suggestion' as const, titre: x.type === 'formation' ? 'Idée de formation' : 'Idée de partenaire', sous: `le ${jour(x.created_at)}`, texte: 'Un membre te propose une idée.' })),
  ]
  return <QgView demandes={demandes} autres={autres} boites={{ driing: driingMembers?.length ?? 0, reports: reports?.length ?? 0, suggestions: suggestions?.length ?? 0 }} initialId={demandeId} />
}
