'use server'

import { refusDates } from '@/lib/calendar/conflit-load'
import { applyMenageDone } from '@/lib/menage/done'
import { normNom } from '@/lib/logements/scope'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { fetchAndUpsertIcalFeed } from '@/lib/ical/sync'
import { syncDeclarationsForVoyageur } from '@/lib/declarations/sync'

// ─── Custom events ──────────────────────────────────────────────────────────

interface EventInput {
  title: string
  date: string
  end_date: string | null
  start_time: string | null
  end_time: string | null
  category: string
  description: string | null
  /** Logement concerné, null = aucun en particulier */
  logement_id?: string | null
}

interface EventUpdate {
  title: string
  date?: string
  end_date: string | null
  start_time: string | null
  end_time: string | null
  category: string
  description: string | null
  /** Logement concerné, null = aucun en particulier */
  logement_id?: string | null
}

/**
 * Bascule l'état "ménage fait" pour un créneau (date + logement).
 *
 * done=true  → crée (ou marque [FAIT]) un calendar_event de catégorie
 *              'menage' à la date donnée. Idempotent.
 * done=false → supprime l'événement 'menage' correspondant (ou retire le
 *              tag [FAIT] s'il y a d'autres infos dans la description).
 *
 * Utilisé par le popover séjour pour cocher/décocher les ménages avant
 * arrivée et après départ.
 */
export async function setMenageDone(input: {
  date: string
  logementName: string
  done: boolean
  startTime?: string
  endTime?: string
  notes?: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Non authentifié' }

  const res = await applyMenageDone(supabase, user.id, input)
  if (res.ok) {
    revalidatePath('/dashboard/calendrier')
    revalidatePath('/dashboard/calendrier/menage')
  }
  return res
}

/**
 * @deprecated Utilise setMenageDone({ ..., done: true }) à la place.
 * Conservée pour rétrocompat le temps de migrer tous les appelants.
 */
export async function markMenageDone(input: {
  date: string
  logementName: string
  startTime?: string
  endTime?: string
  notes?: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  return setMenageDone({ ...input, done: true })
}

/**
 * Crée ou met à jour un calendar_event de catégorie 'menage' avec les
 * infos custom (heure, notes, prix). Utilisé par :
 *  - Bouton "Modifier" sur un slot du planning (override d'un slot auto)
 *  - Bouton "+ Ajouter un ménage" pour saisir un ménage hors résa
 *
 * Format description : "[€prix] [FAIT] notes-libres"
 *  - [€xxx] facultatif, override le frais_menage du logement
 *  - [FAIT] facultatif, géré par setMenageDone
 *  - le reste = notes (ex: "lit bébé à préparer")
 */
export async function upsertMenageEvent(input: {
  /** ID existant à modifier, ou null pour créer un nouveau */
  eventId: string | null
  date: string
  logementName: string
  startTime: string
  endTime: string
  notes?: string | null
  prix?: number | null
  /** Préserve l'état [FAIT] si l'événement était déjà coché */
  preserveDone?: boolean
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Non authentifié' }

  // Construit la description : [€XX] + [FAIT]? + notes
  const parts: string[] = []
  if (input.prix != null && input.prix > 0) {
    parts.push(`[${input.prix}€]`)
  }
  if (input.preserveDone) parts.push('[FAIT]')
  if (input.notes && input.notes.trim().length > 0) parts.push(input.notes.trim())
  const description = parts.join(' ').trim() || null

  const { data: mine } = await supabase.from('logements').select('id, nom').eq('user_id', user.id)
  const payload = {
    user_id: user.id,
    logement_id: (mine ?? []).find(l => normNom(l.nom) === normNom(input.logementName))?.id ?? null,
    title: `Ménage · ${input.logementName}`,
    date: input.date,
    end_date: null as string | null,
    start_time: input.startTime,
    end_time: input.endTime,
    category: 'menage',
    description,
  }

  if (input.eventId) {
    const { error } = await supabase
      .from('calendar_events')
      .update(payload)
      .eq('id', input.eventId)
      .eq('user_id', user.id)
    if (error) return { ok: false, error: error.message }
    revalidatePath('/dashboard/calendrier')
    return { ok: true, id: input.eventId }
  }

  const { data, error } = await supabase
    .from('calendar_events')
    .insert(payload)
    .select('id')
    .single()
  if (error || !data) return { ok: false, error: error?.message ?? 'Erreur création' }
  revalidatePath('/dashboard/calendrier')
  return { ok: true, id: data.id }
}

/** Supprime un événement ménage par son ID. */
export async function deleteMenageEvent(eventId: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Non authentifié' }
  const { error } = await supabase
    .from('calendar_events')
    .delete()
    .eq('id', eventId)
    .eq('user_id', user.id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/dashboard/calendrier')
  return { ok: true }
}

/** Un identifiant de logement n'est gardé que s'il est au compte (RLS) */
async function monLogement(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, id: string | null | undefined): Promise<string | null> {
  if (!id) return null
  const { data } = await supabase.from('logements').select('id').eq('id', id).eq('user_id', userId).maybeSingle()
  return data?.id ?? null
}

export async function createCalendarEvent(input: EventInput) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data, error } = await supabase
    .from('calendar_events')
    .insert({ ...input, logement_id: await monLogement(supabase, user.id, input.logement_id), user_id: user.id })
    .select()
    .single()

  if (error) return { error: error.message }
  revalidatePath('/dashboard/calendrier')
  return { event: data }
}

export async function updateCalendarEvent(id: string, input: EventUpdate) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data, error } = await supabase
    .from('calendar_events')
    .update({
      ...input, updated_at: new Date().toISOString(),
      ...(input.logement_id !== undefined ? { logement_id: await monLogement(supabase, user.id, input.logement_id) } : {}),
    })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) return { error: error.message }
  revalidatePath('/dashboard/calendrier')
  return { event: data }
}

