'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { ACTIVE_PROPERTY_COOKIE, ALL_PROPERTIES } from '@/lib/queries/active-property'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/queries/profile'
import { syncLogementIcalUrls } from '@/lib/ical/sync'
import { invalidateDashboardPrefill } from '@/lib/lcd/dashboard-prefill'
import { normNom } from '@/lib/logements/scope'
import { normalizeIcalUrl } from '@/lib/menage/ical-occupations'
import { feedsToUnplug, icalColumnOf, icalUrlError, linkOwner, ICAL_COLUMNS, ICAL_COLUMN_LABEL } from '@/lib/ical/links'

type Supa = Awaited<ReturnType<typeof createClient>>
interface LogementRow { id: string; nom: string | null; ical_airbnb: string | null; ical_booking: string | null; ical_vrbo: string | null; ical_autre: string | null }

const mesLogements = async (supabase: Supa, userId: string): Promise<LogementRow[] | null> => {
  const { data, error } = await supabase.from('logements').select('id, nom, ical_airbnb, ical_booking, ical_vrbo, ical_autre').eq('user_id', userId)
  return error ? null : (data ?? []) as LogementRow[]
}

// Le nom relie séjours, contrats et ménages à leur logement : deux fiches du
// même nom mélangeraient leurs réservations (23/12/2026).
const nomPris = (nom: string, logements: LogementRow[], exceptId?: string) =>
  logements.some(l => l.id !== exceptId && normNom(l.nom) === normNom(nom))
    ? `Tu as déjà un logement « ${nom.trim()} ». Donne-lui un nom différent pour ne pas mélanger leurs réservations.` : null

/** Liens iCal nouveaux ou changés : valides, et reliés à un seul logement */
function liensRefuses(data: Partial<LogementData>, logements: LogementRow[], current?: LogementRow): string | null {
  const seen = new Set<string>()
  for (const c of ICAL_COLUMNS) {
    const url = data[c]?.trim()
    if (!url) continue
    const k = normalizeIcalUrl(url)
    if (current && normalizeIcalUrl(current[c]) === k) { seen.add(k); continue }
    const bad = icalUrlError(url)
    if (bad) return bad
    if (seen.has(k)) return 'Le même lien est écrit deux fois.'
    seen.add(k)
    const owner = linkOwner(url, logements, current?.id)
    if (owner) return `Ce lien ${ICAL_COLUMN_LABEL[c] === 'autre' ? '' : `${ICAL_COLUMN_LABEL[c]} `}est déjà relié à « ${owner.nom ?? 'un autre logement'} ». Chaque logement a son propre lien.`
  }
  return null
}

/** Débranche les flux dont le lien vient de quitter les fiches (leurs réservations partent avec) */
async function debrancher(supabase: Supa, userId: string, removed: Array<string | null | undefined>, apres: LogementRow[]) {
  if (!removed.some(Boolean)) return
  const { data: feeds } = await supabase.from('ical_feeds').select('id, url').eq('user_id', userId)
  const ids = feedsToUnplug((feeds ?? []) as Array<{ id: string; url: string | null }>, removed, apres).map(f => f.id)
  if (ids.length > 0) await supabase.from('ical_feeds').delete().eq('user_id', userId).in('id', ids)
}

