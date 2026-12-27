'use server'

import { supprimerToutesFactures } from '@/lib/finances/factures'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { fichesDuCompte, arreterFichesDuCompte } from '@/lib/pros/fiches-du-compte'
import { avertissementFiche } from '@/lib/pros/fiches-du-compte-regles'
import { triggerSiteRebuild } from '@/lib/pros/site-rebuild'
import { invalidateProfileCache } from '@/lib/queries/profile'
import { stripe } from '@/lib/stripe/client'
import { logger } from '@/lib/logger'
import { parsePaypalMe } from '@/lib/contracts/paypal'

const log = logger('profil/actions')

export async function saveProfileName(fullName: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Non authentifié.' }

  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      email: user.email ?? '',
      full_name: fullName.trim() || null,
      updated_at: new Date().toISOString(),
    })

  if (error) return { error: `Erreur: ${error.message}` }

  invalidateProfileCache(user.id)
  revalidatePath('/dashboard', 'layout')

  return {}
}

export async function saveIban(iban: string, bic: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Non authentifié.' }

  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      email: user.email ?? '',
      iban: iban || null,
      bic: bic || null,
      updated_at: new Date().toISOString(),
    })

  if (error) return { error: `Erreur: ${error.message}` }

  invalidateProfileCache(user.id)
  revalidatePath('/dashboard', 'layout')

  return {}
}

/** Lien PayPal.me (migration 187) : on garde le seul nom, vide pour retirer */
export async function savePaypal(input: string): Promise<{ error?: string; name?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }

  const raw = input.trim()
  const name = raw ? parsePaypalMe(raw) : null
  if (raw && !name) return { error: 'Lien PayPal.me non reconnu. Exemple : paypal.me/TonNom' }

  const { error } = await supabase
    .from('profiles')
    .update({ paypal_me: name, updated_at: new Date().toISOString() })
    .eq('id', user.id)
  if (error) return { error: /paypal_me/.test(error.message) ? 'Encore quelques minutes : la mise à jour de la base est en cours.' : `Erreur: ${error.message}` }

  invalidateProfileCache(user.id)
  revalidatePath('/dashboard/profil')
  return { name: name ?? '' }
}

export async function saveFacturation(entrepriseNumero: string, mentionTva: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Non authentifié.' }

  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      email: user.email ?? '',
      entreprise_numero: entrepriseNumero.trim() || null,
      mention_tva: mentionTva.trim() || null,
      updated_at: new Date().toISOString(),
    })

  if (error) return { error: `Erreur: ${error.message}` }

  invalidateProfileCache(user.id)
  revalidatePath('/dashboard', 'layout')

  return {}
}

export async function saveAdresse(adresse: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Non authentifié.' }

  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      email: user.email ?? '',
      adresse: adresse.trim() || null,
      updated_at: new Date().toISOString(),
    })

  if (error) return { error: `Erreur: ${error.message}` }

  invalidateProfileCache(user.id)
  revalidatePath('/dashboard', 'layout')

  return {}
}

// ─── Suppression de compte (RGPD article 17 + droit de rétractation L221-18) ───
//
// Flow :
// 1. Annule l'abonnement Stripe en cours si présent (immédiatement).
// 2. Supprime le user dans auth.users via service role.
// 3. Toutes les tables (profiles, logements, voyageurs, sejours, contracts,
//    user_facebook_posts, user_pinned_templates, etc.) cascade via leurs FK
//    ON DELETE CASCADE → nettoyage complet automatique côté DB.
// 4. La session courante devient invalide → le client est redirigé vers /auth/login.
// 06/12/2026 (solution B validée par Jason) : une fiche pro du compte s'arrête
// avec lui (abonnement annulé tout de suite, sans remboursement, fiche retirée
// de l'annuaire). Si l'arrêt échoue, le compte n'est pas supprimé.