export async function updateContractChecklist(
  contractId: string,
  key: string,
  value: boolean,
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data, error } = await supabase
    .from('contracts')
    .select('checklist_status, sejour_id')
    .eq('id', contractId)
    .eq('user_id', user.id)
    .single()

  if (error) return { error: error.message }

  const current = (data.checklist_status as Record<string, boolean>) ?? {}
  const { error: updateError } = await supabase
    .from('contracts')
    .update({ checklist_status: { ...current, [key]: value } })
    .eq('id', contractId)
    .eq('user_id', user.id)

  // Rafraîchir les deux vues qui affichent cette checklist (calendrier + voyageur)
  revalidatePath('/dashboard/calendrier')
  if (data.sejour_id) {
    const { data: sejourRow } = await supabase
      .from('sejours')
      .select('voyageur_id')
      .eq('id', data.sejour_id)
      .eq('user_id', user.id)
      .single()
    if (sejourRow?.voyageur_id) {
      revalidatePath(`/dashboard/voyageurs/${sejourRow.voyageur_id}`)
    }
  }

  return { error: updateError?.message }
}

export async function deleteCalendarEvent(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { error } = await supabase
    .from('calendar_events')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/dashboard/calendrier')
  return { success: true }
}

// ─── Séjours depuis le calendrier ──────────────────────────────────────────

interface SejourFromCalendarInput {
  voyageur_id: string | null
  voyageur_label_libre?: string | null
  logement_id: string
  logement_nom: string
  date_arrivee: string
  date_depart: string
  montant: number | null
  contrat_statut: 'nouveau' | 'en_attente' | 'signe' | 'non_requis'
}

export async function createSejourFromCalendar(input: SejourFromCalendarInput) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const refus = await refusDates(supabase, user.id, { logement: input.logement_nom, start: input.date_arrivee, end: input.date_depart })
  if (refus) return { error: refus }

  const { data: row, error } = await supabase
    .from('sejours')
    .insert({
      voyageur_id: input.voyageur_id,
      logement: input.logement_nom,
      date_arrivee: input.date_arrivee,
      date_depart: input.date_depart,
      montant: input.montant,
      contrat_statut: input.contrat_statut,
      user_id: user.id,
    })
    .select('id, voyageur_id, logement, date_arrivee, date_depart, montant, contrat_statut')
    .single()

  if (error) return { error: error.message }

  // Détection best-effort des déclarations réglementaires (SIBA, fiche
  // police…) — couvre les résas Airbnb/Booking saisies sans contrat.
  if (input.voyageur_id) {
    try {
      const created = await syncDeclarationsForVoyageur(supabase, user.id, input.voyageur_id)
      if (created > 0) revalidatePath('/dashboard')
    } catch { /* ne bloque jamais la création du séjour */ }
  }

  // Récupère le label voyageur pour le retour client (uniquement si voyageur_id présent)
  let voyageurLabel = input.voyageur_label_libre?.trim() || 'Privé'
  if (input.voyageur_id) {
    const { data: voyageur } = await supabase
      .from('voyageurs')
      .select('prenom, nom')
      .eq('id', input.voyageur_id)
      .eq('user_id', user.id)
      .single()
    voyageurLabel = voyageur
      ? `${voyageur.prenom ?? ''} ${voyageur.nom ?? ''}`.trim() || 'Voyageur'
      : 'Voyageur'
  }

  revalidatePath('/dashboard/calendrier')
  if (input.voyageur_id) revalidatePath(`/dashboard/voyageurs/${input.voyageur_id}`)

  return {
    sejour: {
      id: row.id,
      voyageur_id: row.voyageur_id,
      voyageur_label: voyageurLabel,
      logement_label: row.logement ?? 'Logement',
      date_arrivee: row.date_arrivee,
      date_depart: row.date_depart,
      montant: row.montant ?? null,
      contrat_statut: row.contrat_statut ?? null,
    },
  }
}

