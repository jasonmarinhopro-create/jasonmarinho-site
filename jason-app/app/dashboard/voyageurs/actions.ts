'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { syncDeclarationsForVoyageur } from '@/lib/declarations/sync'
import { refusDates } from '@/lib/calendar/conflit-load'
import type { ARegler, ReglerKey } from '@/lib/voyageurs/carnet'
import { cleanSuivi, type Suivi } from '@/lib/voyageurs/fiche'
import { findReports } from '@/lib/securite/lookup'
import { isPositive, voyageurIdentifiers } from '@/lib/securite/identifiers'

/** Best-effort : détecte les déclarations réglementaires (SIBA, fiche
 *  police…) pour les séjours du voyageur. Ne fait jamais échouer l'action
 *  appelante ; rafraîchit le widget dashboard si quelque chose est créé. */
async function syncDeclarations(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, voyageurId: string) {
  try {
    const created = await syncDeclarationsForVoyageur(supabase, userId, voyageurId)
    if (created > 0) revalidatePath('/dashboard')
  } catch { /* best-effort */ }
}

export type VoyageurData = {
  prenom: string
  nom: string
  email?: string | null
  telephone?: string | null
  notes?: string | null

  // Phase 1, enrichissement
  tags?: string[]
  source?: string | null
  date_naissance?: string | null
  nationalite?: string | null
  adresse?: string | null
  code_postal?: string | null
  ville?: string | null
  pays?: string | null
  id_verifie?: boolean
  id_url?: string | null
  id_type?: string | null
  preferences?: string[]
  note_privee?: number | null
  bloque?: boolean
  bloque_motif?: string | null
  /** Nombre de voyageurs attendus pour le check-in en ligne (SIBA…) — voir
   *  setCheckinExpectedCount(). Peut être renseigné dès la création. */
  checkin_expected_count?: number | null
}

export type SejourData = {
  voyageur_id: string
  logement?: string
  date_arrivee: string
  date_depart: string
  montant?: number | null
  contrat_statut: 'signe' | 'en_attente' | 'non_requis' | 'nouveau' // non_requis conservé pour compatibilité avec les anciens séjours
  contrat_date_signature?: string | null
  contrat_lien?: string | null
  /** Platform that signed the contract: null = signed via Jason */
  contrat_plateforme?: string | null
  /** Commission prélevée par la plateforme (€). null = non renseigné. */
  commission_montant?: number | null
}

async function getSession() {
  const supabase = await createClient()
  // getUser() (et non getSession()) : valide le JWT côté serveur Supabase,
  // conformément aux conventions du projet. Même forme de retour qu'avant.
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, session: user ? { user } : null }
}

// ─── Check si un email/tel est signalé par la communauté ────────────────
// Utilisé à la création d'un voyageur pour alerter le hôte avant ajout
export async function checkVoyageurSignale(input: { email?: string | null; telephone?: string | null }): Promise<{
  signale: boolean
  count?: number
  motifs?: string[]
}> {
  const { session } = await getSession()
  if (!session) return { signale: false }

  // Base communautaire (service role après vérification de l'utilisateur),
  // téléphone sous toutes ses formes, témoignages positifs exclus
  const identifiers = voyageurIdentifiers(input)
  if (identifiers.length === 0) return { signale: false }
  const { data } = await findReports(identifiers, 'phone', 10)
  const negatives = data.filter(r => !isPositive(r.incident_type))
  if (negatives.length === 0) return { signale: false }
  const motifs = Array.from(new Set(negatives.map(r => r.incident_type).filter(Boolean)))
  return { signale: true, count: negatives.length, motifs }
}

// ─── Voyageurs ────────────────────────────────────────────────────────────────

export async function addVoyageur(data: VoyageurData): Promise<{ id?: string; error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }

  const { data: row, error } = await supabase
    .from('voyageurs')
    .insert({ ...data, user_id: session.user.id })
    .select('id')
    .single()

  if (error) return { error: error.message }
  revalidatePath('/dashboard/voyageurs')
  return { id: row.id }
}

