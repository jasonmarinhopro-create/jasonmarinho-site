import 'server-only'
// Offre des pros (06/12/2026) côté app : création d'une fiche depuis l'espace
// (« Créer ma fiche », compte déjà connecté) avec les mêmes règles que
// l'inscription du site (scripts/lib/pro-offre.cjs) : prénom, nom, téléphone et
// SIRET obligatoires, un SIRET = un compte, un téléphone = un compte (registre
// pro_identifiants, tous métiers), SIRET contrôlé auprès de l'INSEE, formule
// Fondateur (tant qu'il reste des places) ou Gratuit.
import { getServiceClient } from '@/lib/supabase/service'
import { logger } from '@/lib/logger'
import { normaliserTelephone, nettoyerSiret, siretCleValide, verifierSiret, MESSAGES_SIRET } from './identite'
import { FOUNDER_QUOTA, founderSeatFilter } from './founder-seats'
import { METIERS, type ProKind } from './metiers'
import { PAGE_ABONNEMENT } from '@/lib/stripe/page-paiement'

const log = logger('pros/offre-serveur')

// Mêmes textes que scripts/lib/pro-offre.cjs (vérifié par offre-serveur.test.ts)
export const MESSAGES_IDENTITE = {
  prenom: 'Indique ton prénom.',
  nom: 'Indique ton nom.',
  telephone: 'Ce numéro de téléphone n’est pas valable. Exemple : 06 12 34 56 78.',
  telephonePris: 'Ce numéro de téléphone est déjà utilisé par un autre compte. Un numéro ne peut servir qu’à un seul compte : connecte-toi sur app.guidhote.fr si c’est le tien.',
  siretPris: 'Ce SIRET est déjà utilisé par un autre compte. Un SIRET ne peut servir qu’à un seul compte : connecte-toi sur app.guidhote.fr si c’est le tien.',
} as const

export type Formule = 'fondateur' | 'gratuit'
export interface IdentiteSaisie { prenom: string; nom: string; telephone: string; siret: string }
export interface IdentiteVerifiee {
  prenom: string; nom: string; telephone: string; telephoneE164: string; siret: string
  siretInfos: Record<string, unknown>; offreUtilisee: string | null
}
type Champ = 'prenom' | 'nom' | 'telephone' | 'siret' | 'formule' | null

/** Le numéro est-il libre pour ce compte ? (personne, déjà le sien, ou fiche disparue) */
export async function identifiantLibre(type: 'siret' | 'telephone', valeur: string, userId: string): Promise<{ libre: boolean; offre: string | null }> {
  const db = getServiceClient()
  const { data, error } = await db.from('pro_identifiants').select('user_id, fiche_kind, fiche_id, offre_utilisee_at').eq('type', type).eq('valeur', valeur).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return { libre: true, offre: null }
  const offre = (data.offre_utilisee_at as string | null) ?? null
  if (data.user_id === userId) return { libre: true, offre }
  const kind = data.fiche_kind as ProKind | null
  if (!kind || !data.fiche_id || !METIERS[kind]) return { libre: !data.user_id, offre }
  const { data: f, error: fErr } = await db.from(METIERS[kind].table).select('id, user_id').eq('id', data.fiche_id as string).maybeSingle()
  if (fErr) throw new Error(fErr.message)
  if (!f) return { libre: !data.user_id, offre }
  return { libre: f.user_id === userId, offre }
}

