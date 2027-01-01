'use server'

import { getServiceClient as adminClient } from '@/lib/supabase/service'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { dispatchPost, refreshPostStats as refreshPostStatsInternal, refreshAllStats as refreshAllStatsInternal } from '@/lib/social/dispatch'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié.')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') throw new Error('Non autorisé.')
  return user
}

const MAX_IMAGE_BYTES = 8 * 1024 * 1024
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp']

export async function uploadSocialMedia(formData: FormData): Promise<{ ok: boolean; url?: string; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Non authentifié.' }
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'admin') return { ok: false, error: 'Non autorisé.' }

  const file = formData.get('file')
  if (!(file instanceof File)) return { ok: false, error: 'Fichier invalide' }
  if (file.size === 0) return { ok: false, error: 'Fichier vide' }
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: 'Image trop lourde (max 8 Mo)' }
  if (!ALLOWED_MIMES.includes(file.type)) return { ok: false, error: 'Format non supporté (JPEG, PNG ou WebP)' }

  const ext = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp'
  const path = `${user.id}/${crypto.randomUUID()}.${ext}`

  const { error: upErr } = await supabase.storage
    .from('social-post-media')
    .upload(path, file, { contentType: file.type, cacheControl: '31536000' })
  if (upErr) return { ok: false, error: upErr.message }

  const { data: urlData } = supabase.storage.from('social-post-media').getPublicUrl(path)
  return { ok: true, url: urlData.publicUrl }
}