export async function updateVoyageur(id: string, data: VoyageurData): Promise<{ error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }

  const { error } = await supabase
    .from('voyageurs')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', session.user.id)

  if (error) return { error: error.message }
  // La nationalité vient (peut-être) d'être renseignée : c'est le déclencheur
  // typique pour les résas Airbnb/Booking sans contrat — on rattrape les
  // séjours récents/à venir de ce voyageur.
  if (data.nationalite) await syncDeclarations(supabase, session.user.id, id)
  revalidatePath('/dashboard/voyageurs')
  revalidatePath(`/dashboard/voyageurs/${id}`)
  return {}
}

/** « C'est fait » / « Je ne peux pas vérifier » dans « À régler ». null remet la ligne. */
export async function setARegler(id: string, key: ReglerKey, value: string | null): Promise<{ error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }
  if (!['contact', 'nationalite', 'signale', 'lien'].includes(key)) return { error: 'Demande invalide.' }

  const { data: row, error: readErr } = await supabase
    .from('voyageurs').select('a_regler').eq('id', id).eq('user_id', session.user.id).single()
  if (readErr || !row) return { error: 'Voyageur introuvable.' }
  const next = { ...((row.a_regler ?? {}) as ARegler) }
  if (value) next[key] = value.slice(0, 300)
  else delete next[key]

  const { error } = await supabase
    .from('voyageurs').update({ a_regler: next }).eq('id', id).eq('user_id', session.user.id)
  if (error) return { error: error.message }
  revalidatePath('/dashboard/voyageurs')
  return {}
}

/** Fiche complète : bilan du séjour, rappel d'invitation, fiches distinctes (colonne suivi) */
export async function saveSuivi(id: string, patch: Suivi): Promise<{ error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }

  const { data: row, error: readErr } = await supabase
    .from('voyageurs').select('suivi').eq('id', id).eq('user_id', session.user.id).single()
  if (readErr || !row) return { error: 'Voyageur introuvable.' }
  const before = (row.suivi ?? {}) as Suivi
  const p = cleanSuivi(patch)
  const suivi: Suivi = { ...before, ...p }
  if (p.bilans) suivi.bilans = { ...before.bilans, ...p.bilans }
  if (p.distincts) suivi.distincts = [...new Set([...(before.distincts ?? []), ...p.distincts])]

  const { error } = await supabase
    .from('voyageurs').update({ suivi }).eq('id', id).eq('user_id', session.user.id)
  if (error) return { error: error.message }
  revalidatePath(`/dashboard/voyageurs/${id}`)
  return {}
}

/** « C'est la même personne » : tout passe sur la fiche gardée, l'autre est supprimée (d'un bloc, en base) */
export async function reunirVoyageurs(gardeId: string, autreId: string): Promise<{ error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }
  if (gardeId === autreId) return { error: 'Demande invalide.' }
  const { error } = await supabase.rpc('fusionner_voyageurs', { p_garde: gardeId, p_autre: autreId })
  if (error) return { error: error.message.includes('deux_checkins') ? 'Les deux fiches ont déjà un lien d\'arrivée rempli : garde-les séparées pour ne perdre aucune déclaration.' : 'Les fiches n\'ont pas été réunies. Réessaie.' }
  revalidatePath('/dashboard/voyageurs')
  revalidatePath(`/dashboard/voyageurs/${gardeId}`)
  return {}
}

export async function deleteVoyageur(id: string): Promise<{ error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }

  const { error } = await supabase
    .from('voyageurs')
    .delete()
    .eq('id', id)
    .eq('user_id', session.user.id)

  if (error) return { error: error.message }
  revalidatePath('/dashboard/voyageurs')
  return {}
}

// ─── Séjours ──────────────────────────────────────────────────────────────────

// Ajouter le voyageur d'une réservation importée (mêmes dates, ou même arrivée
// pour une plateforme) n'est pas une deuxième réservation.
const demandeAjout = (d: Pick<SejourData, 'logement' | 'date_arrivee' | 'date_depart' | 'contrat_plateforme'>) => ({
  logement: d.logement ?? '', start: d.date_arrivee, end: d.date_depart, rattache: d.contrat_plateforme ? 'arrivee' as const : 'dates' as const,
})

