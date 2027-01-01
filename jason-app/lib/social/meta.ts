// Client Meta Graph API — Facebook Page + Instagram Business Account.
// Aucune revue d'app Meta requise tant qu'on publie uniquement sur les
// comptes de l'entreprise (Admin/Testeur de l'app en mode développement).

import { dejaEnLigne, erreurPassagere, type ErreurMeta } from '@/lib/social/reprise'

const API_VERSION = 'v21.0'
const GRAPH_URL = `https://graph.facebook.com/${API_VERSION}`

export class MetaApiError extends Error {
  constructor(message: string, public status: number, public body: unknown) {
    super(message)
  }
}

/** Détail d'une erreur pour décider d'un nouvel essai (code et marque « passagère » de Meta). */
export function detailErreur(err: unknown): ErreurMeta {
  const message = err instanceof Error ? err.message : String(err)
  if (!(err instanceof MetaApiError)) return { message }
  const e = (err.body as { error?: { code?: number; is_transient?: boolean } } | null)?.error
  return { message, status: err.status, code: e?.code, transient: e?.is_transient }
}

async function graphFetch(path: string, params: Record<string, string>, method: 'GET' | 'POST' = 'GET') {
  const url = new URL(`${GRAPH_URL}${path}`)
  // Jamais de cache : l'état d'un média Instagram change d'un appel à l'autre
  const init: RequestInit = { method, cache: 'no-store' }
  if (method === 'GET') {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  } else {
    const body = new URLSearchParams(params)
    init.body = body
    init.headers = { 'Content-Type': 'application/x-www-form-urlencoded' }
  }
  const res = await fetch(url.toString(), init)
  const json = await res.json().catch(() => null)
  if (!res.ok) {
    throw new MetaApiError(json?.error?.message ?? `Meta API ${res.status}`, res.status, json)
  }
  return json
}

// ── OAuth ──────────────────────────────────────────────────────────

