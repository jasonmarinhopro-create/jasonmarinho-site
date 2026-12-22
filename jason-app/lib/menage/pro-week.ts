import 'server-only'
// Ménages des 7 prochains jours d'une équipe, tous hôtes confondus (Accueil
// ménage, 22/12/2026). Mêmes règles que la page Mes ménages : les liens sont
// lus avec le client du compte (RLS), les données des hôtes avec le service
// role, et seulement pour les hôtes dont le lien est encore valable.
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { loadHostMenageSlots, menageKey } from '@/lib/menage/host-slots'

export interface ProWeekSlot {
  id: string; date: string; start: string; end: string
  logement: string; client: string; adresse: string | null
  done: boolean; sameDay: boolean
}

export async function loadProWeek(today: string, to: string): Promise<{ clients: number; slots: ProWeekSlot[] }> {
  const supabase = await createClient()
  const { data: links, error } = await supabase.from('menage_links').select('host_user_id, host_token, label').order('created_at')
  if (error || !links?.length) return { clients: 0, slots: [] }
  const db = getServiceClient()
  const { data: hosts } = await db.from('profiles').select('id, ical_token').in('id', links.map(l => l.host_user_id))
  const tokens = new Map((hosts ?? []).map(h => [h.id, h.ical_token]))
  const active = links.filter(l => tokens.get(l.host_user_id) && tokens.get(l.host_user_id) === l.host_token)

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
  return { clients: active.length, slots: perHost.flat().sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)) }
}
