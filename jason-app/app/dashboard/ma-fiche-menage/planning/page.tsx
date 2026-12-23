import ApercuPro from '@/components/pros/apercu/ApercuPro'
import { redirect } from 'next/navigation'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { loadHostMenageSlots, menageKey } from '@/lib/menage/host-slots'
import { joursManuels, type MenageManuel } from '@/lib/menage/manuels'
import PlanningMenage, { type PlanningClient, type PlanningSlot } from './PlanningMenage'
import { parisToday, addDaysIso } from '@/lib/stripe/deposit-window'
import { founderSeatFilter } from '@/lib/pros/founder-seats'

export const metadata = { title: 'Mes ménages, Équipe ménage' }
export const dynamic = 'force-dynamic'

const DAYS_AHEAD = 13
// Places Fondateur de l'annuaire ménage (même quota que creer-fiche-menage/actions.ts)
const FOUNDER_QUOTA = 20

const cadre = (n: React.ReactNode) => <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>{n}</div>

export default async function Page({ searchParams }: { searchParams?: { id?: string } }) {
  // Vue admin (?id=) : noms et messages masqués
  if (searchParams?.id) return <ApercuPro kind="cleaner" id={searchParams.id} page="planning" />
  const user = await getAuthIdentity()
  if (!user) redirect('/auth/login?as=menage')

  // Date du jour à Paris (avant : UTC, le planning basculait à 1 h ou 2 h du matin)
  const today = parisToday()
  const fromDate = addDaysIso(today, -1)   // hier (ménages oubliés)
  const toDate = addDaysIso(today, DAYS_AHEAD)

  // Fiche dans l'annuaire (05/10/2026) : une équipe qui utilise le planning
  // sans être dans l'annuaire se voit proposer sa fiche. Service role : places
  // Fondateur comptées sur toutes les fiches (compteur global). Lancé dès le
  // début, en même temps que le reste (10/11/2026).
  const db = getServiceClient()
  const annuaireP = Promise.all([
    db.from('cleaners').select('status').eq('user_id', user.id).maybeSingle(),
    db.from('cleaners').select('id', { count: 'exact', head: true }).eq('tier', 'fondateur').or(founderSeatFilter()),
  ])

  // Liste des plannings : client utilisateur (la RLS limite à ses propres liens).
  const supabase = await createClient()
  const [{ data: links, error: linksErr }, manuelsRes] = await Promise.all([
    supabase.from('menage_links').select('id, host_user_id, host_token, label').order('created_at'),
    // Notés à la main (RLS : les siens). Table absente : la fonction reste cachée.
    supabase.from('menage_manuels').select('id, date, heure, logement, client, adresse, hebdo, fin, faits, exclus')
      .lte('date', toDate).order('date', { ascending: false }).limit(500),
  ])
  if (linksErr) {
    return cadre(<PlanningMenage clients={[]} slots={[]} today={today} unavailable />)
  }

  // Les données des hôtes ne sont PAS lisibles par l'équipe via la RLS :
  // service role, uniquement pour les hôtes dont le lien est valide.
  const hostIds = (links ?? []).map(l => l.host_user_id)
  const { data: hosts } = hostIds.length
    ? await db.from('profiles').select('id, ical_token').in('id', hostIds)
    : { data: [] as Array<{ id: string; ical_token: string | null }> }
  const tokenByHost = new Map((hosts ?? []).map(h => [h.id, h.ical_token]))

  const clients: PlanningClient[] = (links ?? []).map(l => ({
    linkId: l.id,
    hostId: l.host_user_id,
    label: l.label ?? 'Client',
    expired: !tokenByHost.get(l.host_user_id) || tokenByHost.get(l.host_user_id) !== l.host_token,
  }))
  const active = clients.filter(c => !c.expired)

  const perHost = await Promise.all(active.map(async c => {
    const [slots, { data: completions }, { data: hostDone }] = await Promise.all([
      loadHostMenageSlots(db, c.hostId, fromDate, toDate),
      db.from('menage_completions')
        .select('logement_nom, date, note, photos, cleaner_user_id')
        .eq('host_user_id', c.hostId)
        .gte('date', fromDate).lte('date', toDate),
      // Ménages cochés « fait » par l'hôte lui-même dans son Calendrier.
      db.from('calendar_events')
        .select('title, date, description')
        .eq('user_id', c.hostId).eq('category', 'menage')
        .gte('date', fromDate).lte('date', toDate)
        .ilike('description', '%[FAIT]%'),
    ])
    const compByKey = new Map((completions ?? []).map(r => [menageKey(r.date, r.logement_nom), r]))
    const hostDoneDates = (hostDone ?? []) as Array<{ title: string; date: string }>

    // Liens des photos : un seul appel pour tout le client (avant : un par ménage)
    const paths = Array.from(new Set(slots.flatMap(s => compByKey.get(menageKey(s.date, s.logementName))?.photos ?? [])))
    const urlByPath = new Map<string, string>()
    if (paths.length) {
      const { data } = await db.storage.from('menage-photos').createSignedUrls(paths, 3600)
      for (const d of data ?? []) if (d.path && d.signedUrl) urlByPath.set(d.path, d.signedUrl)
    }

    return slots.map((s): PlanningSlot => {
      const comp = compByKey.get(menageKey(s.date, s.logementName))
      const photoUrls = (comp?.photos ?? []).map((p: string) => urlByPath.get(p)).filter(Boolean) as string[]
      const doneByHost = !comp && hostDoneDates.some(e => e.date === s.date && e.title.toLowerCase().includes(s.logementName.toLowerCase()))
      return {
        id: `${c.hostId}-${s.id}`,
        hostId: c.hostId,
        clientLabel: c.label,
        date: s.date,
        startTime: s.startTime,
        endTime: s.endTime,
        logementName: s.logementName,
        adresse: s.adresse,
        notes: s.notes,
        sameDay: s.sameDay,
        prochainCheckIn: s.prochainCheckIn,
        fraisMenage: s.fraisMenage,
        done: comp ? { byMe: comp.cleaner_user_id === user.id, note: comp.note, photoUrls } : doneByHost ? { byMe: false, note: null, photoUrls: [] } : null,
      }
    })
  }))

  const manuels = ((manuelsRes.data ?? []) as Array<MenageManuel & { logement: string; client: string | null; adresse: string | null }>)
    .flatMap(m => joursManuels(m, fromDate, toDate).map((j): PlanningSlot => ({
      id: `${m.id}-${j.date}`, hostId: '', clientLabel: m.client ?? '', date: j.date, startTime: m.heure, endTime: '',
      logementName: m.logement, adresse: m.adresse, notes: null, sameDay: false, prochainCheckIn: null, fraisMenage: null,
      done: j.done ? { byMe: true, note: null, photoUrls: [] } : null, manuel: { id: m.id, hebdo: m.hebdo },
    })))

  const slots = [...perHost.flat(), ...manuels].sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))

  const [{ data: ownCleaner }, { count: founderCount }] = await annuaireP
  const cleanerStatus = (ownCleaner?.status as string | undefined) ?? null
  const annuaire = cleanerStatus === 'active' || cleanerStatus === 'hidden'
    ? null
    : { hasFiche: !!cleanerStatus, founderLeft: Math.max(0, FOUNDER_QUOTA - (founderCount ?? 0)) }

  return cadre(<PlanningMenage clients={clients} slots={slots} today={today} annuaire={annuaire} manuelsOk={!manuelsRes.error} />)
}