export function buildAuthorizeUrl(redirectUri: string, state: string): string {
  const appId = process.env.META_APP_ID
  if (!appId) throw new Error('META_APP_ID manquante')
  const url = new URL(`https://www.facebook.com/${API_VERSION}/dialog/oauth`)
  url.searchParams.set('client_id', appId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('state', state)

  // Meta a remplacé le paramètre `scope` brut par des "Configurations"
  // (Facebook Login for Business → Configurations) pour les permissions
  // Instagram Business — `instagram_business_basic` / `_content_publish`
  // ne sont plus fiables via `scope` seul. config_id référence une
  // configuration créée côté Meta qui embarque déjà les permissions.
  // Si META_LOGIN_CONFIG_ID est défini, ces permissions viennent de la
  // Configuration Meta elle-même (Facebook Login for Business →
  // Configurations) — l'ajouter ici ne suffit pas, il faut aussi les
  // ajouter côté Meta dans cette Configuration.
  const configId = process.env.META_LOGIN_CONFIG_ID
  if (configId) {
    url.searchParams.set('config_id', configId)
  } else {
    url.searchParams.set('scope', [
      'pages_manage_posts',
      'pages_read_engagement',
      'pages_show_list',
      'instagram_business_basic',
      'instagram_business_content_publish',
      'business_management',
      // Réponses automatiques aux commentaires (cf. lib/social/comment-triggers.ts) :
      // s'abonner aux webhooks de Page + envoyer des réponses privées.
      'pages_manage_metadata',
      // Réponses publiques aux commentaires de la Page (24/10/2026)
      'pages_manage_engagement',
      'pages_messaging',
      'instagram_manage_comments',
      'instagram_manage_messages',
    ].join(','))
  }
  return url.toString()
}

export async function exchangeCodeForUserToken(code: string, redirectUri: string): Promise<string> {
  const appId = process.env.META_APP_ID!
  const appSecret = process.env.META_APP_SECRET!
  const json = await graphFetch('/oauth/access_token', {
    client_id: appId,
    client_secret: appSecret,
    redirect_uri: redirectUri,
    code,
  })
  return json.access_token as string
}

// Échange le token utilisateur courte durée contre un token longue durée
// (~60 jours). Les Page Access Tokens dérivés de ce token n'expirent pas
// tant que ce token longue durée reste valide.
export async function exchangeForLongLivedToken(shortLivedToken: string): Promise<{ accessToken: string; expiresInSeconds: number | null }> {
  const appId = process.env.META_APP_ID!
  const appSecret = process.env.META_APP_SECRET!
  const json = await graphFetch('/oauth/access_token', {
    grant_type: 'fb_exchange_token',
    client_id: appId,
    client_secret: appSecret,
    fb_exchange_token: shortLivedToken,
  })
  return { accessToken: json.access_token as string, expiresInSeconds: json.expires_in ?? null }
}

export interface ManagedPage {
  id: string
  name: string
  accessToken: string
  instagramAccountId: string | null
  instagramUsername: string | null
}

// Liste les Pages gérées par l'utilisateur, avec leur Instagram Business
// Account lié quand il existe (une seule requête par page, coût faible —
// un compte ne gère typiquement qu'une poignée de pages).
export async function getManagedPages(userAccessToken: string): Promise<ManagedPage[]> {
  const json = await graphFetch('/me/accounts', {
    access_token: userAccessToken,
    fields: 'id,name,access_token',
  })
  const pages = (json.data ?? []) as Array<{ id: string; name: string; access_token: string }>

  return Promise.all(pages.map(async (page) => {
    let instagramAccountId: string | null = null
    let instagramUsername: string | null = null
    try {
      const igJson = await graphFetch(`/${page.id}`, {
        access_token: page.access_token,
        fields: 'instagram_business_account{id,username}',
      })
      if (igJson.instagram_business_account) {
        instagramAccountId = igJson.instagram_business_account.id
        instagramUsername = igJson.instagram_business_account.username ?? null
      }
    } catch {
      // Pas d'IG lié ou permission manquante — on garde juste la page Facebook.
    }
    return { id: page.id, name: page.name, accessToken: page.access_token, instagramAccountId, instagramUsername }
  }))
}

// ── Publication ────────────────────────────────────────────────────

export interface PostContent {
  body: string
  mediaUrls: string[]
}

/** Vidéo (Reel) : l'URL d'un .mp4, toujours en premier dans media_urls (la couverture suit). */
export const isVideoUrl = (url: string | undefined) => !!url && /\.mp4(\?|$)/i.test(url)

// Reel Facebook (24/10/2026) : envoi en trois temps, le fichier est lu par
// Meta depuis son URL publique (Supabase Storage). Repli sur une vidéo
// classique de la Page si l'API Reels refuse.
async function publishFacebookReel(pageId: string, token: string, videoUrl: string, description: string): Promise<string> {
  // Repli sur /videos seulement si l'API Reels refuse d'entrée (rien n'a été
  // envoyé). Une fois la vidéo envoyée, une erreur à la dernière étape n'est
  // plus rattrapée par un second envoi : le 25/10/2026, ce repli plus deux
  // passages simultanés ont mis 3 vidéos sur la Page.
  let videoId: string
  try {
    const start = await graphFetch(`/${pageId}/video_reels`, { access_token: token, upload_phase: 'start' }, 'POST')
    videoId = start.video_id as string
  } catch {
    const json = await graphFetch(`/${pageId}/videos`, { access_token: token, file_url: videoUrl, description }, 'POST')
    return json.id
  }
  const up = await fetch(`https://rupload.facebook.com/video-upload/${API_VERSION}/${videoId}`, {
    method: 'POST',
    headers: { Authorization: `OAuth ${token}`, file_url: videoUrl },
    cache: 'no-store',
  })
  if (!up.ok) throw new Error(`Envoi du Reel refusé (${up.status}) : rien n'a été publié, vérifie la Page avant de réessayer`)
  await graphFetch(`/${pageId}/video_reels`, {
    access_token: token, upload_phase: 'finish', video_id: videoId, video_state: 'PUBLISHED', description,
  }, 'POST')
  return videoId
}

export async function publishToFacebook(pageId: string, pageAccessToken: string, post: PostContent): Promise<string> {
  if (isVideoUrl(post.mediaUrls[0])) return publishFacebookReel(pageId, pageAccessToken, post.mediaUrls[0], post.body)
  const images = post.mediaUrls
  if (images.length === 1) {
    const json = await graphFetch(`/${pageId}/photos`, {
      access_token: pageAccessToken,
      url: images[0],
      caption: post.body,
      published: 'true',
    }, 'POST')
    return json.post_id ?? json.id
  }
  if (images.length > 1) {
    // Album multi-photos : chaque image est d'abord uploadée non publiée,
    // puis rattachée à un seul post via attached_media.
    const uploaded = await Promise.all(images.map(url => graphFetch(`/${pageId}/photos`, {
      access_token: pageAccessToken,
      url,
      published: 'false',
    }, 'POST')))
    const attachedMedia = JSON.stringify(uploaded.map(u => ({ media_fbid: u.id })))
    const json = await graphFetch(`/${pageId}/feed`, {
      access_token: pageAccessToken,
      message: post.body,
      attached_media: attachedMedia,
    }, 'POST')
    return json.id
  }
  const json = await graphFetch(`/${pageId}/feed`, {
    access_token: pageAccessToken,
    message: post.body,
  }, 'POST')
  return json.id
}

// Levée quand l'attente expire encore avec le conteneur toujours en cours de
// traitement (pas en erreur) — le conteneur reste valide côté Instagram, qui
// continue de le traiter en arrière-plan. On transporte son ID pour que
// l'appelant puisse le réutiliser au prochain essai plutôt que d'en créer un
// nouveau et reperdre le temps déjà investi.
export class InstagramMediaTimeoutError extends Error {
  /** creationId null : conteneur repris et toujours bloqué, à recréer au prochain passage */
  constructor(public readonly creationId: string | null) {
    super('Le média met trop de temps à être traité par Instagram (délai dépassé).')
    this.name = 'InstagramMediaTimeoutError'
  }
}

// Instagram traite l'image de façon asynchrone après la création du
// conteneur média — publier avant la fin de ce traitement renvoie l'erreur
// "Media ID is not available". On attend status_code=FINISHED (poll toutes
// les 2s). Plafond volontairement resserré à ~34s (pas ~52s comme avant) :
// un seul post à attendre ce plafond, plus le reste de la requête (query
// due posts, comptes, Facebook en parallèle, sérialisation) suffit à
// dépasser le timeout dur de 60s de la fonction Vercel — confirmé en
// prod (HTTP 504 FUNCTION_INVOCATION_TIMEOUT) même avec un seul post dans
// la file. Si Instagram met vraiment plus longtemps que ça à traiter le
// média, le post échoue proprement (InstagramMediaTimeoutError, garde le
// conteneur pour que "Réessayer" reprenne dessus au lieu de repartir de
// zéro) plutôt que de faire planter toute la fonction sans rien écrire.
async function waitForMediaReady(containerId: string, token: string): Promise<void> {
  for (let attempt = 0; attempt < 17; attempt++) {
    // Une lecture ratée n'est pas un échec du média (30/12/2026 : « The requested
    // resource does not exist » sur un conteneur tout neuf) : on relit
    const json = await graphFetch(`/${containerId}`, { access_token: token, fields: 'status_code' })
      .catch(err => { if (erreurPassagere(detailErreur(err))) return null; throw err })
    if (json?.status_code === 'FINISHED') return
    if (json?.status_code === 'ERROR') throw new Error('Le traitement du média par Instagram a échoué (image invalide ou inaccessible).')
    await new Promise(resolve => setTimeout(resolve, 2000))
  }
  throw new InstagramMediaTimeoutError(containerId)
}

/** Refus au moment de publier : le conteneur est gardé, pour vérifier son état avant tout nouvel essai. */
export class InstagramPublishError extends Error {
  constructor(public readonly creationId: string, public readonly cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause))
    this.name = 'InstagramPublishError'
  }
}