/** Avertissements affichés avant la confirmation : une phrase par fiche pro du compte. */
export async function avertissementsSuppression(): Promise<{ fiches: string[] } | { error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }
  const fiches = await fichesDuCompte(getServiceClient(), user.id)
  if (!fiches) return { error: 'Impossible de vérifier tes fiches pour le moment, réessaie.' }
  return { fiches: fiches.filter(f => f.enLigne || (f.abonnementId && f.abonnementStatut !== 'canceled')).map(avertissementFiche) }
}

export async function deleteAccount(confirmation: string): Promise<{ error?: string }> {
  if (confirmation !== 'SUPPRIMER') {
    return { error: 'Confirmation invalide.' }
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }

  // Récupère le profil pour savoir s'il y a un abonnement Stripe à annuler
  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_subscription_id')
    .eq('id', user.id)
    .maybeSingle()

  // Annulation Stripe (best-effort : on continue même en cas d'erreur Stripe
  // pour ne pas bloquer la suppression du compte — c'est le droit du user)
  if (profile?.stripe_subscription_id) {
    try {
      await stripe.subscriptions.cancel(profile.stripe_subscription_id)
    } catch (err) {
      log.error('stripeCancelFailed', { err: String(err), userId: user.id })
    }
  }

  // Suppression du user via service role (cascade sur toutes les tables)
  const adminClient = getServiceClient()

  // Fiches pro : arrêtées avant le compte, jamais laissées en ligne sans propriétaire
  const fiches = await fichesDuCompte(adminClient, user.id)
  if (!fiches) return { error: 'Impossible de vérifier tes fiches pour le moment. Ton compte n’a pas été supprimé : réessaie.' }
  if (fiches.length) {
    const arret = await arreterFichesDuCompte(adminClient, fiches, id => stripe.subscriptions.cancel(id))
    if (!arret.ok) {
      log.error('arretFichesFailed', { userId: user.id, fiches: fiches.length })
      return { error: arret.error }
    }
    if (arret.retireesDuSite) await triggerSiteRebuild('suppression de compte').catch(() => {})
  }

  const { error: deleteErr } = await adminClient.auth.admin.deleteUser(user.id)
  if (deleteErr) {
    log.error('deleteUserFailed', { err: deleteErr.message, userId: user.id })
    return { error: `Erreur lors de la suppression : ${deleteErr.message}` }
  }

  // Factures gardées : les fichiers ne partent pas avec la base
  if (!(await supprimerToutesFactures(adminClient, user.id))) log.error('facturesRestantes', { userId: user.id })

  // Sign out côté client courant (cookies de session)
  await supabase.auth.signOut()

  return {}
}

export async function saveAutresRevenusPro(value: number | null): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Non authentifié" }

  // Validation : entre 0 et 10M €, ou null pour effacer
  if (value !== null) {
    if (!Number.isFinite(value) || value < 0 || value > 10_000_000) {
      return { error: "Montant invalide (0 à 10 000 000 €)" }
    }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ autres_revenus_pro: value })
    .eq("id", user.id)

  if (error) return { error: error.message }
  invalidateProfileCache(user.id)
  revalidatePath("/dashboard/profil")
  revalidatePath("/dashboard")
  revalidatePath("/dashboard/outils/impots")
  return {}
}


// ─── Liens plateformes globaux (Airbnb, Booking, Driing, etc.) ─────────

export type PlatformLinksInput = {
  inbox_airbnb_url?: string | null
  inbox_booking_url?: string | null
  inbox_vrbo_url?: string | null
  inbox_abritel_url?: string | null
  inbox_driing_url?: string | null
  inbox_gmb_url?: string | null
  custom_platform_links?: Array<{ label: string; url: string; color?: string }>
}

/**
 * Met à jour les liens plateformes (inbox/dashboard par plateforme +
 * liste libre). Validation URL côté serveur, sinon on remet null.
 */