export async function createSocialPost(input: {
  body: string
  mediaUrls: string[]
  platforms: string[]
  bodyOverrides?: Record<string, string> // platform -> texte spécifique (sinon body partagé)
  scheduledAt: string | null // ISO, null = publier maintenant
}): Promise<{ success?: boolean; error?: string }> {
  try {
    const user = await requireAdmin()
    if (!input.body.trim() && input.mediaUrls.length === 0) return { error: 'Le post est vide.' }
    if (input.platforms.length === 0) return { error: 'Sélectionne au moins un réseau.' }
    if (input.platforms.includes('instagram') && input.mediaUrls.length === 0) {
      return { error: 'Instagram exige au moins une image.' }
    }
    if (input.mediaUrls.length > 10) {
      return { error: 'Maximum 10 images (limite du carrousel Instagram).' }
    }
    // LinkedIn affiche plusieurs images en mosaïque rognée : un carrousel y part en PDF, par la file automatique
    if (input.platforms.includes('linkedin') && input.mediaUrls.length > 1) return { error: 'LinkedIn : une seule image par publication (plusieurs images sont rognées).' }

    const db = adminClient()
    const isScheduled = !!input.scheduledAt
    const { data: post, error: insertErr } = await db.from('social_posts').insert({
      created_by: user.id,
      body: input.body,
      media_urls: input.mediaUrls,
      platforms: input.platforms,
      scheduled_at: input.scheduledAt,
      status: isScheduled ? 'scheduled' : 'publishing',
    }).select('id').single()

    if (insertErr || !post) return { error: insertErr?.message ?? 'Échec de la création du post.' }

    await db.from('social_post_targets').insert(
      input.platforms.map(platform => ({
        post_id: post.id,
        platform,
        status: 'pending',
        body_override: input.bodyOverrides?.[platform]?.trim() || null,
      })),
    )

    if (!isScheduled) {
      await dispatchPost(post.id)
    }

    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

export async function updateSocialPost(postId: string, input: {
  body: string
  mediaUrls: string[]
  platforms: string[]
  bodyOverrides?: Record<string, string>
  scheduledAt: string | null // ISO, null = publier maintenant
}): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    if (!input.body.trim() && input.mediaUrls.length === 0) return { error: 'Le post est vide.' }
    if (input.platforms.length === 0) return { error: 'Sélectionne au moins un réseau.' }
    if (input.platforms.includes('instagram') && input.mediaUrls.length === 0) {
      return { error: 'Instagram exige au moins une image.' }
    }
    if (input.mediaUrls.length > 10) {
      return { error: 'Maximum 10 images (limite du carrousel Instagram).' }
    }

    const db = adminClient()
    const { data: existing } = await db.from('social_posts').select('status, media_urls').eq('id', postId).maybeSingle()
    if (!existing) return { error: 'Publication introuvable.' }
    if (existing.status !== 'scheduled') return { error: 'Seules les publications encore programmées peuvent être modifiées.' }
    // En attente d'un nouvel essai sur un réseau, déjà en ligne sur un autre : tout recréer ferait un doublon
    const { count: enLigne } = await db.from('social_post_targets').select('id', { count: 'exact', head: true }).eq('post_id', postId).eq('status', 'published')
    if (enLigne) return { error: 'Cette publication est déjà en ligne sur un réseau : elle ne peut plus être modifiée.' }

    const isScheduled = !!input.scheduledAt
    const { error: updateErr } = await db.from('social_posts').update({
      body: input.body,
      media_urls: input.mediaUrls,
      platforms: input.platforms,
      scheduled_at: input.scheduledAt,
      status: isScheduled ? 'scheduled' : 'publishing',
      updated_at: new Date().toISOString(),
    }).eq('id', postId)
    if (updateErr) return { error: updateErr.message }

    // Les stories (facebook_story, instagram_story) gardent leur visuel : seules
    // les cibles des réseaux choisis dans le formulaire sont recréées
    // Images inchangées : chaque réseau garde ses visuels (PDF LinkedIn, carrés Facebook) et son premier commentaire
    const { data: avant } = await db.from('social_post_targets').select('platform, media_override, options').eq('post_id', postId)
    const memesImages = JSON.stringify(existing.media_urls ?? []) === JSON.stringify(input.mediaUrls)
    await db.from('social_post_targets').delete().eq('post_id', postId).not('platform', 'like', '%_story')
    await db.from('social_post_targets').insert(
      input.platforms.map(platform => ({
        post_id: postId,
        platform,
        status: 'pending',
        body_override: input.bodyOverrides?.[platform]?.trim() || null,
        media_override: memesImages ? avant?.find(a => a.platform === platform)?.media_override ?? null : null,
        options: avant?.find(a => a.platform === platform)?.options ?? null,
      })),
    )

    if (!isScheduled) {
      await dispatchPost(postId)
    }

    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

export async function retrySocialPost(postId: string): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    await dispatchPost(postId, { manuel: true })
    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

// Correction manuelle pour le cas rare où une publication a réellement
// réussi côté Meta (confirmé à l'œil par l'admin sur le réseau) mais dont
// l'écriture du statut en base ne s'est jamais terminée — laissant la
// cible bloquée en "pending" indéfiniment (ex : timeout de la fonction
// Vercel pile entre l'appel Meta réussi et l'écriture Supabase). Ne
// republie rien, corrige juste le statut affiché.
export async function markTargetPublished(targetId: string, publishedAtIso?: string): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    const db = adminClient()
    const { data: target } = await db.from('social_post_targets').select('post_id').eq('id', targetId).maybeSingle()
    if (!target) return { error: 'Cible introuvable.' }

    const { error } = await db.from('social_post_targets').update({
      status: 'published',
      published_at: publishedAtIso ?? new Date().toISOString(),
      error: null,
    }).eq('id', targetId)
    if (error) return { error: error.message }

    const { data: targets } = await db.from('social_post_targets').select('status').eq('post_id', target.post_id)
    const allPublished = (targets ?? []).every(t => t.status === 'published')
    const anyFailed = (targets ?? []).some(t => t.status === 'failed')
    const finalStatus = allPublished ? 'done' : anyFailed ? 'partial' : 'publishing'
    await db.from('social_posts').update({ status: finalStatus }).eq('id', target.post_id)

    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

// Correction manuelle inverse : une cible marquée "published" en base alors
// qu'elle n'a en réalité rien publié côté Meta (constaté à l'œil par
// l'admin — ex : media_publish a répondu succès sans que le post apparaisse
// réellement, cas rare mais déjà observé). dispatchPost() ignore les cibles
// déjà "published" pour éviter les doublons, donc "Réessayer" ne les
// retente jamais tant qu'elles restent dans ce faux état — on les repasse
// en "failed" pour rendre cette cible retentable normalement.
export async function markTargetFailed(targetId: string): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    const db = adminClient()
    const { data: target } = await db.from('social_post_targets').select('post_id').eq('id', targetId).maybeSingle()
    if (!target) return { error: 'Cible introuvable.' }

    const { error } = await db.from('social_post_targets').update({
      status: 'failed',
      external_post_id: null,
      published_at: null,
      pending_media_id: null,
      error: "Marqué manuellement comme non publié en réalité (corrigé par l'admin)",
    }).eq('id', targetId)
    if (error) return { error: error.message }

    const { data: targets } = await db.from('social_post_targets').select('status').eq('post_id', target.post_id)
    const allPublished = (targets ?? []).every(t => t.status === 'published')
    const anyFailed = (targets ?? []).some(t => t.status === 'failed')
    const finalStatus = allPublished ? 'done' : anyFailed ? 'partial' : 'publishing'
    await db.from('social_posts').update({ status: finalStatus }).eq('id', target.post_id)

    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

export async function disconnectSocialAccount(accountId: string): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    const db = adminClient()
    const { error } = await db.from('social_accounts').update({ status: 'revoked' }).eq('id', accountId)
    if (error) return { error: error.message }
    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

export async function refreshPostStats(postId: string): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    await refreshPostStatsInternal(postId)
    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

export async function refreshAllStats(): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    await refreshAllStatsInternal()
    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

// Supprime une publication encore programmée (rien n'est parti chez Meta).
// Sert surtout à annuler un post du community manager avant son départ.
export async function deleteScheduledPost(postId: string): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    const db = adminClient()
    const { data: post } = await db.from('social_posts').select('id, status').eq('id', postId).maybeSingle()
    if (!post) return { error: 'Publication introuvable.' }
    if (post.status !== 'scheduled') return { error: 'Seule une publication encore programmée peut être supprimée.' }
    const { data: targets } = await db.from('social_post_targets').select('status').eq('post_id', postId)
    if ((targets ?? []).some(t => t.status === 'published')) return { error: 'Déjà publiée sur un réseau : rien supprimé.' }
    await db.from('social_post_targets').delete().eq('post_id', postId)
    const { error } = await db.from('social_posts').delete().eq('id', postId).eq('status', 'scheduled')
    if (error) return { error: error.message }
    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}


export async function setSocialCadence(input: { weekdays: number[]; timeOfDay: string }): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    if (input.weekdays.length === 0) return { error: 'Sélectionne au moins un jour.' }
    if (!/^\d{2}:\d{2}$/.test(input.timeOfDay)) return { error: 'Heure invalide.' }

    const db = adminClient()
    const { data: existing } = await db.from('social_cadence').select('id').limit(1).maybeSingle()
    if (existing) {
      await db.from('social_cadence').update({
        weekdays: input.weekdays,
        time_of_day: input.timeOfDay,
        updated_at: new Date().toISOString(),
      }).eq('id', existing.id)
    } else {
      await db.from('social_cadence').insert({ weekdays: input.weekdays, time_of_day: input.timeOfDay })
    }
    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}

/**
 * « C'est vu » sur une publication en échec trop ancienne pour être relancée
 * (22/12/2026, Jason) : les cibles en échec sont retirées, le reste du post
 * (réseaux publiés) est gardé. Sans aucune cible publiée, le post est supprimé.
 */
export async function dismissFailedTargets(postId: string): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireAdmin()
    const db = adminClient()
    const { error } = await db.from('social_post_targets').delete().eq('post_id', postId).eq('status', 'failed')
    if (error) return { error: error.message }
    const { data: rest } = await db.from('social_post_targets').select('status').eq('post_id', postId)
    if (!rest?.length) await db.from('social_posts').delete().eq('id', postId).in('status', ['failed', 'partial'])
    else if (rest.every(t => t.status === 'published')) await db.from('social_posts').update({ status: 'done' }).eq('id', postId)
    revalidatePath('/dashboard/admin/social')
    return { success: true }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erreur inattendue.' }
  }
}
