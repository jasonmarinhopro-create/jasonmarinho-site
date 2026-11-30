import { getServiceClient } from '@/lib/supabase/service'
import { cache } from 'react'
import { unstable_cache, revalidateTag } from 'next/cache'
import { getAuthIdentity } from '@/lib/supabase/auth-user'

const ADMIN_EMAIL = 'djason.marinho@gmail.com'
const PROFILE_CACHE_TTL_SECONDS = 1800 // 30 min ; invalidé par tag à chaque mutation (jamais périmé côté utilisateur). Allongé (ex-300) pour espacer les revalidations qui partaient en rafale et saturaient le CPU Supabase Free (timeouts).

/** Tag pour le cache profil d'un utilisateur, utilisé pour l'invalidation. */
export function profileCacheTag(userId: string) {
  return `user-profile-${userId}`
}

/**
 * Invalide le cache profil après une mutation (changement de nom, plan,
 * abonnement, statut Driing, contributeur, IBAN…). À appeler depuis les
 * server actions et webhook handlers qui modifient `profiles`.
 */
export function invalidateProfileCache(userId: string) {
  revalidateTag(profileCacheTag(userId))
}

// Lookup direct profil par userId, service role pour pouvoir s'exécuter
// hors contexte de requête (unstable_cache n'a pas accès aux cookies).
async function fetchProfileData(userId: string) {
  const supabase = getServiceClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, role, plan, driing_status, stripe_subscription_id, stripe_subscription_status, stripe_customer_id, stripe_onboarding_complete, is_contributor, last_seen_actualites_at, last_seen_nouveautes_at, onboarding_step, onboarding_completed_at, onboarding_dismissed, onboarding_pinned_track, onboarding_completed_steps, chez_nous_onboarded_at, autres_revenus_pro, masquer_annonces_formations')
    .eq('id', userId)
    .maybeSingle()
  // 16/11/2026 : une erreur (base lente) renvoyait null, gardé 5 minutes en
  // cache : profil « vide », donc panneau « Démarrer » rouvert à chaque
  // actualisation et 3 nouveautés à nouveau non lues. Une erreur n'est
  // plus gardée (exception), on sert la dernière lecture réussie.
  if (error) throw new Error(error.message)
  return data
}

type ProfileData = Awaited<ReturnType<typeof fetchProfileData>>
const lastGood = new Map<string, NonNullable<ProfileData>>()

// Wrapper unstable_cache : cache cross-requêtes, invalidation par tag
async function getCachedProfileData(userId: string): Promise<{ data: ProfileData; failed: boolean }> {
  try {
    const data = await unstable_cache(
      () => fetchProfileData(userId),
      ['user-profile-v2', userId],
      { tags: [profileCacheTag(userId)], revalidate: PROFILE_CACHE_TTL_SECONDS },
    )()
    if (data) lastGood.set(userId, data)
    return { data, failed: false }
  } catch {
    const prev = lastGood.get(userId) ?? null
    return { data: prev, failed: !prev }
  }
}

/**
 * Récupère le profil de l'utilisateur courant.
 * - `cache()` React : 1 seul appel par request (dedup layout + page)
 * - `unstable_cache` : cache cross-request basé sur userId + invalidé par tag
 *   (fini le re-fetch Supabase à chaque navigation pour des données quasi-statiques)
 */
export const getProfile = cache(async () => {
  // getAuthIdentity : dédupliqué par rendu (partagé avec spaces/activeProperty)
  const user = await getAuthIdentity()
  if (!user) return null

  const isAdmin = user.email === ADMIN_EMAIL
  const { data: profile, failed: profileUnavailable } = await getCachedProfileData(user.id)

  const isDriingMember = profile?.plan === 'driing' || profile?.driing_status === 'confirmed'
  const resolvedPlan = isAdmin ? 'driing' : (isDriingMember ? 'driing' : (profile?.plan ?? 'decouverte'))

  // role : prend la valeur DB (peut être 'photographer'/'cleaner' pour
  // les pros annuaire), sinon fallback isAdmin → 'admin', sinon 'user'.
  const dbRole = profile?.role as string | undefined
  const resolvedRole = (isAdmin ? 'admin' : (dbRole || 'user')) as 'user' | 'admin' | 'photographer' | 'cleaner'

  return {
    userId: user.id,
    full_name: profile?.full_name ?? (user.user_metadata?.full_name as string | undefined) ?? null,
    role: resolvedRole,
    driing_status: (profile?.driing_status ?? 'none') as 'none' | 'pending' | 'confirmed',
    plan: resolvedPlan as 'decouverte' | 'standard' | 'driing',
    stripe_subscription_id: profile?.stripe_subscription_id ?? null,
    stripe_subscription_status: profile?.stripe_subscription_status ?? null,
    stripe_customer_id: profile?.stripe_customer_id ?? null,
    stripe_onboarding_complete: !!profile?.stripe_onboarding_complete,
    is_contributor: (isAdmin ? true : (profile?.is_contributor ?? false)),
    last_seen_actualites_at: profile?.last_seen_actualites_at ?? null,
    last_seen_nouveautes_at: profile?.last_seen_nouveautes_at ?? null,
    onboarding_step: (profile?.onboarding_step ?? 0) as number,
    onboarding_completed_at: profile?.onboarding_completed_at ?? null,
    onboarding_dismissed: !!profile?.onboarding_dismissed,
    onboarding_pinned_track: (profile?.onboarding_pinned_track ?? 'demarrer') as string,
    onboarding_completed_steps: (profile?.onboarding_completed_steps ?? []) as string[],
    chez_nous_onboarded_at: profile?.chez_nous_onboarded_at ?? null,
    autres_revenus_pro: (profile?.autres_revenus_pro as number | null) ?? null,
    masquer_annonces_formations: !!profile?.masquer_annonces_formations,
    /** Profil illisible (base injoignable, aucune lecture réussie) : valeurs par défaut */
    profileUnavailable,
  }
})