// Update d'un séjour depuis le calendrier (édition rapide : dates + montant).
// Le contrat lié, s'il existe, n'est pas modifié ici (édition via la page voyageur).
export async function updateSejourFromCalendar(input: {
  id: string
  date_arrivee?: string
  date_depart?: string
  montant?: number | null
  logement?: string | null
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  if (input.date_arrivee && input.date_depart && input.date_depart < input.date_arrivee) {
    return { error: 'La date de départ doit être après la date d\'arrivée.' }
  }

  const patch: Record<string, unknown> = {}
  if (input.date_arrivee !== undefined) patch.date_arrivee = input.date_arrivee
  if (input.date_depart !== undefined)  patch.date_depart  = input.date_depart
  if (input.montant !== undefined)      patch.montant      = input.montant
  if (input.logement !== undefined)     patch.logement     = input.logement
  if (Object.keys(patch).length === 0)  return { error: 'Aucun champ à modifier.' }

  // Pas deux réservations les mêmes nuits (vérifié si dates ou logement changent)
  const { data: av } = await supabase.from('sejours').select('logement, date_arrivee, date_depart').eq('id', input.id).eq('user_id', user.id).maybeSingle()
  if (av) {
    const ap = { logement: input.logement ?? av.logement ?? '', start: input.date_arrivee ?? av.date_arrivee, end: input.date_depart ?? av.date_depart }
    if (ap.logement !== (av.logement ?? '') || ap.start !== av.date_arrivee || ap.end !== av.date_depart) {
      const refus = await refusDates(supabase, user.id, { ...ap, sauf: { id: input.id, start: av.date_arrivee, end: av.date_depart }, rattache: 'dates' })
      if (refus) return { error: refus }
    }
  }

  const { data: row, error } = await supabase
    .from('sejours')
    .update(patch)
    .eq('id', input.id)
    .eq('user_id', user.id)
    .select('id, voyageur_id, logement, date_arrivee, date_depart, montant, contrat_statut')
    .single()

  if (error) return { error: error.message }
  if (!row)  return { error: 'Séjour introuvable.' }

  revalidatePath('/dashboard/calendrier')
  if (row.voyageur_id) revalidatePath(`/dashboard/voyageurs/${row.voyageur_id}`)
  revalidatePath('/dashboard/revenus')

  return { sejour: row }
}

/**
 * Supprime un séjour depuis le calendrier. Idempotent : si le séjour n'existe
 * plus, on retourne ok plutôt qu'une erreur (race condition). Le revalidate
 * couvre calendrier + revenus + page voyageur si applicable.
 */
export async function deleteSejourFromCalendar(input: {
  id: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Non authentifié' }

  // On récupère le voyageur_id AVANT de supprimer pour revalidate la fiche
  const { data: row } = await supabase
    .from('sejours')
    .select('voyageur_id')
    .eq('id', input.id)
    .eq('user_id', user.id)
    .maybeSingle()

  const { error } = await supabase
    .from('sejours')
    .delete()
    .eq('id', input.id)
    .eq('user_id', user.id)

  if (error) return { ok: false, error: error.message }

  revalidatePath('/dashboard/calendrier')
  revalidatePath('/dashboard/revenus')
  if (row?.voyageur_id) revalidatePath(`/dashboard/voyageurs/${row.voyageur_id}`)

  return { ok: true }
}

// ─── iCal feeds ─────────────────────────────────────────────────────────────

export async function syncIcalFeed(feedId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: feed } = await supabase
    .from('ical_feeds')
    .select('id, url')
    .eq('id', feedId)
    .eq('user_id', user.id)
    .single()

  if (!feed) return { error: 'Flux introuvable' }

  const result = await fetchAndUpsertIcalFeed(supabase, feedId, feed.url, user.id)
  if (result.synced) revalidatePath('/dashboard/calendrier')
  return result
}

// ─── Export iCal (lien public sécurisé par token) ─────────────────────────────

/** Nouveau lien d'export : jamais donné à l'équipe, donc avec les noms */
export async function generateIcalToken() {
  return nouveauCode(code => ({ ical_token: code, ical_token_partage: false }))
}

/** Nouveau lien de l'équipe de ménage : l'export du calendrier ne change pas */
export async function generateMenageToken() {
  return nouveauCode(code => ({ menage_token: code }))
}

async function nouveauCode(champs: (code: string) => Record<string, string | boolean>): Promise<{ token: string } | { error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const token = crypto.randomUUID()
  const { error } = await supabase
    .from('profiles')
    .update(champs(token))
    .eq('id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/dashboard/calendrier')
  revalidatePath('/dashboard/calendrier/menage')
  return { token }
}

export async function revokeIcalToken() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { error } = await supabase
    .from('profiles')
    .update({ ical_token: null })
    .eq('id', user.id)

  if (error) return { error: error.message }
  revalidatePath('/dashboard/calendrier')
  return { ok: true }
}