/** Publié, mais Instagram n'a pas rendu l'identifiant. */
export const SANS_ID = 'sans-id'

const etatConteneur = (id: string, token: string): Promise<string | null> =>
  graphFetch(`/${id}`, { access_token: token, fields: 'status_code' }).then(j => (j?.status_code as string) ?? null, () => null)

// Publie un conteneur prêt. Meta peut répondre une erreur alors que le média
// est bien parti : on lit donc l'état du conteneur avant de parler d'échec.
// Un conteneur ne se publie qu'une fois : le reprendre ne fait jamais doublon.
async function publierConteneur(igUserId: string, token: string, creationId: string): Promise<string> {
  try {
    const published = await graphFetch(`/${igUserId}/media_publish`, { access_token: token, creation_id: creationId }, 'POST')
    return published.id as string
  } catch (err) {
    if (await etatConteneur(creationId, token) === 'PUBLISHED') return SANS_ID
    throw new InstagramPublishError(creationId, err)
  }
}

/** Derniers médias du compte (posts, carrousels, Reels ; les stories n'y sont pas). */
export async function derniersMediasInstagram(igUserId: string, token: string): Promise<Array<{ id: string; caption?: string; timestamp?: string }>> {
  const json = await graphFetch(`/${igUserId}/media`, { access_token: token, fields: 'id,caption,timestamp', limit: '25' })
  return json.data ?? []
}

