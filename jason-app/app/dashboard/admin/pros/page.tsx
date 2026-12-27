// Admin « Pros » (24/11/2026, option A validée par Jason) : une seule page pour
// les 3 métiers de l'annuaire (photo et vidéo, ménage, dépannage), en cartes. Remplace les pages photographes, ménage
// et dépannage (redirigées ici avec ?metier=). Fiches d'un compte
// admin écartées (Jason, 25/12/2026 : plus de fiches d'exemple). Rien des demandes reçues
// ni du carnet clients d'un pro (confidentialité) : seulement les compteurs.
import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { getServiceClient } from '@/lib/supabase/service'
import { syncProSubscriptions, syncProSubscriptionsSansAttendre } from '@/lib/pros/subscription-sync'
import { adminUserIds, splitDemo } from '@/lib/pros/demo'
import { KINDS, METIERS, metierParSlug, type ProKind } from '@/lib/pros/metiers'
import { COMMON_COLUMNS, EXTRA_COLUMNS, toAdminPro, buildDemandes, buildActivity, type AdminPro } from '@/lib/pros/admin-list'
import { photoDuPro } from '@/lib/demandes/public'
import { allRows } from '@/lib/supabase/all-rows'
import { loadMemberActivity } from '@/lib/admin/activity-load'
import { chargerRegles } from '@/lib/admin/suivi-personnes'
import { echeancesAbonnements } from '@/lib/stripe/abonnements-admin'
import { perfTimer } from '@/lib/perf/server-timing'
import ProsAdmin from './ProsAdmin'

export const metadata = { title: 'Pros, Admin' }
export const dynamic = 'force-dynamic'

const STATUTS = ['active', 'pending_payment', 'approved_pending_payment', 'hidden', 'cancelled']

