// Exécute la publication d'un social_posts vers chacune de ses cibles.
// Appelé à la fois par l'action "Publier maintenant" (immédiat) et par
// le cron /api/cron/social-dispatch (posts programmés) — même chemin de
// code, pour ne jamais avoir deux logiques de publication qui divergent.

import { getServiceClient as serviceClient } from '@/lib/supabase/service'
import { decryptToken, encryptToken } from '@/lib/security/crypto'
import { publishToLinkedIn, refreshLinkedInToken, getLinkedInPostStats, isAccountFor, posteLiensLinkedIn, LinkedInEnvoiError } from '@/lib/social/linkedin'
export { isAccountFor }
import { replyToComment, publishToFacebook, publishToInstagram, publishFacebookStory, prepareInstagramStories, publishInstagramStory, getFacebookPostInsights, getInstagramMediaInsights, type PostInsights, InstagramMediaTimeoutError, InstagramPublishError, ecranEnSuspens, detailErreur, SANS_ID } from '@/lib/social/meta'
import { publishToThreads, refreshThreadsToken, getThreadsPostStats, ThreadsMediaTimeoutError } from '@/lib/social/threads'
import { sendToMakeYouTube, getYouTubeStats, isYouTubeId } from '@/lib/social/youtube'
import { logger } from '@/lib/logger'
import { isPostGone } from '@/lib/social/comment-rules'
import { prochainEssai, suiteCible } from '@/lib/social/reprise'

const log = logger('lib/social/dispatch')

/**
 * `manuel` : bouton « Réessayer ». Lui seul relance une cible en échec ; un
 * passage automatique ne reprend que ce qui attend encore (reprise.ts).
 */