/** Stories en ligne en ce moment (24 h). */
export async function storiesInstagramEnLigne(igUserId: string, token: string): Promise<string[]> {
  const json = await graphFetch(`/${igUserId}/stories`, { access_token: token, limit: '100' })
  return ((json.data ?? []) as Array<{ id: string }>).map(x => x.id)
}

/** Derniers posts de la Page Facebook (texte et date). */
export async function derniersPostsFacebook(pageId: string, token: string): Promise<Array<{ id: string; caption?: string; timestamp?: string }>> {
  const json = await graphFetch(`/${pageId}/published_posts`, { access_token: token, fields: 'id,message,created_time', limit: '25' })
  return ((json.data ?? []) as Array<{ id: string; message?: string; created_time?: string }>).map(p => ({ id: p.id, caption: p.message, timestamp: p.created_time }))
}

// Instagram exige au moins une image/vidéo — pas de post texte seul.
// 1 image : conteneur média puis publication directe.
// 2+ images : chaque image devient un conteneur enfant (is_carousel_item),
// regroupés dans un conteneur CAROUSEL, puis publication de ce conteneur.
//
// `resumeCreationId` : si un essai précédent a expiré en attendant Instagram
// (InstagramMediaTimeoutError), le conteneur créé reste valide côté Instagram
// qui continue de le traiter en arrière-plan. On le réutilise au lieu d'en
// recréer un — sinon chaque "Réessayer" repart de zéro et retombe sur le
// même délai, ce qui explique un échec qui "revient tout le temps".
//
// `verifierDepuis` : date à partir de laquelle chercher la même légende sur le
// compte, donnée à chaque nouvel essai. Trouvée : le post est déjà en ligne,
// on rend son identifiant. Recherche impossible : on s'arrête, sans republier.
export async function publishToInstagram(igUserId: string, pageAccessToken: string, post: PostContent, resumeCreationId?: string | null, verifierDepuis?: number | null): Promise<string> {
  const images = post.mediaUrls
  if (images.length === 0) throw new Error('Instagram exige au moins une image — aucun media_url fourni')

  const enLigne = async () => verifierDepuis ? dejaEnLigne(await derniersMediasInstagram(igUserId, pageAccessToken), post.body, verifierDepuis) : null
  const trouve = await enLigne()
  if (trouve) return trouve

  // Conteneur d'un essai précédent : Instagram le fait expirer au bout de
  // 24 h. On vérifie son état avant de le reprendre : expiré, en erreur ou
  // introuvable, on en recrée un ; déjà publié, rien à refaire.
  let creationId: string | null = null
  if (resumeCreationId) {
    const etat = await etatConteneur(resumeCreationId, pageAccessToken)
    if (etat === 'PUBLISHED') return SANS_ID
    if (etat && etat !== 'EXPIRED' && etat !== 'ERROR') creationId = resumeCreationId
  }
  if (!creationId && isVideoUrl(images[0])) {
    // Reel : la couverture (image qui suit la vidéo) est facultative
    const container = await graphFetch(`/${igUserId}/media`, {
      access_token: pageAccessToken,
      media_type: 'REELS',
      video_url: images[0],
      caption: post.body,
      share_to_feed: 'true',
      ...(images[1] && !isVideoUrl(images[1]) ? { cover_url: images[1] } : {}),
    }, 'POST')
    creationId = container.id
  } else if (!creationId && images.length === 1) {
    const container = await graphFetch(`/${igUserId}/media`, {
      access_token: pageAccessToken,
      image_url: images[0],
      caption: post.body,
    }, 'POST')
    creationId = container.id
  } else if (!creationId) {
    if (images.length > 10) throw new Error('Instagram limite les carrousels à 10 images maximum')
    const children = await Promise.all(images.map(image_url => graphFetch(`/${igUserId}/media`, {
      access_token: pageAccessToken,
      image_url,
      is_carousel_item: 'true',
    }, 'POST')))
    const carousel = await graphFetch(`/${igUserId}/media`, {
      access_token: pageAccessToken,
      media_type: 'CAROUSEL',
      caption: post.body,
      children: children.map(c => c.id).join(','),
    }, 'POST')
    creationId = carousel.id
  }
  if (!creationId) throw new Error('Conteneur Instagram introuvable')

  try {
    await waitForMediaReady(creationId, pageAccessToken)
  } catch (err) {
    // Conteneur repris d'un passage précédent et toujours « en traitement » :
    // on l'abandonne, le passage suivant en crée un neuf (26/10/2026 : un
    // carrousel est resté bloqué plus de 4 h, repris à chaque passage)
    if (err instanceof InstagramMediaTimeoutError && creationId === resumeCreationId) throw new InstagramMediaTimeoutError(null)
    throw err
  }

  const id = await publierConteneur(igUserId, pageAccessToken, creationId)
  if (id !== SANS_ID) return id
  // Parti malgré l'erreur : son identifiant se retrouve par la légende
  return dejaEnLigne(await derniersMediasInstagram(igUserId, pageAccessToken).catch(() => []), post.body, Date.now() - 3_600_000) ?? SANS_ID
}