export type LogementData = {
  // Identité
  nom: string
  adresse: string
  telephone?: string
  description?: string
  /** Traductions de la description — voir note "Conditions & règlement" plus bas. */
  description_pt?: string | null
  description_en?: string | null
  type_logement?: string | null
  capacite_max: number

  // Caractéristiques physiques
  surface_m2?: number | null
  nb_chambres?: number | null
  nb_lits?: number | null
  nb_sdb?: number | null

  // Conformité & classement
  numero_enregistrement?: string | null
  classement_etoiles?: number | null
  dpe?: string | null

  // Tarifs
  tarif_nuitee_moyen?: number | null
  frais_menage?: number | null
  caution?: number | null

  // Équipements (slugs : wifi, parking, piscine, climatisation, lave-linge, lave-vaisselle, tv, jardin, terrasse, pmr, chauffage, ascenseur)
  equipements?: string[]

  // Liens annonces
  lien_airbnb?: string | null
  lien_booking?: string | null
  lien_gmb?: string | null
  lien_site_direct?: string | null
  lien_driing?: string | null

  // Photos
  photo_couverture_url?: string | null
  photos_urls?: string[]

  // Contacts utiles
  contact_urgence_nom?: string | null
  contact_urgence_tel?: string | null
  contact_menage_nom?: string | null
  contact_menage_tel?: string | null

  // Statut
  actif?: boolean

  // Spécifique conciergerie
  /** true = géré pour un propriétaire ; false ou null = l'argent est à l'hôte */
  gere_conciergerie?: boolean | null
  proprietaire_nom?: string | null
  proprietaire_email?: string | null
  proprietaire_telephone?: string | null
  honoraires_pct?: number | null
  /** IBAN/BIC du propriétaire pour ce logement — prioritaires sur
   *  profiles.iban/bic pour les virements sur /sign/[token]. */
  iban?: string | null
  bic?: string | null

  // Conditions & règlement
  reglement_interieur?: string | null
  conditions_annulation?: string | null
  /** Traductions PT/EN, saisies une fois pour toutes sur la fiche — le
   *  sélecteur de langue FR/PT/EN du contrat (/sign/[token]) ne peut pas
   *  traduire un texte libre automatiquement, donc ce sont ces versions
   *  qui s'affichent quand le locataire bascule en portugais/anglais
   *  (fallback sur le français si absentes). */
  conditions_annulation_pt?: string | null
  conditions_annulation_en?: string | null
  reglement_interieur_pt?: string | null
  reglement_interieur_en?: string | null
  /** Réglages du contrat (migration 118, lib/contracts/details.ts) */
  contrat_options?: { regime: 'arrhes' | 'acompte'; delai_caution_jours: number; charges_incluses: boolean; arrivee_autonome?: boolean; solde_avant_heures?: number } | null
  clauses_particulieres?: string | null
  clauses_particulieres_pt?: string | null
  clauses_particulieres_en?: string | null
  animaux_acceptes: boolean
  fumeur_accepte: boolean
  methodes_paiement?: string

  // Infos pratiques
  heure_arrivee?: string
  heure_depart?: string
  code_acces?: string
  wifi_nom?: string
  wifi_mdp?: string

  // Synchronisation calendrier (iCal)
  ical_airbnb?:  string | null
  ical_booking?: string | null
  ical_vrbo?:    string | null
  ical_autre?:   string | null

  // Pays + spécificités internationales
  pays?:         string | null  // ISO-2 ; default 'FR' côté DB
  numero_al?:    string | null  // Numéro Alojamento Local (PT)

  // Infos pratiques étendues (JSONB) : poubelles, restos, transports, urgences,
  // etc. Source pour l'auto-fill des gabarits voyageur. Voir
  // `lib/logements/infos-pratiques.ts` pour la forme exacte.
  infos_pratiques?: import('@/lib/logements/infos-pratiques').InfosPratiques | null
}

export type Logement = LogementData & {
  id: string
  user_id: string
  created_at: string
  updated_at: string
}

export async function getLogements(): Promise<Logement[]> {
  const profile = await getProfile()
  if (!profile) return []

  const supabase = await createClient()
  const { data } = await supabase
    .from('logements')
    .select('*')
    .eq('user_id', profile.userId)
    .order('created_at', { ascending: false })

  return (data ?? []) as Logement[]
}

export async function createLogement(data: LogementData): Promise<{ error?: string; id?: string }> {
  const profile = await getProfile()
  if (!profile) return { error: 'Non authentifié.' }

  const supabase = await createClient()
  const logements = await mesLogements(supabase, profile.userId)
  if (!logements) return { error: 'Connexion difficile. Réessaie dans un instant.' }
  const refus = nomPris(data.nom, logements) ?? liensRefuses(data, logements)
  if (refus) return { error: refus }

  const { data: row, error } = await supabase
    .from('logements')
    .insert({ ...data, nom: data.nom.trim(), user_id: profile.userId })
    .select('id')
    .single()

  if (error) return { error: error.message }

  // Bridge iCal : si des URLs sont fournies, on crée les feeds et on lance la sync
  const hasIcal = data.ical_airbnb || data.ical_booking || data.ical_vrbo || data.ical_autre
  if (hasIcal) {
    await syncLogementIcalUrls(supabase, profile.userId, data.nom, {
      ical_airbnb: data.ical_airbnb,
      ical_booking: data.ical_booking,
      ical_vrbo: data.ical_vrbo,
      ical_autre: data.ical_autre,
    })
    revalidatePath('/dashboard/calendrier')
  }

  revalidatePath('/dashboard/logements')
  // Sélecteur de logement et cadre (cache 15 min taggé)
  revalidateTag(`logements:${profile.userId}`)
  await invalidateDashboardPrefill(profile.userId)
  return { id: row.id }
}