export async function dispatchPost(postId: string, { manuel = false }: { manuel?: boolean } = {}): Promise<void> {
  const db = serviceClient()
  const { data: post } = await db.from('social_posts').select('*').eq('id', postId).maybeSingle()
  if (!post) return

  await db.from('social_posts').update({ status: 'publishing', updated_at: new Date().toISOString() }).eq('id', postId)

  const [{ data: targets }, { data: accounts }] = await Promise.all([
    db.from('social_post_targets').select('*').eq('post_id', postId),
    db.from('social_accounts').select('*').eq('status', 'active'),
  ])

  // En parallèle plutôt que séquentiel : Instagram peut prendre jusqu'à ~34s
  // rien que pour le traitement du média (waitForMediaReady) — l'enchaîner
  // après Facebook (même rapide) rapprochait dangereusement le total du
  // timeout de 60s de la fonction Vercel, provoquant des posts bloqués en
  // "pending" pile au milieu (Meta publie réellement, mais la fonction est
  // tuée avant l'écriture du statut en base). En parallèle, le temps total
  // est borné par le plus lent des deux au lieu de leur somme.
  // Instagram encore en train de traiter une vidéo : le post reste programmé
  // et repart au passage suivant sur le même conteneur (24/10/2026, Reels)
  let stillProcessing = 0
  const feedStatusAtStart = new Map((targets ?? []).map(t => [t.id as string, t.status as string]))
  const results = await Promise.all((targets ?? []).map(async (target): Promise<boolean> => {
    // Une story qui annonce le post attend que le post soit en ligne sur ce
    // réseau (« À voir sur notre profil ») : elle part au passage suivant
    // (pg_cron toutes les 10 minutes, migration 166)
    const net = storyNetwork(target.platform)
    const feed = net ? (targets ?? []).find(t => t.platform === net) : null
    const options = (target.options ?? {}) as { essais?: number; reprise_apres?: string | null }
    const suite = suiteCible({ status: target.status as string, repriseApres: options.reprise_apres }, feed ? feedStatusAtStart.get(feed.id) ?? null : null, manuel, Date.now())
    // Déjà publié (ex : Facebook OK, Instagram en échec) : on ne republie
    // pas, sinon "Réessayer" créerait un doublon sur ce réseau.
    if (suite === 'passer') return true
    if (suite === 'echec') return false
    if (suite === 'attendre') {
      stillProcessing++
      if (target.status === 'failed') await db.from('social_post_targets').update({ status: 'pending', error: null }).eq('id', target.id)
      return false
    }
    if (suite === 'retenue') {
      await db.from('social_post_targets').update({ status: 'failed', error: 'Le post n’est pas en ligne sur ce réseau : story retenue' }).eq('id', target.id)
      return false
    }
    // Les stories passent par le compte du réseau (facebook_story → facebook)
    const network = storyNetwork(target.platform) ?? target.platform
    // YouTube par Make (22/12/2026) : pas de compte dans social_accounts, Make tient la connexion
    const viaMake = target.platform === 'youtube' && !!process.env.MAKE_YOUTUBE_WEBHOOK
    const account = viaMake ? { id: 'make', platform: 'youtube', external_account_id: 'make', access_token: '' } as unknown as NonNullable<typeof accounts>[number] : (accounts ?? []).find(a => isAccountFor(a, network))
    if (!account) {
      const { error: writeErr } = await db.from('social_post_targets')
        .update({ status: 'failed', error: 'Aucun compte connecté pour cette plateforme' })
        .eq('id', target.id)
      if (writeErr) log.error('écriture du statut échouée', { postId, platform: target.platform, err: writeErr.message })
      return false
    }
    try {
      const accessToken = viaMake ? '' : decryptToken(account.access_token)
      const content = {
        body: (target.body_override as string | null) || (post.body as string),
        mediaUrls: (post.media_urls ?? []) as string[],
      }
      // Visuels propres à ce réseau (media_override), sinon ceux du post
      const visuels = (target.media_override as string[] | null)?.length ? target.media_override as string[] : content.mediaUrls
      let externalId: string
      if (target.platform === 'facebook') {
        // media_override : version carrée du carrousel (Facebook l'affiche en mosaïque)
        externalId = await publishToFacebook(account.external_account_id, accessToken, { body: content.body, mediaUrls: visuels })
      } else if (target.platform === 'linkedin') {
        externalId = await publishToLinkedIn(account.external_account_id, await linkedinToken(db, account), { body: content.body, mediaUrls: visuels, title: (target.options as { document_title?: string } | null)?.document_title })
      } else if (target.platform === 'threads') {
        // Version courte du post (body_override) ; media_override : visuels propres à Threads
        externalId = await publishToThreads(account.external_account_id, await threadsToken(db, account), { body: content.body, mediaUrls: visuels }, target.pending_media_id ?? null, (target.options ?? null) as { topic_tag?: string; poll?: string[] } | null)
      } else if (target.platform === 'youtube') {
        // Short : la vidéo verticale du Reel (body_override : titre et description)
        const video = content.mediaUrls.find(u => /\.mp4(\?|$)/i.test(u))
        if (!video) throw new Error('YouTube : pas de vidéo dans ce post')
        if (!viaMake) throw new Error('YouTube : adresse du scénario Make absente du serveur (MAKE_YOUTUBE_WEBHOOK)')
        externalId = await sendToMakeYouTube(process.env.MAKE_YOUTUBE_WEBHOOK!, video, content.body)
      } else if (target.platform === 'instagram') {
        externalId = await publishToInstagram(account.external_account_id, accessToken, content, target.pending_media_id ?? null, target.error || target.pending_media_id ? new Date(post.created_at as string).getTime() : null)
      } else if (storyNetwork(target.platform)) {
        // Série de stories, écran par écran dans l'ordre. Les ids déjà publiés
        // restent dans external_post_id : une reprise après un échec repart de
        // l'écran suivant, sans doublon.
        const images = (target.media_override ?? []) as string[]
        if (!images.length) throw new Error('Story sans visuel')
        const done = storyDone(target.external_post_id as string | null)
        const insta = target.platform === 'instagram_story'
        // Écran en suspens à l'essai précédent : parti quand même, à reprendre, ou à refaire
        const suspens = insta ? target.pending_media_id as string | null : null
        const etat = suspens ? await ecranEnSuspens(suspens, accessToken) : null
        if (etat === 'publie') done.push(SANS_ID)
        // Enregistré écran par écran : une coupure au milieu ne fait rien republier
        const garde = () => db.from('social_post_targets').update({ external_post_id: done.join(',') || null, pending_media_id: target.pending_media_id }).eq('id', target.id)
        if (etat === 'publie' || etat === 'refaire') { target.pending_media_id = null; await garde() }
        const todo = images.slice(done.length)
        const repris = etat === 'reprendre' && todo.length ? [suspens as string] : []
        const containers = insta ? [...repris, ...await prepareInstagramStories(account.external_account_id, accessToken, todo.slice(repris.length))] : []
        for (const [k, image] of todo.entries()) {
          try {
            done.push(target.platform === 'facebook_story'
              ? await publishFacebookStory(account.external_account_id, accessToken, image)
              : await publishInstagramStory(account.external_account_id, accessToken, containers[k]))
            target.pending_media_id = null
            await garde()
          } catch (err) {
            // Conteneur repris et toujours bloqué : on en crée un neuf au passage suivant
            if (err instanceof InstagramMediaTimeoutError && containers[k] === suspens) throw new InstagramMediaTimeoutError(null)
            throw err
          }
        }
        externalId = done.join(',')
      } else {
        throw new Error(`Plateforme non supportée pour le moment : ${target.platform}`)
      }
      // Lien en premier commentaire (22/12/2026, audit : liens hors du texte du post sur Facebook et LinkedIn)
      const firstComment = (target.options as { first_comment?: string } | null)?.first_comment
      if (firstComment && (target.platform === 'facebook' || target.platform === 'linkedin')) {
        try {
          if (target.platform === 'facebook') await replyToComment('facebook', externalId, accessToken, firstComment)
          else {
            const texte = await posteLiensLinkedIn(account.external_account_id, await linkedinToken(db, account), externalId, content.body, firstComment)
            if (texte) await db.from('social_post_targets').update({ body_override: texte }).eq('id', target.id)
          }
          await db.from('social_post_targets').update({ options: { ...(target.options as object), first_comment_ok: true } }).eq('id', target.id)
        } catch (err) {
          log.warn('premier commentaire non publié', { platform: target.platform, err: err instanceof Error ? err.message : String(err) })
        }
      }
      const { error: writeErr } = await db.from('social_post_targets').update({
        status: 'published',
        external_post_id: externalId === SANS_ID ? null : externalId,
        published_at: new Date().toISOString(),
        error: null,
        pending_media_id: null,
      }).eq('id', target.id)
      // La publication Meta a réellement réussi (externalId obtenu) mais
      // l'écriture du statut en base a échoué (ex : colonne manquante côté
      // schéma — déjà arrivé en prod, cf. migration 091 non appliquée) :
      // sans ce log, le cas restait invisible et le post repartait "pending"
      // indéfiniment tout en étant déjà réellement publié côté Meta.
      if (writeErr) {
        log.error('publication réussie mais écriture du statut échouée', { postId, platform: target.platform, externalId, err: writeErr.message })
        return false
      }
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      // Instagram a expiré mais garde le conteneur en traitement en arrière-
      // plan : on le conserve pour que le prochain "Réessayer" le réutilise
      // au lieu de repartir de zéro et retomber sur le même délai.
      const timeout = err instanceof InstagramMediaTimeoutError || err instanceof ThreadsMediaTimeoutError
      const pendingMediaId = timeout ? (err as { creationId: string }).creationId : err instanceof InstagramPublishError ? err.creationId : target.pending_media_id ?? null
      const detail = { ...detailErreur(err instanceof InstagramPublishError ? err.cause : err), rienEnLigne: err instanceof LinkedInEnvoiError }
      // Panne passagère d'Instagram : nouvel essai un peu plus tard (reprise.ts)
      const essais = (manuel ? 0 : options.essais ?? 0) + 1
      const reprise = timeout ? null : prochainEssai(target.platform as string, detail, essais, post.scheduled_at as string | null, Date.now())
      const retry = (timeout && isRecent(post.scheduled_at as string | null)) || !!reprise
      if (retry) stillProcessing++
      if (reprise) log.warn('publication refusée, nouvel essai prévu', { postId, platform: target.platform, err: message, code: detail.code, essais })
      else if (!retry) log.error('publication échouée', { postId, platform: target.platform, err: message, code: detail.code, essais })
      const { error: writeErr } = await db.from('social_post_targets').update({
        status: retry ? 'pending' : 'failed',
        error: message,
        pending_media_id: pendingMediaId,
        ...(timeout ? {} : { options: { ...(target.options as object | null), essais, reprise_apres: reprise } }),
      }).eq('id', target.id)
      if (writeErr) log.error('écriture du statut échec échouée', { postId, platform: target.platform, err: writeErr.message })
      return false
    }
  }))

  const succeeded = results.filter(Boolean).length
  const failed = results.length - succeeded
  const finalStatus = stillProcessing > 0 ? 'scheduled' : failed === 0 ? 'done' : succeeded === 0 ? 'failed' : 'partial'
  await db.from('social_posts').update({ status: finalStatus }).eq('id', postId)
}