// Stories (24/10/2026) : une image 1080 x 1920 qui annonce le post du jour.
// L'API ne pose ni lien ni sticker : le visuel renvoie vers le profil.
// Facebook : photo envoyée non publiée, puis /photo_stories avec son id.
export async function publishFacebookStory(pageId: string, token: string, imageUrl: string): Promise<string> {
  const photo = await graphFetch(`/${pageId}/photos`, { access_token: token, url: imageUrl, published: 'false' }, 'POST')
  const json = await graphFetch(`/${pageId}/photo_stories`, { access_token: token, photo_id: photo.id }, 'POST')
  return json.post_id ?? photo.id
}

// Instagram : même chemin qu'une image seule, avec media_type=STORIES. Pour
// une série, les conteneurs sont créés d'avance (prepareInstagramStories, en
// parallèle) puis publiés un par un dans l'ordre : le temps d'attente du
// traitement ne s'additionne pas écran après écran (fonction de 60 s).
export async function prepareInstagramStories(igUserId: string, token: string, imageUrls: string[]): Promise<string[]> {
  const containers = await Promise.all(imageUrls.map(image_url => graphFetch(`/${igUserId}/media`, { access_token: token, image_url, media_type: 'STORIES' }, 'POST')))
  return containers.map(c => c.id as string)
}

