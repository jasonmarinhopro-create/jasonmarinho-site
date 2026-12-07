'use server'

import { revalidateTag } from 'next/cache'
import { getServiceClient } from '@/lib/supabase/service'
import { createClient } from '@/lib/supabase/server'
import { logger } from '@/lib/logger'
import { normSiteUrl, siteUrlOk, SITE_URL_ERROR } from '@/lib/pros/site-url'
import { readMetier, readOptions, normalizeVideoUrl } from '@/lib/pros/visuel'
import { creerFicheAvecOffre } from '@/lib/pros/offre-serveur'
import { instaHandle } from '@/lib/pros/reseaux'

const log = logger('creer-fiche-photographe/actions')

export interface PhotographerSignupPayload {
  fullName: string
  ville: string
  zoneCouverte: string
  portfolioUrl: string
  instagramHandle: string
  telephone: string
  specialite: string
  tarifMin: number | null
  tarifMax: number | null
  bio: string
  metier?: string
  options?: string[]
  videoUrl?: string
  /** Offre des pros (06/12/2026) : identité vérifiée et formule */
  prenom?: string
  nom?: string
  siret?: string
  formule?: string
  /** Code de parrainage saisi (facultatif) */
  parrain?: string
}

/**
 * Crée la fiche photographe pour l'utilisateur authentifié (compte déjà
 * existant côté Supabase Auth) et démarre un Stripe Checkout. Variante
 * dashboard du flow public /api/photographer/signup : pas de création de
 * compte (et donc pas de password à saisir), pas d'email à confirmer.
 * Le webhook customer.subscription.created active la fiche au retour Stripe.
 */
export async function submitPhotographerSignup(
  payload: PhotographerSignupPayload,
): Promise<{ checkoutUrl?: string; redirect?: string; error?: string; champ?: string | null }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }

  const fullName = (String(payload.fullName || '').trim() || `${String(payload.prenom || '').trim()} ${String(payload.nom || '').trim()}`.trim()).slice(0, 100)
  const ville = String(payload.ville || '').trim().slice(0, 80)
  const portfolioUrl = normSiteUrl(payload.portfolioUrl)
  if (!fullName || !ville || !portfolioUrl) {
    return { error: 'Nom, ville et portfolio sont obligatoires.' }
  }
  if (!siteUrlOk(portfolioUrl)) {
    return { error: `Ton site ou ton portfolio : ${SITE_URL_ERROR}.` }
  }

  const video = normalizeVideoUrl(payload.videoUrl)
  if (video.error) return { error: video.error }
  const visuel = { metier: readMetier(payload.metier), options: readOptions(payload.options), video_url: video.url }

  const admin = getServiceClient()

  // Une fiche existe déjà (payée ou en attente de paiement) : pas de doublon,
  // le paiement se reprend depuis Ma fiche (« Finaliser mon paiement »).
  const { data: existing } = await admin
    .from('photographers')
    .select('id, status, stripe_subscription_id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (existing) {
    return { error: existing.status === 'pending_payment' || existing.status === 'approved_pending_payment'
      ? 'Ta fiche est déjà enregistrée : finalise le paiement depuis Ma fiche.'
      : 'Une fiche est déjà rattachée à ce compte.' }
  }

  // Offre des pros (06/12/2026) : Fondateur ou Gratuit, identité vérifiée (lib/pros/offre-serveur.ts)
  const row = {
    full_name: fullName,
    ville,
    zone_couverte: String(payload.zoneCouverte || '').trim().slice(0, 200) || null,
    portfolio_url: portfolioUrl,
    instagram_handle: instaHandle(payload.instagramHandle) || null,
    specialite: String(payload.specialite || '').trim().slice(0, 100) || null,
    tarif_min: payload.tarifMin ?? null,
    tarif_max: payload.tarifMax ?? null,
    bio: String(payload.bio || '').trim().slice(0, 600) || null,
  }
  return creerFicheAvecOffre({
    kind: 'photographer', user: { id: user.id, email: user.email },
    row: { ...row, ...visuel }, rowMinimal: row,
    saisie: { prenom: payload.prenom ?? '', nom: payload.nom ?? '', telephone: payload.telephone, siret: payload.siret ?? '' },
    formule: payload.formule, parrain: payload.parrain, nomAffiche: fullName, ville,
  })
}
