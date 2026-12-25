import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { parisToday } from '@/lib/stripe/deposit-window'
import { loadStays } from '@/lib/logements/stays'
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
  const { stays } = await loadStays(supabase, profile.userId, logements, today)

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