/**
 * Jeton LinkedIn (valable 60 jours) : renouvelé avec le refresh_token si
 * LinkedIn en a fourni un et que le jeton expire dans moins de 7 jours ;
 * sinon le jeton stocké (l'admin reconnecte la page avant l'échéance).
 */
async function linkedinToken(db: ReturnType<typeof serviceClient>, account: { id: string; access_token: string; refresh_token?: string | null; token_expires_at?: string | null }): Promise<string> {
  const token = decryptToken(account.access_token)
  const soon = account.token_expires_at && new Date(account.token_expires_at).getTime() - Date.now() < 7 * 86_400_000
  if (!soon || !account.refresh_token) return token
  try {
    const r = await refreshLinkedInToken(decryptToken(account.refresh_token))
    await db.from('social_accounts').update({
      access_token: encryptToken(r.accessToken),
      ...(r.refreshToken ? { refresh_token: encryptToken(r.refreshToken) } : {}),
      token_expires_at: new Date(Date.now() + r.expiresIn * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    }).eq('id', account.id)
    return r.accessToken
  } catch (err) {
    log.warn('renouvellement LinkedIn échoué, jeton actuel utilisé', { err: err instanceof Error ? err.message : String(err) })
    return token
  }
}

/** Jeton Threads (60 jours) : prolongé quand il expire dans moins de 7 jours. */
async function threadsToken(db: ReturnType<typeof serviceClient>, account: { id: string; access_token: string; token_expires_at?: string | null }): Promise<string> {
  const token = decryptToken(account.access_token)
  const soon = account.token_expires_at && new Date(account.token_expires_at).getTime() - Date.now() < 7 * 86_400_000
  if (!soon) return token
  try {
    const r = await refreshThreadsToken(token)
    await db.from('social_accounts').update({
      access_token: encryptToken(r.accessToken),
      token_expires_at: new Date(Date.now() + r.expiresIn * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    }).eq('id', account.id)
    return r.accessToken
  } catch (err) {
    log.warn('renouvellement Threads échoué, jeton actuel utilisé', { err: err instanceof Error ? err.message : String(err) })
    return token
  }
}

/** Réseau d'une cible story (facebook_story → facebook), sinon null */
export function storyNetwork(platform: string): 'facebook' | 'instagram' | null {
  return platform === 'facebook_story' ? 'facebook' : platform === 'instagram_story' ? 'instagram' : null
}

/** Écrans de stories déjà publiés (ids séparés par des virgules) */
export function storyDone(externalPostId: string | null): string[] {
  return (externalPostId ?? '').split(',').map(x => x.trim()).filter(Boolean)
}

/** Reprise automatique d'un conteneur Instagram : seulement les deux jours qui suivent l'heure prévue. */
function isRecent(scheduledAt: string | null): boolean {
  return !!scheduledAt && Date.now() - new Date(scheduledAt).getTime() < 2 * 86_400_000
}

// Un backlog de plusieurs posts en retard (ex : pipeline cassé depuis des
// jours) traité séquentiellement peut lui-même dépasser les 60s de la
// fonction Vercel, même si chaque dispatchPost() individuel est rapide —
// observé en conditions réelles (HTTP 504 FUNCTION_INVOCATION_TIMEOUT sur
// /api/cron/social-dispatch). Même remède que checkAllUrls() (SEO
// indexation) : on s'arrête proprement avant la limite et on renvoie ce
// qu'il reste, plutôt que de se faire tuer en plein milieu d'un post.
const DUE_POSTS_BUDGET_MS = 50_000 // le cron et l'action serveur ont maxDuration=60

// Trouve les posts programmés dont l'heure est arrivée et les publie.
export async function dispatchDuePosts(): Promise<{ processed: number; remaining: number }> {
  const db = serviceClient()
  const now = new Date()
  // Posts dus, et posts restés « publishing » plus de 15 min (fonction coupée)
  const stale = new Date(now.getTime() - 15 * 60_000).toISOString()
  const { data: due } = await db
    .from('social_posts')
    .select('id, status')
    .or(`status.eq.scheduled,and(status.eq.publishing,updated_at.lt.${stale})`)
    .lte('scheduled_at', now.toISOString())
    .order('scheduled_at', { ascending: true })

  const queue = due ?? []
  const started = Date.now()
  let processed = 0

  for (const p of queue) {
    if (Date.now() - started > DUE_POSTS_BUDGET_MS) break
    // Réservation atomique : deux passages simultanés (pg_cron, cron Vercel,
    // workflow GitHub) ne publient jamais le même post deux fois. Le 25/10/2026,
    // deux passages concurrents ont publié le post du dimanche deux fois sur
    // Facebook.
    let claim = db.from('social_posts').update({ status: 'publishing', updated_at: new Date().toISOString() }).eq('id', p.id).eq('status', p.status as string)
    if (p.status === 'publishing') claim = claim.lt('updated_at', stale)
    const { data: claimed } = await claim.select('id')
    if (!claimed?.length) continue
    await dispatchPost(p.id)
    processed++
  }

  return { processed, remaining: queue.length - processed }
}

// Rafraîchit un seul target publié depuis l'API Meta. Partagé par
// refreshPostStats (un post) et refreshAllStats (tous les posts).
/** Raison d'un refus, sans identifiant (le journal du workflow est public). */
const sansUrn = (m: string) => m.replace(/urn(:|%3A)[^\s"&)]+/g, 'urn').replace(/\d{8,}/g, '…')

async function refreshTargetStats(
  db: ReturnType<typeof serviceClient>,
  target: { id: string; platform: string; external_post_id: string | null },
  accounts: Array<{ platform: string; access_token: string; external_account_id: string }>,
  alertes?: Set<string>,
): Promise<boolean> {
  if (!target.external_post_id) return false
  if (target.platform === 'youtube') {
    // Short publié par Make : vues lues avec la clé d'API publique, sans compte connecté
    const key = process.env.YOUTUBE_API_KEY
    if (!key || !isYouTubeId(target.external_post_id)) return false
    try {
      const s = (await getYouTubeStats([target.external_post_id], key)).get(target.external_post_id)
      if (!s) return false
      await db.from('social_post_targets').update({
        like_count: s.likeCount, comment_count: s.commentCount, view_count: s.viewCount,
        stats_updated_at: new Date().toISOString(),
      }).eq('id', target.id)
      return true
    } catch (err) {
      log.error('refresh stats échoué', { platform: 'youtube', err: err instanceof Error ? err.message : String(err) })
      return false
    }
  }
  const account = accounts.find(a => isAccountFor(a, target.platform))
  if (!account) return false
  try {
    const accessToken = decryptToken(account.access_token)
    const insights = target.platform === 'facebook'
      ? await getFacebookPostInsights(target.external_post_id, accessToken)
      : target.platform === 'instagram'
        ? await getInstagramMediaInsights(target.external_post_id, accessToken)
        : target.platform === 'linkedin'
          ? await getLinkedInPostStats(target.external_post_id, accessToken, account.external_account_id)
          : target.platform === 'threads'
            ? await getThreadsPostStats(target.external_post_id, accessToken)
            : null
    if (!insights) return false
    const base = { like_count: insights.likeCount, comment_count: insights.commentCount, stats_updated_at: new Date().toISOString() }
    const x = insights as PostInsights & { alerte?: string }
    // Portée refusée : la raison remonte dans le journal de la tâche (jamais bloquant)
    if (x.alerte) alertes?.add(sansUrn(x.alerte))
    const portee = Object.fromEntries(Object.entries({ view_count: x.viewCount, reach_count: x.reachCount, save_count: x.saveCount, share_count: x.shareCount }).filter(([, v]) => typeof v === 'number'))
    const { error } = await db.from('social_post_targets').update({ ...base, ...portee }).eq('id', target.id)
    // Colonnes de portée absentes (migration 238) : l'essentiel est gardé
    if (error) await db.from('social_post_targets').update(base).eq('id', target.id)
    return true
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    if (isPostGone(message)) log.warn('refresh stats : post supprimé chez Meta', { platform: target.platform })
    else { alertes?.add(sansUrn(`${target.platform} : ${message}`).slice(0, 560)); log.error('refresh stats échoué', { platform: target.platform, err: message }) }
    return false
  }
}

// Rafraîchit les likes/commentaires des cibles publiées d'un post, depuis
// l'API Meta. Appelé à la demande (bouton "Actualiser les stats"), pas en
// tâche de fond — évite un cron de plus pour un besoin non temps-réel.
export async function refreshPostStats(postId: string): Promise<void> {
  const db = serviceClient()
  const [{ data: targets }, { data: accounts }] = await Promise.all([
    db.from('social_post_targets').select('*').eq('post_id', postId).eq('status', 'published'),
    db.from('social_accounts').select('*').eq('status', 'active'),
  ])
  for (const target of targets ?? []) {
    await refreshTargetStats(db, target, accounts ?? [])
  }
}

/**
 * Sources et lien LinkedIn qui n'ont pas pu partir : nouvel essai pendant 7 jours, avec
 * la tâche « stats ». Commentaire refusé : les liens sont remis dans le texte du post.
 */
export async function rattrapeCommentairesLinkedIn(): Promise<{ postes: number; alerte?: string }> {
  const db = serviceClient()
  const depuis = new Date(Date.now() - 7 * 86_400_000).toISOString()
  const [{ data: cibles }, { data: comptes }] = await Promise.all([
    db.from('social_post_targets').select('id, external_post_id, options, body_override, social_posts(body)').eq('platform', 'linkedin').eq('status', 'published').gte('published_at', depuis).not('options', 'is', null).not('external_post_id', 'is', null),
    db.from('social_accounts').select('*').eq('platform', 'linkedin').eq('status', 'active'),
  ])
  const compte = (comptes ?? []).find(a => isAccountFor(a, 'linkedin'))
  let postes = 0
  for (const c of cibles ?? []) {
    const o = c.options as { first_comment?: string; first_comment_ok?: boolean }
    if (!compte || !o?.first_comment || o.first_comment_ok) continue
    try {
      const body = (c.body_override as string | null) || (c.social_posts as unknown as { body?: string } | null)?.body
      if (!body) continue
      const texte = await posteLiensLinkedIn(compte.external_account_id, await linkedinToken(db, compte), c.external_post_id as string, body, o.first_comment)
      postes++
      await db.from('social_post_targets').update({ options: { ...o, first_comment_ok: true }, ...(texte ? { body_override: texte } : {}) }).eq('id', c.id)
    } catch (err) {
      // Même refus pour tous : inutile d'insister à ce passage
      return { postes, alerte: sansUrn(err instanceof Error ? err.message : String(err)).slice(0, 260) }
    }
  }
  return { postes }
}

// Même chose mais pour toutes les cibles publiées, tous posts confondus —
// utilisé par le bouton "Actualiser tout" de l'onglet Statistiques.
export async function refreshAllStats(): Promise<{ updated: number; alertes?: string[] }> {
  const db = serviceClient()
  const [{ data: targets }, { data: accounts }] = await Promise.all([
    db.from('social_post_targets').select('*').eq('status', 'published'),
    db.from('social_accounts').select('*').eq('status', 'active'),
  ])
  let updated = 0
  const alertes = new Set<string>()
  const mois = Date.now() - 30 * 86_400_000
  for (const target of targets ?? []) {
    // LinkedIn : quota d'appels bas, seulement les posts du mois
    if (target.platform === 'linkedin' && target.published_at && new Date(target.published_at).getTime() < mois) continue
    if (await refreshTargetStats(db, target, accounts ?? [], alertes)) updated++
  }
  return { updated, ...(alertes.size ? { alertes: [...alertes].slice(0, 3) } : {}) }
}