/** Avant de créer le voyageur : la phrase à afficher si ces dates sont prises */
export async function verifierDates(d: { logement: string; date_arrivee: string; date_depart: string; contrat_plateforme?: string | null }): Promise<string | null> {
  const { supabase, session } = await getSession()
  if (!session) return null
  return refusDates(supabase, session.user.id, demandeAjout(d))
}

export async function addSejour(data: SejourData): Promise<{ id?: string; error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }

  const refus = await refusDates(supabase, session.user.id, demandeAjout(data))
  if (refus) return { error: refus }

  const { data: row, error } = await supabase
    .from('sejours')
    .insert({ ...data, user_id: session.user.id })
    .select('id')
    .single()

  if (error) return { error: error.message }
  await syncDeclarations(supabase, session.user.id, data.voyageur_id)
  revalidatePath(`/dashboard/voyageurs/${data.voyageur_id}`)
  return { id: row.id }
}

export async function updateSejour(
  id: string,
  voyageurId: string,
  data: Partial<SejourData>
): Promise<{ error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }

  // Seulement si les dates ou le logement changent : un montant reste modifiable
  if (data.date_arrivee !== undefined || data.date_depart !== undefined || data.logement !== undefined) {
    const { data: av } = await supabase.from('sejours').select('logement, date_arrivee, date_depart').eq('id', id).eq('user_id', session.user.id).maybeSingle()
    if (av) {
      const ap = { logement: data.logement ?? av.logement ?? '', start: data.date_arrivee ?? av.date_arrivee, end: data.date_depart ?? av.date_depart }
      if (ap.logement !== (av.logement ?? '') || ap.start !== av.date_arrivee || ap.end !== av.date_depart) {
        const refus = await refusDates(supabase, session.user.id, { ...ap, sauf: { id, start: av.date_arrivee, end: av.date_depart }, rattache: 'dates' })
        if (refus) return { error: refus }
      }
    }
  }

  const { error } = await supabase
    .from('sejours')
    .update(data)
    .eq('id', id)
    .eq('user_id', session.user.id)

  if (error) return { error: error.message }
  await syncDeclarations(supabase, session.user.id, voyageurId)
  revalidatePath(`/dashboard/voyageurs/${voyageurId}`)
  return {}
}

export async function deleteSejour(id: string, voyageurId: string): Promise<{ error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }

  // Annule d'abord le(s) contrat(s) lié(s) : sinon ils restent orphelins
  // (sejour_id pointant vers rien) et continuent d'apparaître « en attente »
  // dans le journal Encaissements et les impayés, en doublon avec un séjour
  // recréé pour le même voyageur (best-effort, ne bloque pas la suppression).
  await supabase
    .from('contracts')
    .update({ statut: 'annule' })
    .eq('sejour_id', id)
    .eq('user_id', session.user.id)
    .neq('statut', 'annule')

  const { error } = await supabase
    .from('sejours')
    .delete()
    .eq('id', id)
    .eq('user_id', session.user.id)

  if (error) return { error: error.message }
  revalidatePath(`/dashboard/voyageurs/${voyageurId}`)
  revalidatePath('/dashboard/revenus')
  return {}
}

// ─── Annulation de séjour (sans suppression) ─────────────────────────────────
// Le séjour reste dans l'historique du voyageur avec un badge « Annulé »,
// mais sort de tous les décomptes (CA, calendrier, iCal, notifications).