/** Contrôle complet avant toute création (fiche, paiement). */
export async function verifierIdentiteServeur(kind: ProKind, saisie: IdentiteSaisie, userId: string): Promise<{ ok: true; identite: IdentiteVerifiee } | { ok: false; champ: Champ; error: string }> {
  const prenom = String(saisie.prenom || '').trim().slice(0, 60)
  const nom = String(saisie.nom || '').trim().slice(0, 80)
  const telephone = String(saisie.telephone || '').trim().slice(0, 30)
  if (!prenom) return { ok: false, champ: 'prenom', error: MESSAGES_IDENTITE.prenom }
  if (!nom) return { ok: false, champ: 'nom', error: MESSAGES_IDENTITE.nom }
  const telephoneE164 = normaliserTelephone(telephone)
  if (!telephoneE164) return { ok: false, champ: 'telephone', error: MESSAGES_IDENTITE.telephone }
  const siret = nettoyerSiret(saisie.siret)
  if (!siret) return { ok: false, champ: 'siret', error: MESSAGES_SIRET.format }
  if (!siretCleValide(siret)) return { ok: false, champ: 'siret', error: MESSAGES_SIRET.cle }
  let tel, sir
  try {
    tel = await identifiantLibre('telephone', telephoneE164, userId)
    sir = await identifiantLibre('siret', siret, userId)
  } catch (e) {
    log.error('registre', { err: e instanceof Error ? e.message : String(e) })
    return { ok: false, champ: null, error: 'Service indisponible, réessaie dans un instant.' }
  }
  if (!tel.libre) return { ok: false, champ: 'telephone', error: MESSAGES_IDENTITE.telephonePris }
  if (!sir.libre) return { ok: false, champ: 'siret', error: MESSAGES_IDENTITE.siretPris }
  const v = await verifierSiret(kind, siret, { prenom, nom }, process.env.INSEE_API_KEY)
  if (!v.ok) return { ok: false, champ: v.refus === 'nom' ? 'nom' : 'siret', error: MESSAGES_SIRET[v.refus] }
  const offreUtilisee = [tel.offre, sir.offre].filter(Boolean).sort()[0] ?? null
  return { ok: true, identite: { prenom, nom, telephone, telephoneE164, siret, siretInfos: { ...v.infos, activiteCoherente: v.activiteCoherente, aRevoir: v.aRevoir }, offreUtilisee } }
}

export function colonnesIdentite(i: IdentiteVerifiee): Record<string, unknown> {
  return {
    prenom: i.prenom, nom: i.nom, telephone: i.telephone, telephone_e164: i.telephoneE164,
    siret: i.siret, siret_verifie_at: new Date().toISOString(), siret_infos: i.siretInfos,
    ...(i.offreUtilisee ? { demande_offerte_at: i.offreUtilisee } : {}),
  }
}

/** Places Fondateur prises (une inscription non payée garde la sienne 7 jours) */
export async function placesFondateurPrises(kind: ProKind): Promise<number | null> {
  const { count, error } = await getServiceClient().from(METIERS[kind].table).select('id', { count: 'exact', head: true }).eq('tier', 'fondateur').or(founderSeatFilter())
  if (error) { log.error('places', { err: error.message }); return null }
  return count ?? 0
}
export const fondateurDisponible = (prises: number | null) => prises !== null && prises < FOUNDER_QUOTA

const slugBase = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

/** Colonnes de la formule : Gratuit = en ligne tout de suite (visible une fois complète), sans téléphone public */
export async function colonnesFormule(kind: ProKind, formule: Formule, nomAffiche: string, ville: string): Promise<Record<string, unknown>> {
  if (formule === 'fondateur') return { tier: 'fondateur', status: 'pending_payment' }
  const base = slugBase(`${nomAffiche}-${ville}`) || 'pro'
  const { data } = await getServiceClient().from(METIERS[kind].table).select('id').eq('slug', base).limit(1)
  const slug = data?.length ? `${base}-${Math.random().toString(16).slice(2, 8)}` : base
  return { tier: 'gratuit', status: 'active', is_public: true, slug, validated_at: new Date().toISOString(), telephone_public: false }
}

/**
 * Inscrit SIRET et téléphone au registre au nom de la fiche. Deux créations
 * simultanées avec le même numéro : une seule passe, l'autre doit tout annuler.
 */