const ICAL_LABELS = { airbnb: 'le calendrier Airbnb', booking: 'le calendrier Booking', vrbo: 'le calendrier Vrbo', autre: 'le calendrier' } as const

export async function updateLogement(id: string, data: Partial<LogementData>): Promise<{ error?: string; warning?: string }> {
  let warning: string | undefined
  const profile = await getProfile()
  if (!profile) return { error: 'Non authentifié.' }

  const supabase = await createClient()

  const logements = await mesLogements(supabase, profile.userId)
  const current = logements?.find(l => l.id === id)
  if (!logements || !current) return { error: 'Logement introuvable. Recharge la page.' }

  // Le nom du logement est la CLÉ de liaison de toute l'app (séjours,
  // contrats, déclarations, revenus, charges sont reliés par nom, pas par
  // id). Avant un renommage, on capture l'ancien nom pour propager.
  const oldNom: string | null = typeof data.nom === 'string' ? current.nom : null
  if (typeof data.nom === 'string') {
    data = { ...data, nom: data.nom.trim() }
    if (normNom(data.nom) !== normNom(oldNom)) {
      const pris = nomPris(data.nom!, logements, id)
      if (pris) return { error: pris }
    }
  }
  const refus = liensRefuses(data, logements, current)
  if (refus) return { error: refus }

  const { error } = await supabase
    .from('logements')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', profile.userId)

  if (error) return { error: error.message }

  // ── Cascade de renommage ─────────────────────────────────────────────
  // Sans elle, renommer la fiche orphelinait tout l'historique : séjours,
  // contrats, déclarations, revenus et charges pointaient encore vers
  // l'ancien nom (stats à zéro, calendrier vide, SIBA sans config…).
  const newNom = typeof data.nom === 'string' ? data.nom.trim() : null
  if (oldNom && newNom && newNom !== oldNom) {
    const uid = profile.userId
    await Promise.all([
      supabase.from('sejours').update({ logement: newNom }).eq('user_id', uid).eq('logement', oldNom),
      supabase.from('contracts').update({ logement_nom: newNom }).eq('user_id', uid).eq('logement_nom', oldNom),
      supabase.from('guest_declarations').update({ logement_nom: newNom }).eq('user_id', uid).eq('logement_nom', oldNom),
      supabase.from('revenus_entries').update({ logement_nom: newNom }).eq('user_id', uid).eq('logement_nom', oldNom),
      supabase.from('revenus_charges').update({ logement_nom: newNom }).eq('user_id', uid).eq('logement_nom', oldNom),
      supabase.from('calendar_events').update({ title: `Ménage · ${newNom}` }).eq('user_id', uid).eq('category', 'menage').eq('title', `Ménage · ${oldNom}`),
    ])
    // Libellés des feeds iCal (« Airbnb — Ancien Nom ») — cosmétique, best-effort
    try {
      const { data: feeds } = await supabase
        .from('ical_feeds')
        .select('id, name')
        .eq('user_id', uid)
        .like('name', `%— ${oldNom}`)
      await Promise.all((feeds ?? []).map(f =>
        supabase.from('ical_feeds')
          .update({ name: String(f.name).replace(`— ${oldNom}`, `— ${newNom}`) })
          .eq('id', f.id)
      ))
    } catch { /* best-effort */ }
    revalidatePath('/dashboard')
    revalidatePath('/dashboard/calendrier')
    revalidatePath('/dashboard/voyageurs')
    revalidatePath('/dashboard/finances/revenus')
  }

  // Sélecteur de logement de la sidebar (fetchAllPropertiesForUser, cache
  // 5 min taggé) : sans invalidation, l'ancien nom restait affiché.
  revalidateTag(`logements:${profile.userId}`)

  // Bridge iCal : si l'update touche au moins une URL iCal, on resync
  const touchesIcal =
    'ical_airbnb' in data || 'ical_booking' in data || 'ical_vrbo' in data || 'ical_autre' in data
  if (touchesIcal) {
    const next: LogementRow = { ...current, nom: newNom ?? current.nom }
    for (const c of ICAL_COLUMNS) if (c in data) next[c] = data[c]?.trim() || null
    // Lien retiré ou remplacé : son flux s'arrête aussi (avant, ses
    // réservations restaient dans le calendrier pour toujours)
    const changed = ICAL_COLUMNS.filter(c => normalizeIcalUrl(next[c]) !== normalizeIcalUrl(current[c]))
    await debrancher(supabase, profile.userId, changed.map(c => current[c]), logements.map(l => (l.id === id ? next : l)))
    const res = await syncLogementIcalUrls(supabase, profile.userId, next.nom ?? 'Logement', next)
    // Un lien nouveau illisible : le dire, au lieu de laisser croire que c'est relié
    const bad = res.problems.find(p => changed.some(c => normalizeIcalUrl(next[c]) === normalizeIcalUrl(p.url)))
    if (bad) warning = `Lien enregistré, mais ${ICAL_LABELS[bad.source]} n'a pas pu être lu (${bad.message.replace(/\.$/, '')}). Vérifie que tu as copié tout le lien.`
    revalidatePath('/dashboard/calendrier')
    revalidatePath('/dashboard')
  }

  revalidatePath('/dashboard/logements')
  revalidatePath(`/dashboard/logements/${id}`)
  await invalidateDashboardPrefill(profile.userId)
  return warning ? { warning } : {}
}

