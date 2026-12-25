import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { parisToday } from '@/lib/stripe/deposit-window'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import type { SejourCourt } from '@/lib/logements/situation'
import LogementsPage, { type LogementCarte } from './LogementsPage'
import OnboardingTour, { LOGEMENTS_STEPS } from '../OnboardingTour'

export const metadata = { title: 'Mes logements' }

const COLS = 'id, nom, adresse, type_logement, capacite_max, tarif_nuitee_moyen, actif, pays, numero_enregistrement, numero_al, proprietaire_nom, wifi_nom, wifi_mdp, code_acces, ical_airbnb, ical_booking, ical_vrbo, ical_autre, lien_airbnb, lien_booking, lien_gmb, lien_driing, lien_site_direct'

export default async function LogementsServerPage({ searchParams }: { searchParams: { new?: string; edit?: string } }) {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  if (!profile) return null

  const { data, error } = await supabase.from('logements').select(COLS).eq('user_id', profile.userId).order('created_at', { ascending: false })
  // Lecture ratée : la page d'erreur, jamais l'écran « crée ton premier logement »
  if (error) throw new Error(`logements : ${error.message}`)
  const logements = (data ?? []) as unknown as LogementCarte[]
  // Un seul logement : sa fiche directement, sauf pour en ajouter un autre
  if (logements.length === 1 && searchParams.new !== '1' && !searchParams.edit) redirect(`/dashboard/logements/${logements[0].id}`)

  const today = parisToday()
  const stays: Record<string, SejourCourt[]> = {}
  if (logements.length > 0) {
    const [{ data: sejours }, { data: feeds }, { data: events }] = await Promise.all([
      supabase.from('sejours').select('logement, date_arrivee, date_depart, voyageurs(prenom, nom)').eq('user_id', profile.userId).is('annule_at', null).gt('date_depart', today).order('date_arrivee').limit(500),
      supabase.from('ical_feeds').select('id, url, name').eq('user_id', profile.userId),
      supabase.from('ical_events').select('id, feed_id, title, description, start_date, end_date').eq('user_id', profile.userId).gt('end_date', today).order('start_date').limit(1000),
    ])
    for (const s of (sejours ?? []) as unknown as Array<{ logement: string | null; date_arrivee: string; date_depart: string; voyageurs: { prenom: string; nom: string } | Array<{ prenom: string; nom: string }> | null }>) {
      if (!s.logement) continue
      const v = Array.isArray(s.voyageurs) ? s.voyageurs[0] : s.voyageurs
      ;(stays[s.logement] ??= []).push({ arrive: s.date_arrivee, depart: s.date_depart, nom: v ? `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() || 'Un voyageur' : 'Séjour privé' })
    }
    for (const r of icalReservationsForDisplay(logements, feeds ?? [], events ?? [])) {
      if (!r.logementName) continue
      const deja: SejourCourt[] = (stays[r.logementName] ??= [])
      // Déjà complétée à la main : on garde le nom du voyageur
      if (!deja.some(x => x.arrive === r.dateArrivee)) deja.push({ arrive: r.dateArrivee, depart: r.dateDepart, nom: r.label })
    }
  }

  return (
    <>
      <LogementsPage logements={logements} stays={stays} today={today} />
      <OnboardingTour
        userId={profile.userId}
        steps={LOGEMENTS_STEPS}
        storageScope="logements"
        initiallyDone={profile.onboarding_completed_steps.includes('tour:logements')}
        // Premier logement : pas de visite par-dessus le formulaire (05/12/2026)
        autoStart={logements.length > 0}
      />
    </>
  )
}