export async function reserverIdentifiants(kind: ProKind, ficheId: string, userId: string, i: IdentiteVerifiee): Promise<{ ok: true } | { ok: false; champ: 'siret' | 'telephone' }> {
  for (const [type, valeur] of [['siret', i.siret], ['telephone', i.telephoneE164]] as const) {
    const r = await reserverIdentifiant(kind, ficheId, userId, type, valeur)
    if (!r.ok) return r
  }
  return { ok: true }
}

/** Un numéro au registre au nom de la fiche (refus s'il appartient à un autre compte). */
export async function reserverIdentifiant(kind: ProKind, ficheId: string, userId: string, type: 'siret' | 'telephone', valeur: string): Promise<{ ok: true } | { ok: false; champ: 'siret' | 'telephone' }> {
  const db = getServiceClient()
  const { error } = await db.from('pro_identifiants').upsert({ type, valeur, user_id: userId, fiche_kind: kind, fiche_id: ficheId }, { onConflict: 'type,valeur', ignoreDuplicates: true })
  if (error) return { ok: false, champ: type }
  const { data } = await db.from('pro_identifiants').select('user_id, fiche_kind, fiche_id').eq('type', type).eq('valeur', valeur).maybeSingle()
  if (!data) return { ok: false, champ: type }
  if (data.fiche_id === ficheId || data.user_id === userId) return { ok: true }
  const libre = await identifiantLibre(type, valeur, userId).catch(() => ({ libre: false }))
  if (!libre.libre) return { ok: false, champ: type }
  const q = db.from('pro_identifiants').update({ user_id: userId, fiche_kind: kind, fiche_id: ficheId }).eq('type', type).eq('valeur', valeur)
  const { data: maj } = await (data.fiche_id ? q.eq('fiche_id', data.fiche_id as string) : q.is('fiche_id', null)).select('valeur')
  if (!maj?.length) return { ok: false, champ: type }
  return { ok: true }
}

export async function libererIdentifiants(kind: ProKind, ficheId: string): Promise<void> {
  await getServiceClient().from('pro_identifiants').delete().eq('fiche_kind', kind).eq('fiche_id', ficheId).is('offre_utilisee_at', null)
}

export const messageChamp = (champ: 'siret' | 'telephone') => champ === 'siret' ? MESSAGES_IDENTITE.siretPris : MESSAGES_IDENTITE.telephonePris

/**
 * Création d'une fiche depuis l'espace : identité vérifiée, formule, fiche,
 * registre, puis paiement (Fondateur) ou arrivée dans Ma fiche (Gratuit).
 * `row` : les colonnes du métier (sans palier, statut ni identité) ;
 * `rowMinimal` : repli si une colonne récente manque encore en base.
 */
