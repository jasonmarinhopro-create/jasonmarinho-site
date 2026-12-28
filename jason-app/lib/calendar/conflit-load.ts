import 'server-only'
// Réservations d'un logement sur une période : séjours, contrats sans séjour,
// calendriers importés. Lecture en échec : on n'enregistre pas (réessayer).
import type { createClient } from '@/lib/supabase/server'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { conflit, messageConflit, type Demande, type Occupe } from './conflit'

type Supa = Awaited<ReturnType<typeof createClient>>

/** null = libre ; sinon la phrase à afficher */
export async function refusDates(db: Supa, userId: string, d: Demande): Promise<string | null> {
  if (!d.logement?.trim() || !d.start || !d.end) return null
  const [sej, con, logs, feeds, evs] = await Promise.all([
    db.from('sejours').select('id, logement, date_arrivee, date_depart, voyageurs(prenom)').eq('user_id', userId).is('annule_at', null).lt('date_arrivee', d.end).gt('date_depart', d.start).limit(500),
    db.from('contracts').select('id, logement_nom, date_arrivee, date_depart, locataire_prenom').eq('user_id', userId).neq('statut', 'annule').is('sejour_id', null).lt('date_arrivee', d.end).gt('date_depart', d.start).limit(500),
    db.from('logements').select('nom, ical_airbnb, ical_booking, ical_vrbo, ical_autre').eq('user_id', userId),
    db.from('ical_feeds').select('id, url, name').eq('user_id', userId),
    // end_date = dernière nuit
    db.from('ical_events').select('id, feed_id, title, description, start_date, end_date').eq('user_id', userId).lt('start_date', d.end).gte('end_date', d.start).limit(500),
  ])
  const err = [sej, con, logs, feeds, evs].find(r => r.error)?.error
  if (err) { console.error('[dates libres]', err.message); return 'Je n’ai pas pu vérifier que ces dates sont libres. Réessaie dans un instant.' }
  const occupes: Occupe[] = [
    ...((sej.data ?? []) as unknown as Array<{ id: string; logement: string | null; date_arrivee: string; date_depart: string; voyageurs: { prenom: string | null } | null }>)
      .map(s => ({ id: s.id, source: 'sejour' as const, logement: s.logement ?? '', start: s.date_arrivee, end: s.date_depart, qui: s.voyageurs?.prenom?.trim() || null })),
    ...(con.data ?? []).map(c => ({ id: c.id as string, source: 'contrat' as const, logement: (c.logement_nom as string | null) ?? '', start: c.date_arrivee as string, end: c.date_depart as string, qui: (c.locataire_prenom as string | null)?.trim() || null })),
    ...icalReservationsForDisplay((logs.data ?? []) as never, feeds.data ?? [], (evs.data ?? []) as never)
      .map(r => ({ id: r.id, source: 'ical' as const, logement: r.logementName ?? '', start: r.dateArrivee, end: r.dateDepart, qui: r.label })),
  ]
  const o = conflit(occupes, d)
  return o ? messageConflit(o) : null
}