export async function publishInstagramStory(igUserId: string, token: string, containerId: string): Promise<string> {
  await waitForMediaReady(containerId, token)
  return publierConteneur(igUserId, token, containerId)
}

/**
 * Écran resté en suspens à l'essai précédent : « publie » (il est parti),
 * « reprendre » (même conteneur), « refaire » (conteneur mort, rien n'est parti).
 * État illisible : erreur, on ne publie rien dans le doute.
 */
export async function ecranEnSuspens(containerId: string, token: string): Promise<'publie' | 'reprendre' | 'refaire'> {
  const json = await graphFetch(`/${containerId}`, { access_token: token, fields: 'status_code' })
  return json.status_code === 'PUBLISHED' ? 'publie' : json.status_code === 'EXPIRED' || json.status_code === 'ERROR' ? 'refaire' : 'reprendre'
}

// Abonne un nœud (Page Facebook OU compte Instagram Business — chacun a son
// propre edge subscribed_apps, l'abonnement de l'un ne couvre pas l'autre)
// aux webhooks de l'app pour les champs donnés — évite de dépendre du flow
// "Générer un token" du dashboard Meta (peu fiable, popup de login
// Instagram qui échoue souvent). Suffit à lui seul pour recevoir
// feed/comments dès lors que l'app a déjà l'URL de webhook + le champ
// correspondant activés côté App Dashboard.
export async function subscribePageWebhooks(nodeId: string, accessToken: string, fields: string[]): Promise<void> {
  await graphFetch(`/${nodeId}/subscribed_apps`, {
    access_token: accessToken,
    subscribed_fields: fields.join(','),
  }, 'POST')
}

// État réel de l'abonnement, tel que Meta le voit — sert à diagnostiquer
// sans deviner (ex : bouton "Diagnostiquer" dans Admin → Réseaux sociaux)
// plutôt que d'empiler des hypothèses sur pourquoi un webhook n'arrive pas.
export async function getSubscribedApps(nodeId: string, accessToken: string): Promise<Array<{ id: string; name?: string; subscribed_fields?: string[] }>> {
  const json = await graphFetch(`/${nodeId}/subscribed_apps`, { access_token: accessToken }, 'GET')
  return json.data ?? []
}

// Permissions réellement accordées sur un token stocké — un token créé
// avant l'ajout d'une permission (ex : instagram_manage_comments) ne
// l'embarque pas tant qu'il n'y a pas eu de reconnexion, même si la
// permission existe désormais côté Configuration Meta. Sert à vérifier ça
// directement plutôt que de supposer que "Reconnecter" a suffi.
// Config webhook de l'app elle-même (URL de callback, objets/champs
// actifs) telle que Meta l'a réellement enregistrée — indépendant de ce
// qu'affiche le dashboard Meta, qui peut ne pas refléter un enregistrement
// qui a échoué silencieusement.
export async function getAppSubscriptions(): Promise<Array<{ object: string; callback_url: string; active: boolean; fields: string[] }>> {
  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET
  if (!appId || !appSecret) throw new Error('META_APP_ID/META_APP_SECRET manquants')
  // Chaque entrée de "fields" est un objet ({ name, version }), pas une
  // simple chaîne — mappé vers son nom pour un affichage lisible.
  const json = await graphFetch(`/${appId}/subscriptions`, {
    access_token: `${appId}|${appSecret}`,
  }, 'GET')
  const data = (json.data ?? []) as Array<{ object: string; callback_url: string; active: boolean; fields: Array<string | { name: string }> }>
  return data.map(s => ({
    ...s,
    fields: s.fields.map(f => typeof f === 'string' ? f : f.name),
  }))
}

