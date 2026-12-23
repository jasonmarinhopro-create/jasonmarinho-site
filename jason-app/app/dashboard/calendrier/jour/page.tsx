import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { allRows } from '@/lib/supabase/all-rows'
import { getActiveProperty } from '@/lib/queries/active-property'
import { eventIsFor, inScope, normNom, scopeOf } from '@/lib/logements/scope'
import { loadHostMenageSlots, menageKey } from '@/lib/menage/host-slots'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { canalOf, shiftDay } from '@/lib/calendar/stays'
import type { JourStay } from '@/lib/calendar/journee'
import { parisToday } from '@/lib/stripe/deposit-window'
import LogementChip from '@/components/logements/LogementChip'
import JourView, { type JourSlot } from './JourView'

export const metadata = { title: "Aujourd'hui" }
export const dynamic = 'force-dynamic'

// Page « Aujourd'hui » (23/12/2026, pour les conciergeries) : hier, aujourd'hui
// et demain, avec les mêmes règles que le Calendrier et la page Ménage.
export default async function JourPage() {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  if (!profile) return null
  const uid = profile.userId
  const today = parisToday()
  const from = shiftDay(today, -1), to = shiftDay(today, 1)

  const [contracts, sejours, feeds, ical, logements, slots, { data: completions }, { data: doneEvents }, active] = await Promise.all([
    allRows(async (a, b) => await supabase.from('contracts')
      .select('id, logement_id, logement_nom, date_arrivee, date_depart, sejour_id, statut, locataire_prenom, locataire_nom')
      .eq('user_id', uid).gte('date_depart', from).lte('date_arrivee', to).order('id').range(a, b)),
    allRows(async (a, b) => await supabase.from('sejours')
      .select('id, logement, date_arrivee, date_depart, contrat_plateforme, voyageurs(prenom, nom, source)')
      .eq('user_id', uid).is('annule_at', null).gte('date_depart', from).lte('date_arrivee', to).order('id').range(a, b)),
    allRows(async (a, b) => await supabase.from('ical_feeds').select('id, name, url').eq('user_id', uid).order('id').range(a, b)),
    // end_date = dernière nuit : un départ d'hier a sa dernière nuit la veille
    allRows(async (a, b) => await supabase.from('ical_events')
      .select('id, feed_id, title, description, start_date, end_date')
      .eq('user_id', uid).gte('end_date', shiftDay(from, -1)).lte('start_date', to).order('id').range(a, b)),
    allRows(async (a, b) => await supabase.from('logements')
      .select('id, nom, adresse, heure_arrivee, heure_depart, ical_airbnb, ical_booking, ical_vrbo, ical_autre')
      .eq('user_id', uid).order('id').range(a, b)),
    loadHostMenageSlots(supabase, uid, from, to),
    supabase.from('menage_completions').select('logement_nom, date').eq('host_user_id', uid).gte('date', from).lte('date', to),
    supabase.from('calendar_events').select('title, date, logement_id').eq('user_id', uid).eq('category', 'menage').gte('date', from).lte('date', to).ilike('description', '%[FAIT]%'),
    getActiveProperty(),
  ])

  const scope = scopeOf(active)
  const noms = active.allProperties.map(p => p.nom)
  const heures = new Map(logements.rows.map(l => [normNom(l.nom), { arrivee: l.heure_arrivee as string | null, depart: l.heure_depart as string | null, adresse: l.adresse as string | null }]))

  type V = { prenom?: string | null; nom?: string | null; source?: string | null } | null
  const actifs = contracts.rows.filter(c => c.statut !== 'annule' && c.date_arrivee && c.date_depart)
  const parContrat = new Set(actifs.map(c => c.sejour_id as string | null).filter(Boolean))
  const saisis = sejours.rows.filter(s => s.date_arrivee && s.date_depart)
  const couvert = new Set(saisis.map(s => `${s.date_arrivee}|${normNom(s.logement)}`))
  const nomDe = (v: V) => `${v?.prenom ?? ''} ${v?.nom ?? ''}`.trim()
  const voyageurDe = new Map(saisis.map(s => [s.id as string, s.voyageurs as unknown as V]))

  const stays: JourStay[] = [
    ...actifs.filter(c => inScope(scope, { logement_id: c.logement_id, nom: c.logement_nom })).map(c => ({
      key: `contract-${c.id}`, logement: c.logement_nom ?? 'Logement', start: c.date_arrivee as string, end: c.date_depart as string,
      who: [c.locataire_prenom, c.locataire_nom].filter(Boolean).join(' ').trim() || nomDe(voyageurDe.get(c.sejour_id ?? '') ?? null) || 'Séjour',
      canal: canalOf(voyageurDe.get(c.sejour_id ?? '')?.source) as string,
    })),
    ...saisis.filter(s => !parContrat.has(s.id) && inScope(scope, { nom: s.logement })).map(s => {
      const v = s.voyageurs as unknown as V
      return { key: `sejour-${s.id}`, logement: s.logement ?? 'Logement', start: s.date_arrivee as string, end: s.date_depart as string, who: nomDe(v) || 'Voyageur', canal: canalOf(v?.source ?? s.contrat_plateforme) as string }
    }),
    ...icalReservationsForDisplay(logements.rows, feeds.rows, ical.rows)
      .filter(r => !couvert.has(`${r.dateArrivee}|${normNom(r.logementName)}`) && inScope(scope, { nom: r.logementName }))
      .map(r => ({ key: `ical-${r.id}`, logement: r.logementName ?? 'Logement non précisé', start: r.dateArrivee, end: r.dateDepart, who: r.label, canal: (r.platform ?? 'autre') as string })),
  ]

  const parEquipe = new Set((completions ?? []).map(c => menageKey(c.date, c.logement_nom)))
  const menages: JourSlot[] = slots
    .filter(s => !scope || eventIsFor({ title: s.logementName, logement_id: s.logementId }, scope, noms))
    .map(s => {
      const equipe = parEquipe.has(menageKey(s.date, s.logementName))
      return {
        id: s.id, date: s.date, logementName: s.logementName, sameDay: s.sameDay, startTime: s.startTime, endTime: s.endTime, equipe,
        done: equipe || (doneEvents ?? []).some(e => e.date === s.date && eventIsFor(e, { id: s.logementId, nom: s.logementName }, noms)),
      }
    })

  const echec = !!(contracts.error || sejours.error || ical.error || logements.error)
  return <JourView today={today} stays={stays} menages={menages} heures={Object.fromEntries(heures)} scopeChip={<LogementChip />} echec={echec} />
}