export async function savePlatformLinks(input: PlatformLinksInput): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  // Helper : retourne l'URL nettoyée OU null si invalide / vide
  const cleanUrl = (raw: string | null | undefined): string | null => {
    if (!raw) return null
    const trimmed = raw.trim()
    if (trimmed.length === 0) return null
    try {
      const u = new URL(trimmed)
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
      return u.toString()
    } catch {
      return null
    }
  }

  // Valide la liste custom : on supprime entries invalides, garde max 20
  const customSafe = (input.custom_platform_links ?? [])
    .map(item => ({
      label: typeof item?.label === 'string' ? item.label.trim().slice(0, 40) : '',
      url: cleanUrl(item?.url),
      color: typeof item?.color === 'string' && /^#[0-9a-f]{3,8}$/i.test(item.color)
        ? item.color
        : undefined,
    }))
    .filter(item => item.label.length > 0 && item.url !== null)
    .slice(0, 20)

  const patch: Record<string, unknown> = {
    custom_platform_links: customSafe,
  }
  if (input.inbox_airbnb_url !== undefined)  patch.inbox_airbnb_url  = cleanUrl(input.inbox_airbnb_url)
  if (input.inbox_booking_url !== undefined) patch.inbox_booking_url = cleanUrl(input.inbox_booking_url)
  if (input.inbox_vrbo_url !== undefined)    patch.inbox_vrbo_url    = cleanUrl(input.inbox_vrbo_url)
  if (input.inbox_abritel_url !== undefined) patch.inbox_abritel_url = cleanUrl(input.inbox_abritel_url)
  if (input.inbox_driing_url !== undefined)  patch.inbox_driing_url  = cleanUrl(input.inbox_driing_url)
  if (input.inbox_gmb_url !== undefined)     patch.inbox_gmb_url     = cleanUrl(input.inbox_gmb_url)

  const { error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', user.id)

  if (error) return { error: error.message }
  invalidateProfileCache(user.id)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/profil')
  return {}
}

// ── Lettre « Le Check-in » (interrupteur de Mon compte, 11/10/2026) ──

export async function getNewsletterStatus(): Promise<{ status?: import('@/lib/newsletter/account').NewsletterStatus; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return { error: 'Non authentifié.' }
  const { loadNewsletterStatus } = await import('@/lib/newsletter/account')
  try {
    return { status: await loadNewsletterStatus(supabase, user.id, user.email.toLowerCase()) }
  } catch (e) {
    log.error('newsletterStatusFailed', { err: String(e) })
    return { error: 'Impossible de lire ton abonnement pour le moment.' }
  }
}

export async function setNewsletterSubscription(on: boolean): Promise<{ status?: import('@/lib/newsletter/account').NewsletterStatus; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return { error: 'Non authentifié.' }
  const { saveNewsletterChoice, loadNewsletterStatus } = await import('@/lib/newsletter/account')
  const email = user.email.toLowerCase()
  try {
    await saveNewsletterChoice(supabase, user.id, email, on)
    return { status: await loadNewsletterStatus(supabase, user.id, email) }
  } catch (e) {
    log.error('newsletterChoiceFailed', { err: String(e) })
    return { error: 'Ton choix n’a pas pu être enregistré. Réessaie dans un instant.' }
  }
}


// ─── Conditions générales de vente (10/11/2026) ─────────────────────────
// Jointes aux contrats au choix de l'hôte (assistant de contrat), figées dans
// contracts.details.cgv à l'envoi ; la signature du contrat vaut acceptation.
export async function saveCgv(texte: string): Promise<{ error?: string }> {
  const { cleanCgv, CGV_MAX } = await import('@/lib/contracts/details')
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }
  if (String(texte ?? '').length > CGV_MAX + 2000) return { error: `Texte trop long (${CGV_MAX.toLocaleString('fr-FR')} caractères au plus)` }
  const { error } = await supabase.from('profiles').update({ cgv: cleanCgv(texte) }).eq('id', user.id)
  if (error) {
    if (/cgv/.test(error.message)) return { error: 'Les CGV arrivent dans quelques minutes (mise à jour en cours). Réessaie un peu plus tard.' }
    return { error: error.message }
  }
  revalidatePath('/dashboard/profil')
  return {}
}