// Enregistre le webhook de l'app elle-même (URL + jeton + champs) via
// l'API plutôt que via le dashboard Meta — dont l'écran "Configurez les
// webhooks" s'est avéré ne pas sauvegarder réellement malgré un état de
// succès affiché (confirmé via getAppSubscriptions : aucune souscription
// enregistrée côté Meta). Meta valide le hub.challenge sur l'URL avant
// d'accepter, donc échoue franchement si le callback ne répond pas.
export async function subscribeAppWebhook(object: string, fields: string[]): Promise<void> {
  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN
  if (!appId || !appSecret) throw new Error('META_APP_ID/META_APP_SECRET manquants')
  if (!verifyToken) throw new Error('META_WEBHOOK_VERIFY_TOKEN manquant')
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'
  await graphFetch(`/${appId}/subscriptions`, {
    access_token: `${appId}|${appSecret}`,
    object,
    callback_url: `${appUrl}/api/social/webhook/meta`,
    verify_token: verifyToken,
    fields: fields.join(','),
  }, 'POST')
}

export async function debugTokenScopes(accessToken: string): Promise<string[]> {
  const appId = process.env.META_APP_ID
  const appSecret = process.env.META_APP_SECRET
  if (!appId || !appSecret) throw new Error('META_APP_ID/META_APP_SECRET manquants')
  const json = await graphFetch('/debug_token', {
    input_token: accessToken,
    access_token: `${appId}|${appSecret}`,
  }, 'GET')
  return json.data?.scopes ?? []
}

// ── Réponses automatiques aux commentaires ────────────────────────

// Réponse en message privé à un commentaire — pas le même mécanisme
// Facebook/Instagram malgré ce qu'on pourrait attendre :
// - Facebook : edge dédié directement sur le commentaire.
// - Instagram : pas d'edge équivalent sur le commentaire (confirmé en
//   prod — "Unsupported post request... does not support this operation"
//   en réutilisant l'endpoint Facebook) — passe par l'edge "messages" du
//   compte Instagram lui-même, avec le commentaire référencé dans le
//   destinataire (recipient.comment_id), comme la Messaging API classique.
export async function sendPrivateReply(
  platform: 'facebook' | 'instagram',
  targetId: string,
  commentId: string,
  accessToken: string,
  message: string,
): Promise<string> {
  if (platform === 'facebook') {
    const json = await graphFetch(`/${commentId}/private_replies`, {
      access_token: accessToken,
      message,
    }, 'POST')
    return json.id ?? 'ok'
  }
  const json = await graphFetch(`/${targetId}/messages`, {
    access_token: accessToken,
    recipient: JSON.stringify({ comment_id: commentId }),
    message: JSON.stringify({ text: message }),
  }, 'POST')
  return json.message_id ?? json.id ?? 'ok'
}

// ── Stats d'engagement ────────────────────────────────────────────

export interface PostInsights {
  likeCount: number
  commentCount: number
  /** Absents si le réseau ne les donne pas (jamais zéro à la place). */
  viewCount?: number
  reachCount?: number
  saveCount?: number
  shareCount?: number
}

/** Mesures d'un /insights : { name, values: [{ value }] } ou { name, total_value }. */
export function insightValues(json: { data?: Array<{ name: string; values?: Array<{ value?: unknown }>; total_value?: { value?: unknown } }> }): Record<string, number> {
  const out: Record<string, number> = {}
  for (const d of json.data ?? []) {
    const v = d.total_value?.value ?? d.values?.[0]?.value
    if (typeof v === 'number') out[d.name] = v
  }
  return out
}

