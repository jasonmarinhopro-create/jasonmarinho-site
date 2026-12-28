'use server'

import { refusDates } from '@/lib/calendar/conflit-load'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

const PATHS = ['/dashboard/finances/revenus', '/dashboard/finances/performances', '/dashboard/finances/fiscalite', '/dashboard/finances/journal']

/**
 * Objectif de chiffre d'affaires annuel. logementId = objectif de ce logement
 * (colonne logements.objectif_ca_annuel, migration 112) ; null = objectif
 * global (vue « tous les logements », ou compte à un seul logement).
 */
export async function setObjectif(logementId: string | null, montant: number | null) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }
  const value = montant && montant > 0 ? Math.round(montant) : null

  if (logementId) {
    const { error } = await supabase
      .from('logements')
      .update({ objectif_ca_annuel: value })
      .eq('id', logementId)
      .eq('user_id', user.id)
    if (!error) {
      PATHS.forEach(p => revalidatePath(p))
      revalidatePath('/dashboard')
      return { success: true }
    }
    // Migration 112 pas encore appliquée : un compte à un seul logement
    // retombe sur l'objectif global, sinon on le dit.
    const { count } = await supabase.from('logements').select('id', { count: 'exact', head: true }).eq('user_id', user.id)
    if ((count ?? 0) > 1) return { error: "L'objectif par logement sera disponible après la prochaine mise à jour. Choisis « Tous les logements » pour fixer un objectif global." }
  }

  const year = new Date().getFullYear()
  const { error } = value === null
    ? await supabase.from('revenus_objectifs').delete().eq('user_id', user.id)
    : await supabase.from('revenus_objectifs').upsert(
        { user_id: user.id, objectif_ca_annuel: value, annee: year, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' },
      )
  if (error) return { error: error.message }
  PATHS.forEach(p => revalidatePath(p))
  revalidatePath('/dashboard')
  return { success: true }
}

/**
 * Montant d'une réservation Airbnb ou Booking importée sans prix (25/12/2026,
 * « Il manque un montant » de Mon argent). Crée le séjour, comme « Ajouter le
 * voyageur » dans Mes réservations : la réservation importée est alors reconnue
 * (même logement, même arrivée) et n'est pas comptée deux fois.
 */
export async function ajouterMontant(input: { logementNom: string; arrivee: string; depart: string; canal: string; montant: number }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }
  const jour = /^\d{4}-\d{2}-\d{2}$/
  if (!jour.test(input.arrivee) || !jour.test(input.depart) || input.depart <= input.arrivee) return { error: 'Dates incorrectes.' }
  if (!(input.montant > 0) || input.montant > 1_000_000) return { error: 'Écris un montant.' }
  const montant = Math.round(input.montant * 100) / 100

  const { data: deja, error: e0 } = await supabase
    .from('sejours')
    .select('id, montant')
    .eq('user_id', user.id).eq('logement', input.logementNom).eq('date_arrivee', input.arrivee).is('annule_at', null)
    .limit(1)
  if (e0) return { error: e0.message }
  if (deja?.[0]?.montant) return { error: 'Ce séjour a déjà un montant.' }

  if (!deja?.[0]) {
    const refus = await refusDates(supabase, user.id, { logement: input.logementNom, start: input.arrivee, end: input.depart, rattache: 'arrivee' })
    if (refus) return { error: refus }
  }

  const { error } = deja?.[0]
    ? await supabase.from('sejours').update({ montant }).eq('id', deja[0].id).eq('user_id', user.id)
    : await supabase.from('sejours').insert({
        user_id: user.id, voyageur_id: null, logement: input.logementNom, date_arrivee: input.arrivee, date_depart: input.depart,
        montant, contrat_statut: 'signe', contrat_plateforme: ['airbnb', 'booking', 'vrbo'].includes(input.canal) ? input.canal : null,
      })
  if (error) return { error: error.message }
  revalidatePath('/dashboard/finances', 'layout')
  revalidatePath('/dashboard/reservations')
  revalidatePath('/dashboard/calendrier')
  revalidatePath('/dashboard')
  return { success: true }
}