export async function cancelSejour(id: string, voyageurId: string): Promise<{ error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }

  const { error } = await supabase
    .from('sejours')
    .update({ annule_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', session.user.id)
  if (error) return { error: error.message }

  // La déclaration voyageur en attente pour ce séjour n'a plus lieu d'être
  // (best-effort — statut réversible en DB si le séjour est rétabli).
  try {
    await supabase
      .from('guest_declarations')
      .update({ statut: 'ignoree' })
      .eq('sejour_id', id)
      .eq('user_id', session.user.id)
      .eq('statut', 'a_faire')
  } catch { /* best-effort */ }

  revalidatePath(`/dashboard/voyageurs/${voyageurId}`)
  revalidatePath('/dashboard')
  return {}
}

export async function restoreSejour(id: string, voyageurId: string): Promise<{ error?: string }> {
  const { supabase, session } = await getSession()
  if (!session) return { error: 'Non authentifié.' }

  // Les dates ont pu être reprises depuis l'annulation
  const { data: av } = await supabase.from('sejours').select('logement, date_arrivee, date_depart').eq('id', id).eq('user_id', session.user.id).maybeSingle()
  if (av) {
    const refus = await refusDates(supabase, session.user.id, { logement: av.logement ?? '', start: av.date_arrivee, end: av.date_depart, rattache: 'arrivee' })
    if (refus) return { error: refus }
  }

  const { error } = await supabase
    .from('sejours')
    .update({ annule_at: null })
    .eq('id', id)
    .eq('user_id', session.user.id)
  if (error) return { error: error.message }

  // Réactive la déclaration ignorée à l'annulation (l'index unique par
  // sejour_id empêche syncDeclarations d'en recréer une) — uniquement si
  // l'arrivée n'est pas passée.
  try {
    const today = new Date().toISOString().split('T')[0]
    await supabase
      .from('guest_declarations')
      .update({ statut: 'a_faire' })
      .eq('sejour_id', id)
      .eq('user_id', session.user.id)
      .eq('statut', 'ignoree')
      .gte('date_arrivee', today)
  } catch { /* best-effort */ }
  // Et couvre le cas où aucune déclaration n'existait encore
  await syncDeclarations(supabase, session.user.id, voyageurId)
  revalidatePath(`/dashboard/voyageurs/${voyageurId}`)
  revalidatePath('/dashboard')
  return {}
}

// ─── Check-in en ligne (inspiré Partee) ──────────────────────────────────────
// Génère (idempotent) le lien public /checkin/[token] que l'hôte envoie au
// voyageur pour qu'il remplisse lui-même son identité avant l'arrivée.

export async function generateCheckinLink(voyageurId: string): Promise<{ url?: string; error?: string }> {
  const supabase = await createClient()
  // getUser() : valide le JWT côté serveur (règle sécurité server actions)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }

  // Token existant → on le réutilise (le lien déjà envoyé reste valable)
  const { data: v, error: readErr } = await supabase
    .from('voyageurs')
    .select('checkin_token')
    .eq('id', voyageurId)
    .eq('user_id', user.id)
    .single()
  if (readErr || !v) return { error: 'Voyageur introuvable.' }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'
  if (v.checkin_token) return { url: `${appUrl}/checkin/${v.checkin_token}` }

  const { randomBytes } = await import('crypto')
  const token = randomBytes(24).toString('base64url')

  const { error } = await supabase
    .from('voyageurs')
    .update({ checkin_token: token, checkin_sent_at: new Date().toISOString() })
    .eq('id', voyageurId)
    .eq('user_id', user.id)
  if (error) return { error: error.message }

  revalidatePath(`/dashboard/voyageurs/${voyageurId}`)
  return { url: `${appUrl}/checkin/${token}` }
}

// Nombre de voyageurs attendus (ex : 9 pour un groupe Airbnb) : le formulaire
// public pré-remplit alors le bon nombre de fiches accompagnant, pour que le
// voyageur comprenne dès l'ouverture du lien qu'il doit déclarer tout le
// groupe et pas seulement lui-même.
export async function setCheckinExpectedCount(voyageurId: string, count: number | null): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }

  const clamped = count === null ? null : Math.max(1, Math.min(20, Math.round(count)))

  const { error } = await supabase
    .from('voyageurs')
    .update({ checkin_expected_count: clamped })
    .eq('id', voyageurId)
    .eq('user_id', user.id)
  if (error) return { error: error.message }

  revalidatePath(`/dashboard/voyageurs/${voyageurId}`)
  return {}
}
