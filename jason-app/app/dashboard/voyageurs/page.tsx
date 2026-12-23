import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import VoyageursView from './VoyageursView'
import type { Voyageur } from '@/lib/voyageurs/carnet'
import { parisToday } from '@/lib/stripe/deposit-window'
import OnboardingTour, { VOYAGEURS_STEPS } from '../OnboardingTour'
import { flaggedVoyageurs } from '@/lib/securite/lookup'
import { isPositive } from '@/lib/securite/identifiers'
import GuideLinks from '@/components/guide/GuideLinks'

// Cette page et ses server actions (addVoyageur, checkVoyageurSignale…)
// n'avaient aucun maxDuration explicite, donc soumis à la limite Vercel par
// défaut (10s sur Hobby) — un simple insert d'une ligne est normalement
// instantané, mais un cold start (fonction ou pool de connexions Supabase
// réveillés après inactivité) peut suffire à la dépasser, provoquant un
// vrai 504 côté client alors que l'écriture elle-même n'a rien de lent.
export const maxDuration = 60

export default async function VoyageursPage() {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  if (!profile) return null

  // Les contrats ont leur page dédiée (/dashboard/contrats).
  const [voyageursRes, declRes] = await Promise.all([
    supabase
      .from('voyageurs')
      .select('id, prenom, nom, email, telephone, notes, tags, source, bloque, checkin_expected_count, nationalite, updated_at, sejours(id, logement, date_arrivee, date_depart, montant)')
      .eq('user_id', profile.userId)
      // Filtre la relation IMBRIQUÉE : les séjours annulés sortent des
      // compteurs de la liste (nb séjours, CA cumulé, filtre « À venir »)
      .is('sejours.annule_at', null)
      .order('updated_at', { ascending: false })
      .limit(500),
    // Déclarations obligatoires en attente (« À régler » : leur nombre et les premiers noms)
    supabase
      .from('guest_declarations')
      .select('voyageur_nom', { count: 'exact' })
      .eq('user_id', profile.userId)
      .eq('statut', 'a_faire')
      .order('deadline_at')
      .limit(2),
  ])
  const { data: voyageurs, error } = voyageursRes

  // Table manquante → affiche quand même la vue (état vide avec message clair)
  if (error && error.code !== '42P01') console.error('[voyageurs]', error.message)

  const list = (voyageurs ?? []) as unknown as Voyageur[]

  // Badge « Signalé » : signalements négatifs validés de TOUTE la communauté,
  // téléphone comparé sous toutes ses formes (06…, +33…). Avant sept. 2026 :
  // numéro comparé tel quel et témoignages positifs comptés comme signalements.
  const flagged = await flaggedVoyageurs(list, t => !isPositive(t))
  list.forEach(v => { v.motifs = flagged.get(v.id) ?? []; v.sejours = v.sejours ?? [] })
  const declarations = { count: declRes.count ?? 0, noms: ((declRes.data ?? []) as Array<{ voyageur_nom: string | null }>).map(d => d.voyageur_nom ?? '').filter(Boolean) }

  return (
    <>
      <OnboardingTour
        userId={profile.userId}
        steps={VOYAGEURS_STEPS}
        storageScope="voyageurs"
        initiallyDone={profile.onboarding_completed_steps.includes('tour:voyageurs')}
      />
      <VoyageursView voyageurs={list} tableReady={!error} declarations={declarations} today={parisToday()} />
      <GuideLinks page="voyageurs" />
    </>
  )
}
