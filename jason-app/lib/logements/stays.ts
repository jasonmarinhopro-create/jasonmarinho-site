// Séjours en cours et à venir de chaque logement, par nom : saisis à la main et
// venus des calendriers reliés. Lus par Mes logements et le panneau du menu.
import type { SupabaseClient } from '@supabase/supabase-js'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import type { SejourCourt } from './situation'

type LogementIcal = Parameters<typeof icalReservationsForDisplay>[0]

export async function loadStays(supabase: SupabaseClient, userId: string, logements: LogementIcal, today: string): Promise<{ stays: Record<string, SejourCourt[]>; error: boolean }> {
  const stays: Record<string, SejourCourt[]> = {}
  if (logements.length === 0) return { stays, error: false }
  const [a, b, c] = await Promise.all([
    supabase.from('sejours').select('logement, date_arrivee, date_depart, voyageurs(prenom, nom)').eq('user_id', userId).is('annule_at', null).gt('date_depart', today).order('date_arrivee').limit(500),
    supabase.from('ical_feeds').select('id, url, name').eq('user_id', userId),
    supabase.from('ical_events').select('id, feed_id, title, description, start_date, end_date').eq('user_id', userId).gt('end_date', today).order('start_date').limit(1000),
  ])
  for (const s of (a.data ?? []) as unknown as Array<{ logement: string | null; date_arrivee: string; date_depart: string; voyageurs: { prenom: string; nom: string } | Array<{ prenom: string; nom: string }> | null }>) {
    if (!s.logement) continue
    const v = Array.isArray(s.voyageurs) ? s.voyageurs[0] : s.voyageurs
    ;(stays[s.logement] ??= []).push({ arrive: s.date_arrivee, depart: s.date_depart, nom: v ? `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() || 'Un voyageur' : 'Séjour privé' })
  }
  for (const r of icalReservationsForDisplay(logements, b.data ?? [], c.data ?? [])) {
    if (!r.logementName) continue
    const deja: SejourCourt[] = (stays[r.logementName] ??= [])
    // Déjà complétée à la main : on garde le nom du voyageur
    if (!deja.some(x => x.arrive === r.dateArrivee)) deja.push({ arrive: r.dateArrivee, depart: r.dateDepart, nom: r.label })
  }
  return { stays, error: !!(a.error || b.error || c.error) }
}