// ─── Sync iCal d'un logement (appelé depuis la fiche détail) ────────────────

export type LogementIcalFeedStatus = {
  source: 'airbnb' | 'booking' | 'vrbo' | 'autre'
  label: string
  url: string
  feedId: string | null
  lastSynced: string | null
  eventsCount: number
}

/**
 * Liste les URLs iCal du logement avec leur statut de sync (feed associé,
 * dernière synchro, nombre d'événements importés).
 */
export async function getLogementIcalStatus(logementId: string): Promise<LogementIcalFeedStatus[]> {
  const profile = await getProfile()
  if (!profile) return []

  const supabase = await createClient()
  const { data: logement } = await supabase
    .from('logements')
    .select('ical_airbnb, ical_booking, ical_vrbo, ical_autre')
    .eq('id', logementId)
    .eq('user_id', profile.userId)
    .single()
  if (!logement) return []

  const sources: Array<{ key: 'airbnb' | 'booking' | 'vrbo' | 'autre'; label: string; url: string | null }> = [
    { key: 'airbnb',  label: 'Airbnb',          url: logement.ical_airbnb },
    { key: 'booking', label: 'Booking.com',     url: logement.ical_booking },
    { key: 'vrbo',    label: 'Vrbo / Abritel',  url: logement.ical_vrbo },
    { key: 'autre',   label: 'Autre',           url: logement.ical_autre },
  ]

  const results: LogementIcalFeedStatus[] = []
  for (const s of sources) {
    if (!s.url) continue

    const { data: feed } = await supabase
      .from('ical_feeds')
      .select('id, last_synced')
      .eq('user_id', profile.userId)
      .eq('url', s.url)
      .maybeSingle()

    let eventsCount = 0
    if (feed?.id) {
      const { count } = await supabase
        .from('ical_events')
        .select('id', { count: 'exact', head: true })
        .eq('feed_id', feed.id)
        .eq('user_id', profile.userId)
      eventsCount = count ?? 0
    }

    results.push({
      source: s.key,
      label: s.label,
      url: s.url,
      feedId: feed?.id ?? null,
      lastSynced: feed?.last_synced ?? null,
      eventsCount,
    })
  }

  return results
}

/**
 * Force la synchro de toutes les URLs iCal d'un logement.
 * (Re-)crée les feeds manquants et lance fetchAndUpsertIcalFeed.
 */