export default async function ProsAdminPage({ searchParams }: { searchParams?: { metier?: string } }) {
  const timer = perfTimer('page /dashboard/admin/pros')
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  if (profile.role !== 'admin') redirect('/dashboard')

  const db = getServiceClient()
  // Statut des abonnements relu chez Stripe : sur Vercel avant d'afficher
  // (3 s au plus), sur le serveur en arrière-plan sans faire attendre la page.
  if (process.env.VERCEL === '1') await syncProSubscriptions(db, 3000)
  else void syncProSubscriptionsSansAttendre(db)
  timer.mark('sync')
  const [admins, regles, echeances, ...results] = await Promise.all([
    adminUserIds(db),
    // « C'est réglé » (14 jours) et dates des abonnements (Stripe, 2,5 s au plus)
    chargerRegles(db, 'pro'),
    echeancesAbonnements(),
    ...KINDS.map(kind => db.from(METIERS[kind].table)
      .select(`${COMMON_COLUMNS}, stripe_subscription_id, ${EXTRA_COLUMNS[kind]}`)
      .in('status', STATUTS)
      .order('created_at', { ascending: false })
      .limit(1000)),
  ])
  timer.mark('fiches')

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const pros: AdminPro[] = []
  const errors: string[] = []
  KINDS.forEach((kind, i) => {
    const { data, error } = results[i] as { data: Array<Record<string, unknown>> | null; error: { message: string } | null }
    if (error) { errors.push(METIERS[kind].nom); return }
    const split = splitDemo((data ?? []) as Array<{ user_id?: string | null } & Record<string, unknown>>, admins)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const conv = (r: any): AdminPro => ({ ...toAdminPro(kind, r, photoDuPro(r, supabaseUrl)), finLe: echeances[r.stripe_subscription_id]?.finLe ?? null, renouvelleLe: echeances[r.stripe_subscription_id]?.renouvelleLe ?? null })
    pros.push(...split.real.map(conv))
  })

  // Activité (dates seulement) et origine des demandes : jamais le contenu des
  // demandes ni du carnet clients. Une source en panne laisse la fiche sans ce détail.
  type Contact = { pro: string; created_at: string; source_url: string | null; status: string | null }
  const everyone = pros
  // Dernière relance « fiche incomplète » (migration 212 ; absente : rien d'affiché)
  const incompletes = everyone.filter(p => p.etat === 'incomplete')
  // Lue en même temps que l'activité (avant : une vague de plus, après)
  const relances = !incompletes.length ? Promise.resolve() : Promise.all(KINDS.map(async kind => {
      const ids = incompletes.filter(p => p.kind === kind).map(p => p.id)
      if (!ids.length) return
      const { data, error } = await db.from(METIERS[kind].table).select('id, relance_fiche_at').in('id', ids)
      if (error) return
      for (const r of (data ?? []) as Array<{ id: string; relance_fiche_at: string | null }>) {
        const p = incompletes.find(x => x.kind === kind && x.id === String(r.id))
        if (p) p.relanceAt = r.relance_fiche_at
      }
    })).then(() => {})

  const [contacts, clients, documents, seen] = await Promise.all([
    Promise.all(KINDS.map(async kind => {
      const M = METIERS[kind]
      const { rows, error } = await allRows<Record<string, string | null>>((from, to) =>
        db.from(M.contactsTable).select(`${M.idColumn}, created_at, source_url, status`).order('id').range(from, to))
      return error ? null : rows.map(r => ({ pro: `${kind}:${r[M.idColumn]}`, created_at: String(r.created_at), source_url: r.source_url, status: r.status }) as Contact)
    })),
    allRows<{ owner_kind: string; owner_id: string; created_at: string }>((from, to) =>
      db.from('pro_clients').select('owner_kind, owner_id, created_at').order('id').range(from, to)),
    allRows<{ owner_kind: string; owner_id: string; kind: string; created_at: string }>((from, to) =>
      db.from('pro_documents').select('owner_kind, owner_id, kind, created_at').order('id').range(from, to)),
    loadMemberActivity(everyone.map(p => p.userId).filter((v): v is string => !!v)).catch(() => new Map()),
  ])
  await relances
  timer.mark('activite')
  timer.done()

  const byPro = new Map<string, Contact[]>()
  contacts.forEach(list => list?.forEach(c => byPro.set(c.pro, [...(byPro.get(c.pro) ?? []), c])))
  const contactsOk = (kind: ProKind) => contacts[KINDS.indexOf(kind)] !== null
  const lastOf = (rows: Array<{ owner_kind: string; owner_id: string; created_at: string }>, p: AdminPro) =>
    rows.filter(r => r.owner_kind === p.kind && r.owner_id === p.id).reduce<string | null>((m, r) => (!m || r.created_at > m ? r.created_at : m), null)
  for (const p of everyone) {
    const mine = byPro.get(`${p.kind}:${p.id}`) ?? []
    p.demandes = contactsOk(p.kind) ? buildDemandes(mine) : null
    p.lastSeenAt = p.userId ? seen.get(p.userId)?.lastSeenAt ?? null : null
    p.activity = buildActivity([
      { label: 'Dernière visite dans l’app', at: p.lastSeenAt },
      { label: 'Fiche mise à jour', at: p.updatedAt },
      { label: 'Dernière demande reçue', at: p.demandes?.derniere },
      { label: 'Client ajouté au carnet', at: clients.error ? null : lastOf(clients.rows, p) },
      { label: 'Devis créé', at: documents.error ? null : lastOf(documents.rows.filter(d => d.kind === 'devis'), p) },
      { label: 'Facture créée', at: documents.error ? null : lastOf(documents.rows.filter(d => d.kind !== 'devis'), p) },
      { label: 'Inscription', at: p.createdAt },
    ])
  }

  const initialKind: ProKind | 'tous' = metierParSlug(searchParams?.metier)?.kind ?? 'tous'
  return <ProsAdmin pros={pros} errors={errors} initialKind={initialKind} regles={regles} nowMs={Date.now()} />
}
