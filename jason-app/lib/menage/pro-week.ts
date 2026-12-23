import 'server-only'
// Ménages des 7 prochains jours d'une équipe, tous hôtes confondus (Accueil
// ménage, 22/12/2026). Mêmes règles que la page Mes ménages : les liens sont
// lus avec le client du compte (RLS), les données des hôtes avec le service
// role, et seulement pour les hôtes dont le lien est encore valable.
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { COLONNES_MANUELS, masquerMenages } from '@/lib/pros/masque'
import { joursManuels, type MenageManuel } from './manuels'
import { loadHostMenageSlots, menageKey } from '@/lib/menage/host-slots'

export interface ProWeekSlot {
  id: string; date: string; start: string; end: string
  logement: string; client: string; adresse: string | null
  done: boolean; sameDay: boolean
  /** Noté à la main par l'équipe : pas d'heure de fin (`end` vide) */
  manuel?: boolean
}

type LigneManuelle = MenageManuel & { logement?: string; client?: string | null; adresse?: string | null }

/** Ménages notés à la main. Vide si la table manque encore. */
async function chargerManuels(today: string, to: string, apercuUserId?: string): Promise<ProWeekSlot[]> {
  if (apercuUserId === '') return []
  // Vue admin : seulement les dates (COLONNES_MANUELS), jamais les noms ni les adresses
  const { data } = apercuUserId
    ? await getServiceClient().from('menage_manuels').select(COLONNES_MANUELS).eq('cleaner_user_id', apercuUserId).lte('date', to).limit(500)
    : await (await createClient()).from('menage_manuels').select(`${COLONNES_MANUELS}, logement, client, adresse`).lte('date', to).order('date', { ascending: false }).limit(500)
  return ((data ?? []) as unknown as LigneManuelle[]).flatMap((m, i) => joursManuels(m, today, to).map(j => ({
    id: `${apercuUserId ? `m${i}` : m.id}-${j.date}`, date: j.date, start: m.heure, end: '',
    logement: m.logement ?? 'Ménage noté', client: m.client ?? '', adresse: m.adresse ?? null, done: j.done, sameDay: false, manuel: true,
  })))
}

const parDate = (a: ProWeekSlot, b: ProWeekSlot) => (a.date + a.start).localeCompare(b.date + b.start)

export async function loadProWeek(today: string, to: string, opts?: { apercuUserId: string }): Promise<{ clients: number; hotes: Array<{ label: string; expired: boolean }>; slots: ProWeekSlot[] }> {
  const manuelsP = chargerManuels(today, to, opts?.apercuUserId).catch(() => [])
  // Vue admin (apercuUserId, accès vérifié par ApercuPro) : liens de cette équipe
  // seulement, et noms, logements et adresses remplacés avant de sortir d'ici.
  const base = opts
    ? getServiceClient().from('menage_links').select('host_user_id, host_token, label').eq('cleaner_user_id', opts.apercuUserId)
    : (await createClient()).from('menage_links').select('host_user_id, host_token, label')
  const { data: links, error } = opts && !opts.apercuUserId ? { data: null, error: null } : await base.order('created_at')
  const manuels = await manuelsP
  if (error || !links?.length) return { clients: 0, hotes: [], slots: manuels.sort(parDate) }
  const db = getServiceClient()
  const { data: hosts } = await db.from('profiles').select('id, ical_token').in('id', links.map(l => l.host_user_id))
  const tokens = new Map((hosts ?? []).map(h => [h.id, h.ical_token]))
  const valide = (l: { host_user_id: string; host_token: string }) => !!tokens.get(l.host_user_id) && tokens.get(l.host_user_id) === l.host_token
  // Vue admin : les liens valables d'abord, pour que « Hôte 1 » soit le même partout
  const active = links.filter(valide)
  const hotes = [...active, ...links.filter(l => !valide(l))].map((l, i) => ({ label: opts ? `Hôte ${i + 1}` : l.label ?? 'Client', expired: !valide(l) }))

  const perHost = await Promise.all(active.map(async l => {
    const [slots, { data: completions }, { data: hostDone }] = await Promise.all([
      loadHostMenageSlots(db, l.host_user_id, today, to),
      db.from('menage_completions').select('logement_nom, date').eq('host_user_id', l.host_user_id).gte('date', today).lte('date', to),
      db.from('calendar_events').select('title, date').eq('user_id', l.host_user_id).eq('category', 'menage')
        .gte('date', today).lte('date', to).ilike('description', '%[FAIT]%'),
    ])
    const done = new Set((completions ?? []).map(c => menageKey(c.date, c.logement_nom)))
    return slots.map((s): ProWeekSlot => ({
      id: `${l.host_user_id}-${s.id}`, date: s.date, start: s.startTime, end: s.endTime,
      logement: s.logementName, client: l.label ?? 'Client', adresse: s.adresse, sameDay: s.sameDay,
      done: done.has(menageKey(s.date, s.logementName))
        || (hostDone ?? []).some(e => e.date === s.date && String(e.title).toLowerCase().includes(s.logementName.toLowerCase())),
    }))
  }))
  return { clients: active.length, hotes, slots: [...(opts ? masquerMenages(perHost) : perHost.flat()), ...manuels].sort(parDate) }
}