export async function getFacebookPostInsights(postId: string, pageAccessToken: string): Promise<PostInsights> {
  const json = await graphFetch(`/${postId}`, {
    access_token: pageAccessToken,
    fields: 'likes.summary(true).limit(0),comments.summary(true).limit(0)',
  })
  return {
    likeCount: json.likes?.summary?.total_count ?? 0,
    commentCount: json.comments?.summary?.total_count ?? 0,
  }
}

export async function getInstagramMediaInsights(mediaId: string, pageAccessToken: string): Promise<PostInsights> {
  const json = await graphFetch(`/${mediaId}`, {
    access_token: pageAccessToken,
    fields: 'like_count,comments_count',
  })
  // Portée (24/12/2026) : permission instagram_manage_insights ; refus sans gravité
  let m: Record<string, number> = {}
  try { m = insightValues(await graphFetch(`/${mediaId}/insights`, { access_token: pageAccessToken, metric: 'reach,views,saved,shares' })) } catch { /* post trop récent ou mesure refusée */ }
  return {
    likeCount: json.like_count ?? 0,
    commentCount: json.comments_count ?? 0,
    viewCount: m.views, reachCount: m.reach, saveCount: m.saved, shareCount: m.shares,
  }
}

// ── Commentaires : lecture et réponse publique (24/10/2026) ───────────
// Lecture par l'API plutôt que par le seul webhook : tant que l'app Meta est
// en mode développement, le webhook ne livre que les commentaires des
// comptes qui ont un rôle sur l'app, pas ceux du public.

export interface FetchedComment {
  commentId: string
  parentId: string | null
  text: string
  authorName: string | null
  authorId: string | null
  createdAt: string | null
}

export async function listFacebookComments(postId: string, token: string): Promise<FetchedComment[]> {
  const json = await graphFetch(`/${postId}/comments`, {
    access_token: token, filter: 'stream', limit: '100', fields: 'id,message,from{id,name},created_time,parent{id}',
  })
  return (json.data ?? []).map((c: { id: string; message?: string; from?: { id?: string; name?: string }; created_time?: string; parent?: { id?: string } }) => ({
    commentId: c.id, parentId: c.parent?.id ?? null, text: c.message ?? '', authorName: c.from?.name ?? null, authorId: c.from?.id ?? null, createdAt: c.created_time ?? null,
  }))
}

export async function listInstagramComments(mediaId: string, token: string): Promise<FetchedComment[]> {
  const json = await graphFetch(`/${mediaId}/comments`, {
    access_token: token, limit: '100', fields: 'id,text,username,from{id},timestamp,replies{id,text,username,from{id},timestamp}',
  })
  const out: FetchedComment[] = []
  for (const c of (json.data ?? []) as Array<{ id: string; text?: string; username?: string; from?: { id?: string }; timestamp?: string; replies?: { data?: Array<{ id: string; text?: string; username?: string; from?: { id?: string }; timestamp?: string }> } }>) {
    out.push({ commentId: c.id, parentId: null, text: c.text ?? '', authorName: c.username ?? null, authorId: c.from?.id ?? null, createdAt: c.timestamp ?? null })
    for (const r of c.replies?.data ?? []) out.push({ commentId: r.id, parentId: c.id, text: r.text ?? '', authorName: r.username ?? null, authorId: r.from?.id ?? null, createdAt: r.timestamp ?? null })
  }
  return out
}

/** Réponse publique sous le commentaire (pas un message privé). */
export async function replyToComment(platform: 'facebook' | 'instagram', commentId: string, token: string, message: string): Promise<string> {
  const json = platform === 'facebook'
    ? await graphFetch(`/${commentId}/comments`, { access_token: token, message }, 'POST')
    : await graphFetch(`/${commentId}/replies`, { access_token: token, message }, 'POST')
  return json.id ?? 'ok'
}