export async function syncLogementIcalFeeds(
  logementId: string,
): Promise<{ synced: number; errors: string[]; error?: string }> {
  const profile = await getProfile()
  if (!profile) return { synced: 0, errors: [], error: 'Non authentifié.' }

  const supabase = await createClient()
  const { data: logement } = await supabase
    .from('logements')
    .select('nom, ical_airbnb, ical_booking, ical_vrbo, ical_autre')
    .eq('id', logementId)
    .eq('user_id', profile.userId)
    .single()
  if (!logement) return { synced: 0, errors: [], error: 'Logement introuvable.' }

  const result = await syncLogementIcalUrls(supabase, profile.userId, logement.nom, {
    ical_airbnb: logement.ical_airbnb,
    ical_booking: logement.ical_booking,
    ical_vrbo: logement.ical_vrbo,
    ical_autre: logement.ical_autre,
  })

  revalidatePath('/dashboard/calendrier')
  revalidatePath(`/dashboard/logements/${logementId}`)
  return result
}

/** `retour` : depuis la fiche, qui n'existe plus ensuite (sinon « page introuvable » un instant). */
export async function deleteLogement(id: string, retour = false): Promise<{ error?: string }> {
  const profile = await getProfile()
  if (!profile) return { error: 'Non authentifié.' }

  const supabase = await createClient()
  const logements = await mesLogements(supabase, profile.userId)
  const { error } = await supabase
    .from('logements')
    .delete()
    .eq('id', id)
    .eq('user_id', profile.userId)

  if (error) return { error: error.message }
  // Ses calendriers s'arrêtent avec lui
  const gone = logements?.find(l => l.id === id)
  if (logements && gone) await debrancher(supabase, profile.userId, ICAL_COLUMNS.map(c => gone[c]), logements.filter(l => l.id !== id))
  // Le logement supprimé était le logement actif : retour à « Tous les logements »
  const cookieStore = await cookies()
  if (cookieStore.get(ACTIVE_PROPERTY_COOKIE)?.value === id) {
    cookieStore.set({ name: ACTIVE_PROPERTY_COOKIE, value: ALL_PROPERTIES, path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' })
  }
  revalidatePath('/dashboard/logements')
  revalidatePath(`/dashboard/logements/${id}`)
  revalidateTag(`logements:${profile.userId}`)
  await invalidateDashboardPrefill(profile.userId)
  if (retour) redirect('/dashboard/logements')
  return {}
}

// ─── Connecter / débrancher un calendrier depuis la page Calendrier ─────────

/** Relie un lien iCal à un logement : écrit sur sa fiche, puis première lecture.
 *  Un lien illisible n'est pas gardé. */
export async function connectIcal(logementId: string, rawUrl: string): Promise<{ error: string } | { nom: string; synced: number }> {
  const profile = await getProfile()
  if (!profile) return { error: 'Non authentifié.' }
  const url = String(rawUrl ?? '').trim()
  const bad = icalUrlError(url)
  if (bad) return { error: bad }

  const supabase = await createClient()
  const logements = await mesLogements(supabase, profile.userId)
  const l = logements?.find(x => x.id === logementId)
  if (!logements || !l) return { error: 'Choisis un logement.' }
  if (linkOwner(url, [l])) return { error: 'Ce calendrier est déjà relié à ce logement.' }
  const owner = linkOwner(url, logements, l.id)
  if (owner) return { error: `Ce lien est déjà relié à « ${owner.nom ?? 'un autre logement'} ». Chaque logement a son propre lien.` }

  const own = icalColumnOf(url)
  const col = !l[own] ? own : null
  if (!col) return { error: own === 'ical_autre'
    ? 'Ce logement a déjà un autre calendrier de ce type. Débranche-le d\'abord.'
    : `Un calendrier ${ICAL_COLUMN_LABEL[own]} est déjà relié à ce logement. Débranche-le d'abord pour le remplacer.` }

  const { error } = await supabase.from('logements').update({ [col]: url, updated_at: new Date().toISOString() }).eq('id', l.id).eq('user_id', profile.userId)
  if (error) return { error: "Le calendrier n'a pas pu être relié. Réessaie." }
  const res = await syncLogementIcalUrls(supabase, profile.userId, l.nom ?? 'Logement', { [col]: url })
  if (res.problems.length > 0) {
    await supabase.from('logements').update({ [col]: null }).eq('id', l.id).eq('user_id', profile.userId)
    await debrancher(supabase, profile.userId, [url], logements)
    return { error: `Ce lien n'a pas pu être lu (${res.problems[0].message.replace(/\.$/, '')}). Vérifie que tu as copié tout le lien.` }
  }
  revalidateIcal(l.id)
  return { nom: l.nom ?? 'Logement', synced: res.synced }
}

/** Débranche un flux : retire son lien de la fiche, puis le flux et ses réservations importées */
export async function disconnectIcal(feedId: string): Promise<{ error?: string }> {
  const profile = await getProfile()
  if (!profile) return { error: 'Non authentifié.' }
  const supabase = await createClient()
  const [{ data: feed }, logements] = await Promise.all([
    supabase.from('ical_feeds').select('id, url').eq('id', feedId).eq('user_id', profile.userId).maybeSingle(),
    mesLogements(supabase, profile.userId),
  ])
  if (!feed || !logements) return { error: 'Calendrier introuvable. Recharge la page.' }
  const k = normalizeIcalUrl(feed.url)
  for (const l of logements) {
    const cols = ICAL_COLUMNS.filter(c => k && normalizeIcalUrl(l[c]) === k)
    if (cols.length === 0) continue
    const { error } = await supabase.from('logements').update(Object.fromEntries(cols.map(c => [c, null]))).eq('id', l.id).eq('user_id', profile.userId)
    if (error) return { error: "Le calendrier n'a pas été débranché. Réessaie." }
    revalidatePath(`/dashboard/logements/${l.id}`)
  }
  const { error } = await supabase.from('ical_feeds').delete().eq('id', feed.id).eq('user_id', profile.userId)
  if (error) return { error: "Le calendrier n'a pas été débranché. Réessaie." }
  revalidateIcal()
  return {}
}

function revalidateIcal(logementId?: string) {
  for (const p of ['/dashboard', '/dashboard/calendrier', '/dashboard/calendrier/menage', '/dashboard/reservations', '/dashboard/logements']) revalidatePath(p)
  if (logementId) revalidatePath(`/dashboard/logements/${logementId}`)
}

// ─── Stratégie tarifaire (prix par plateforme + saisonnalité) ──────────
export type PricingStrategy = {
  prix_airbnb_nuit?: number | null
  prix_booking_nuit?: number | null
  prix_direct_nuit?: number | null
  prix_saison_basse_pct?: number | null
  prix_saison_haute_pct?: number | null
}

/**
 * Met à jour la stratégie tarifaire d'un logement (prix par plateforme +
 * multiplicateurs saison). Ownership vérifié par user_id.
 *
 * Valide :
 *  - Prix : numérique positif ou null (= "non défini, j'utilise pas
 *    cette plateforme")
 *  - Pourcentages : entiers entre 30 et 200 (-70% à +100% du prix base)
 */
export async function updateLogementPricing(
  id: string,
  strategy: PricingStrategy,
): Promise<{ error?: string }> {
  const profile = await getProfile()
  if (!profile) return { error: 'Non authentifié.' }

  const clean: Record<string, number | null | string> = {
    prix_strategie_updated_at: new Date().toISOString(),
  }

  const priceFields = ['prix_airbnb_nuit', 'prix_booking_nuit', 'prix_direct_nuit'] as const
  for (const f of priceFields) {
    const v = strategy[f]
    if (v === null || v === undefined || v === ('' as unknown)) {
      clean[f] = null
    } else {
      const n = Number(v)
      if (!Number.isFinite(n) || n < 0 || n > 10000) {
        return { error: `${f} : valeur invalide (doit être entre 0 et 10 000 €).` }
      }
      clean[f] = Math.round(n * 100) / 100
    }
  }

  const pctFields = ['prix_saison_basse_pct', 'prix_saison_haute_pct'] as const
  for (const f of pctFields) {
    const v = strategy[f]
    if (v === null || v === undefined) continue
    const n = Number(v)
    if (!Number.isInteger(n) || n < 30 || n > 200) {
      return { error: `${f} : valeur invalide (doit être entre 30 et 200 %).` }
    }
    clean[f] = n
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('logements')
    .update(clean)
    .eq('id', id)
    .eq('user_id', profile.userId)

  if (error) return { error: error.message }
  revalidatePath('/dashboard/calculateurs')
  revalidatePath('/dashboard/logements')
  await invalidateDashboardPrefill(profile.userId)
  return {}
}