export async function creerFicheAvecOffre(o: {
  kind: ProKind; user: { id: string; email?: string | null }
  row: Record<string, unknown>; rowMinimal?: Record<string, unknown>
  saisie: IdentiteSaisie; formule: unknown; nomAffiche: string; ville: string
  /** Code de parrainage saisi dans le formulaire (07/12/2026) : prioritaire sur le cookie du lien */
  parrain?: unknown
}): Promise<{ checkoutUrl?: string; redirect?: string; error?: string; champ?: Champ }> {
  const { stripe } = await import('@/lib/stripe/client')
  const { checkoutCustomer } = await import('@/lib/stripe/customer')
  const { revalidateTag } = await import('next/cache')
  const m = METIERS[o.kind]
  const formule: Formule | null = o.formule === 'gratuit' ? 'gratuit' : o.formule === 'fondateur' ? 'fondateur' : null
  if (!formule) return { error: 'Choisis ta formule : Fondateur ou Gratuit.', champ: 'formule' }

  // Fiche déjà enregistrée à cet e-mail mais détachée de son compte : on la rattache, jamais de doublon
  const { ficheSansCompte } = await import('@/lib/pros/fiche-sans-compte')
  if (await ficheSansCompte(o.kind, o.user.email)) {
    return { error: 'Une fiche existe déjà à ton adresse e-mail. Jason la rattache à ton compte : écris à contact@guidhote.fr.' }
  }

  const v = await verifierIdentiteServeur(o.kind, o.saisie, o.user.id)
  if (!v.ok) return { error: v.error, champ: v.champ }

  const priceId = process.env[m.stripeFounder] || ''
  if (formule === 'fondateur') {
    if (!priceId) { log.error('prix Fondateur manquant', { kind: o.kind }); return { error: 'Paiement indisponible pour le moment. Écris à contact@guidhote.fr.' } }
    if (!fondateurDisponible(await placesFondateurPrises(o.kind))) {
      return { error: 'Les 20 places Fondateur viennent d’être prises. Tu peux créer ta fiche gratuitement : ta première demande d’hôte est offerte.', champ: 'formule' }
    }
  }

  const db = getServiceClient()
  const commun = { user_id: o.user.id, email: o.user.email, ...colonnesIdentite(v.identite), ...await colonnesFormule(o.kind, formule, o.nomAffiche, o.ville) }
  let { data: inserted, error } = await db.from(m.table).insert({ ...o.row, ...commun }).select('id').single()
  if (error && o.rowMinimal && error.code !== '23505') ({ data: inserted, error } = await db.from(m.table).insert({ ...o.rowMinimal, ...commun }).select('id').single())
  if (error || !inserted) {
    if (error?.code === '23505') {
      const tel = /tel/.test(`${error.message} ${error.details ?? ''}`)
      return { error: tel ? MESSAGES_IDENTITE.telephonePris : MESSAGES_IDENTITE.siretPris, champ: tel ? 'telephone' : 'siret' }
    }
    log.error('enregistrement de la fiche', { kind: o.kind, err: error?.message })
    return { error: 'Erreur lors de l’enregistrement. Réessaie.' }
  }
  const ficheId = inserted.id as string
  const annuler = async () => { await libererIdentifiants(o.kind, ficheId); await db.from(m.table).delete().eq('id', ficheId) }

  const res = await reserverIdentifiants(o.kind, ficheId, o.user.id, v.identite)
  if (!res.ok) { await annuler(); return { error: messageChamp(res.champ), champ: res.champ } }
  // Nouvel espace dans le menu du compte sans attendre la fin du cache (15 min)
  revalidateTag(`spaces:${o.user.id}`)

  // Parrainage (06/12/2026) : code saisi dans le formulaire (07/12/2026), sinon arrivé par le lien d'un pro (/parrainage/<code>, cookie de 30 jours)
  try {
    const { cookies } = await import('next/headers')
    const saisi = String(o.parrain ?? '').trim().toLowerCase()
    const code = /^[a-z0-9]{6,12}$/.test(saisi) ? saisi : cookies().get('jm_parrain')?.value
    if (code) {
      const { enregistrerFilleul } = await import('@/lib/parrainage/serveur')
      await enregistrerFilleul(code, o.kind, ficheId)
    }
  } catch (e) { log.error('parrainage', { err: e instanceof Error ? e.message : String(e) }) }

  if (formule === 'gratuit') return { redirect: `${m.espace}?bienvenue=1&gratuit=1` }

  const meta = { [m.idColumn]: ficheId, tier: 'fondateur', user_id: o.user.id }
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      ...PAGE_ABONNEMENT,
      ...(await checkoutCustomer({ email: o.user.email ?? undefined, userId: o.user.id })),
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `https://app.guidhote.fr${m.espace}?paid=1`,
      cancel_url: `https://app.guidhote.fr${m.espace}?canceled=1`,
      locale: 'fr',
      allow_promotion_codes: true,
      metadata: meta,
      subscription_data: { metadata: meta },
    })
    if (!session.url) { await annuler(); return { error: 'Stripe n’a pas renvoyé de page de paiement. Réessaie.' } }
    return { checkoutUrl: session.url }
  } catch (e) {
    log.error('session Stripe', { err: e instanceof Error ? e.message : String(e) })
    await annuler()
    return { error: 'Impossible d’ouvrir le paiement Stripe. Réessaie ou écris à contact@guidhote.fr.' }
  }
}
