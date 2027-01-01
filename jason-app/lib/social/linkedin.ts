// Page entreprise LinkedIn de Guidhôte (20/12/2026, demande de Jason : 3 posts
// par semaine). API « Community Management » de LinkedIn (accès demandé le
// 20/12/2026) : OAuth 2.0 de l'administrateur de la page, puis publication au
// nom de l'organisation (urn:li:organization:…) par l'API Posts.
// Docs : learn.microsoft.com/linkedin/marketing/community-management/shares/posts-api
// Variables : LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET (secrets GitHub,
// recopiés sur le serveur par « Guidhôte : mise en ligne »), LINKEDIN_SCOPES
// et LINKEDIN_API_VERSION facultatives.

const AUTH = 'https://www.linkedin.com/oauth/v2'

/**
 * Seule page où l'on publie : Guidhôte (21/12/2026, Jason : « je ne veux que
 * des publications sur la page Guidhôte, pas celle de Driing », à laquelle son
 * compte a aussi accès). La connexion n'enregistre que cette page.
 */
export const GUIDHOTE_LINKEDIN_ORG = process.env.LINKEDIN_ORGANIZATION_ID ?? '86240472'
export const isGuidhotePage = (org: { id: string; name?: string | null }) =>
  org.id === GUIDHOTE_LINKEDIN_ORG

/** Compte utilisé pour un réseau : sur LinkedIn, toujours la page Guidhôte (jamais Driing). */
export function isAccountFor(a: { platform: string; external_account_id: string }, platform: string): boolean {
  return a.platform === platform && (platform !== 'linkedin' || a.external_account_id === GUIDHOTE_LINKEDIN_ORG)
}
const API = 'https://api.linkedin.com/rest'

/**
 * Permissions demandées : trouver les pages administrées, publier et lire les posts
 * de la page, et (« _feed », 24/12/2026) lire et écrire les commentaires : sans elles,
 * socialActions répond 403 et le premier commentaire ne part pas.
 */
export const LINKEDIN_SCOPES = (process.env.LINKEDIN_SCOPES ?? 'rw_organization_admin r_organization_social w_organization_social r_organization_social_feed w_organization_social_feed').split(/\s+/).filter(Boolean)

/**
 * Version de l'API (en-tête LinkedIn-Version, AAAAMM) : LinkedIn publie une
 * version par mois et retire les plus anciennes après un an environ. On vise
 * le mois d'il y a deux mois, toujours disponible.
 */
export function apiVersion(now = new Date()): string {
  if (process.env.LINKEDIN_API_VERSION) return process.env.LINKEDIN_API_VERSION
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1))
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

function clientId(): string {
  const id = process.env.LINKEDIN_CLIENT_ID
  if (!id) throw new Error('LINKEDIN_CLIENT_ID manquant')
  return id
}

export function buildLinkedInAuthorizeUrl(redirectUri: string, state: string): string {
  const p = new URLSearchParams({ response_type: 'code', client_id: clientId(), redirect_uri: redirectUri, state, scope: LINKEDIN_SCOPES.join(' ') })
  return `${AUTH}/authorization?${p}`
}

export async function exchangeLinkedInCode(code: string, redirectUri: string): Promise<{ accessToken: string; expiresIn: number; refreshToken: string | null; refreshExpiresIn: number | null }> {
  const secret = process.env.LINKEDIN_CLIENT_SECRET
  if (!secret) throw new Error('LINKEDIN_CLIENT_SECRET manquant')
  const res = await fetch(`${AUTH}/accessToken`, {
    method: 'POST',
    signal: AbortSignal.timeout(20_000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri, client_id: clientId(), client_secret: secret }),
    cache: 'no-store',
  })
  const json = await res.json().catch(() => ({})) as Record<string, unknown>
  if (!res.ok || typeof json.access_token !== 'string') throw new Error(`LinkedIn : échange du code refusé (${res.status} ${String(json.error_description ?? json.error ?? '')})`)
  return {
    accessToken: json.access_token,
    expiresIn: Number(json.expires_in ?? 0),
    refreshToken: typeof json.refresh_token === 'string' ? json.refresh_token : null,
    refreshExpiresIn: json.refresh_token_expires_in ? Number(json.refresh_token_expires_in) : null,
  }
}

/** Jeton renouvelé (seulement si LinkedIn a fourni un refresh_token à l'application). */
export async function refreshLinkedInToken(refreshToken: string): Promise<{ accessToken: string; expiresIn: number; refreshToken: string | null }> {
  const res = await fetch(`${AUTH}/accessToken`, {
    method: 'POST',
    signal: AbortSignal.timeout(20_000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: clientId(), client_secret: process.env.LINKEDIN_CLIENT_SECRET ?? '' }),
    cache: 'no-store',
  })
  const json = await res.json().catch(() => ({})) as Record<string, unknown>
  if (!res.ok || typeof json.access_token !== 'string') throw new Error(`LinkedIn : renouvellement refusé (${res.status})`)
  return { accessToken: json.access_token, expiresIn: Number(json.expires_in ?? 0), refreshToken: typeof json.refresh_token === 'string' ? json.refresh_token : null }
}

function headers(token: string, extra: Record<string, string> = {}): Record<string, string> {
  return { Authorization: `Bearer ${token}`, 'LinkedIn-Version': apiVersion(), 'X-Restli-Protocol-Version': '2.0.0', ...extra }
}

async function api(token: string, path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(init.method && init.method !== 'GET' ? 90_000 : 30_000), ...init, headers: headers(token, (init.headers ?? {}) as Record<string, string>), cache: 'no-store' })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`LinkedIn ${init.method ?? 'GET'} ${path.split('?')[0]} : ${res.status} ${text.slice(0, 300)}`)
  }
  return res
}

/** Pages dont le membre connecté est administrateur. */
export async function getAdministeredOrganizations(token: string): Promise<Array<{ id: string; name: string }>> {
  const res = await api(token, '/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED')
  const json = await res.json() as { elements?: Array<{ organization?: string; organizationTarget?: string }> }
  const ids = [...new Set((json.elements ?? []).map(e => (e.organization ?? e.organizationTarget ?? '').split(':').pop() ?? '').filter(Boolean))]
  const out: Array<{ id: string; name: string }> = []
  for (const id of ids) {
    let name = `Page ${id}`
    try {
      const org = await (await api(token, `/organizations/${id}`)).json() as { localizedName?: string }
      if (org.localizedName) name = org.localizedName
    } catch { /* nom facultatif */ }
    out.push({ id, name })
  }
  return out
}

/**
 * Texte d'un post : LinkedIn lit le champ « commentary » au format « little
 * text », où ( ) [ ] { } < > @ | ~ _ * \ et # ont un sens (mentions, hashtags).
 * On échappe tout sauf les # placés en tête d'un mot (vrais hashtags).
 */
export function escapeLittleText(text: string): string {
  return String(text)
    .replace(/[\\()[\]{}<>@|~_*]/g, c => `\\${c}`)
    .replace(/#(?![\p{L}\p{N}])/gu, '\\#')
}

/** Envoie une image (URL publique) à LinkedIn et renvoie son urn:li:image. */
async function uploadImage(token: string, owner: string, url: string): Promise<string> {
  const init = await (await api(token, '/images?action=initializeUpload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initializeUploadRequest: { owner } }),
  })).json() as { value?: { uploadUrl?: string; image?: string } }
  const uploadUrl = init.value?.uploadUrl
  const image = init.value?.image
  if (!uploadUrl || !image) throw new Error('LinkedIn : envoi d’image non initialisé')
  const file = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(30_000) })
  if (!file.ok) throw new Error(`Image introuvable (${file.status}) : ${url}`)
  const bytes = Buffer.from(await file.arrayBuffer())
  const put = await fetch(uploadUrl, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: bytes, cache: 'no-store', signal: AbortSignal.timeout(60_000) })
  if (!put.ok) throw new Error(`LinkedIn : envoi d’image refusé (${put.status})`)
  return image
}

/** Échec avant la création du post : rien n'est en ligne, un nouvel essai est sans risque. */
export class LinkedInEnvoiError extends Error {
  constructor(public readonly cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause))
    this.name = 'LinkedInEnvoiError'
  }
}

/** Envoie un PDF (URL publique) par l'API Documents et attend qu'il soit prêt. Renvoie son urn:li:document. */
async function uploadDocument(token: string, owner: string, url: string, attente = 2000): Promise<string> {
  const init = await (await api(token, '/documents?action=initializeUpload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initializeUploadRequest: { owner } }),
  })).json() as { value?: { uploadUrl?: string; document?: string } }
  const uploadUrl = init.value?.uploadUrl
  const document = init.value?.document
  if (!uploadUrl || !document) throw new Error('LinkedIn : envoi du document non initialisé')
  const file = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(30_000) })
  if (!file.ok) throw new Error(`Document introuvable (${file.status})`)
  const bytes = Buffer.from(await file.arrayBuffer())
  if (bytes.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Error('LinkedIn : le document n’est pas un PDF')
  const put = await fetch(uploadUrl, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: bytes, cache: 'no-store', signal: AbortSignal.timeout(60_000) })
  if (!put.ok) throw new Error(`LinkedIn : envoi du document refusé : ${put.status} `)
  for (let i = 0; i < 20; i++) {
    const etat = await (await api(token, `/documents/${encodeURIComponent(document)}`)).json() as { status?: string }
    if (etat.status === 'AVAILABLE') return document
    if (etat.status === 'PROCESSING_FAILED') throw new Error('LinkedIn : document illisible, traitement refusé')
    await new Promise(r => setTimeout(r, attente))
  }
  throw new Error('LinkedIn : document toujours en traitement (timeout)')
}

export type MediaLinkedIn = { id: string; title?: string; altText?: string } | null

/** Corps de la requête /rest/posts (pur, testé) : texte seul, une image entière, ou un document. */
export function buildLinkedInPost(author: string, body: string, media: MediaLinkedIn): Record<string, unknown> {
  return {
    author,
    commentary: escapeLittleText(body),
    visibility: 'PUBLIC',
    distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
    ...(media ? { content: { media } } : {}),
  }
}

/**
 * Publie un post au nom de la page. Un carrousel part en document PDF : envoyé
 * en images séparées, LinkedIn en fait une mosaïque rognée (Jason, 02/01/2027).
 * Plusieurs images sans PDF : refus visible, jamais de retour à la mosaïque.
 */
export async function publishToLinkedIn(organizationId: string, token: string, content: { body: string; mediaUrls: string[]; title?: string }, attente?: number): Promise<string> {
  const author = `urn:li:organization:${organizationId}`
  const urls = content.mediaUrls
  if (urls.some(u => /\.(mp4|mov)(\?|$)/i.test(u))) throw new Error('LinkedIn : vidéo pas encore prise en charge (image ou carrousel seulement)')
  if (urls.length > 1) throw new Error('LinkedIn : plusieurs images s’affichent en mosaïque rognée. Publie une seule image, ou un carrousel en PDF.')
  let media: MediaLinkedIn = null
  try {
    if (urls[0] && /\.pdf(\?|$)/i.test(urls[0])) media = { title: content.title?.trim() || 'Guidhôte', id: await uploadDocument(token, author, urls[0], attente) }
    else if (urls[0]) media = { id: await uploadImage(token, author, urls[0]), altText: '' }
  } catch (err) { throw new LinkedInEnvoiError(err) }
  const res = await api(token, '/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildLinkedInPost(author, content.body, media)) })
  const id = res.headers.get('x-restli-id') ?? res.headers.get('x-linkedin-id')
  if (!id) throw new Error('LinkedIn : post créé sans identifiant')
  return id
}

/**
 * Texte du post avec les liens dedans, quand le premier commentaire est refusé :
 * « (liens en commentaire) » retiré, liens placés avant les hashtags.
 */
export function texteAvecLiens(body: string, liens: string): string {
  const p = body.trim().split(/\n{2,}/)
  const tags = /^#\S+(\s+#\S+)*$/.test(p.at(-1) ?? '') ? p.pop()! : ''
  // Liste des noms de sources écrite par la routine : remplacée par la liste avec les liens
  if (/^Sources : /.test(p.at(-1) ?? '') && /\nSources :\n|^Sources :\n/.test(liens)) p.pop()
  const texte = [...p, liens.trim(), tags].filter(Boolean).join('\n\n').replace(/ ?\(liens en commentaire\)/g, '')
  if (texte.length > 3000) throw new Error('LinkedIn : texte trop long avec les liens')
  return texte
}

/** Modifie le texte d'un post déjà publié par la page (droit w_organization_social). */
export async function updateLinkedInPostText(postUrn: string, token: string, texte: string): Promise<void> {
  await api(token, `/posts/${encodeURIComponent(postUrn)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-RestLi-Method': 'PARTIAL_UPDATE' },
    body: JSON.stringify({ patch: { $set: { commentary: escapeLittleText(texte) } } }),
  })
}

/** Sources et lien d'un post : en premier commentaire, sinon dans le texte du post. Renvoie le nouveau texte s'il a changé. */
export async function posteLiensLinkedIn(orgId: string, token: string, postUrn: string, body: string, liens: string): Promise<string | null> {
  try { await commentOnLinkedInPost(orgId, token, postUrn, liens); return null } catch (err) {
    if (!/: 403 /.test(err instanceof Error ? err.message : '')) throw err
    const texte = texteAvecLiens(body, liens)
    await updateLinkedInPostText(postUrn, token, texte)
    return texte
  }
}

/** Statistiques d'un post de la page (organizationalEntityShareStatistics) : affichages, personnes, clics, partages. */
export function shareStatsPath(postUrn: string, orgId: string): string {
  const champ = postUrn.startsWith('urn:li:ugcPost:') ? 'ugcPosts' : 'shares'
  return `/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=${encodeURIComponent(`urn:li:organization:${orgId}`)}&${champ}=List(${encodeURIComponent(postUrn)})`
}

type ShareStats = { impressionCount?: number; uniqueImpressionsCount?: number; shareCount?: number; likeCount?: number; commentCount?: number }

/**
 * J'aime, commentaires et portée d'un post de la page (24/12/2026 : socialActions
 * était refusé et LinkedIn n'avait aucun chiffre). Les deux voies refusées : erreur.
 */
export async function getLinkedInPostStats(postUrn: string, token: string, orgId?: string): Promise<{ likeCount: number; commentCount: number; viewCount?: number; reachCount?: number; shareCount?: number; alerte?: string }> {
  const court = (r: PromiseSettledResult<unknown>) => r.status === 'rejected' ? (r.reason instanceof Error ? r.reason.message : String(r.reason)).slice(0, 260) : null
  // Les statistiques donnent aussi j'aime et commentaires : socialActions seulement en secours
  // (accès de développement : 100 appels par jour et par membre)
  const [portee] = await Promise.allSettled([(async () => {
    if (!orgId) throw new Error('page inconnue')
    const j = await (await api(token, shareStatsPath(postUrn, orgId))).json() as { elements?: Array<{ totalShareStatistics?: ShareStats }> }
    // Un post sans aucun affichage est absent de la réponse : zéro, d'après la documentation
    return j.elements?.[0]?.totalShareStatistics ?? { impressionCount: 0, uniqueImpressionsCount: 0, shareCount: 0, likeCount: 0, commentCount: 0 } as ShareStats
  })()])
  if (portee.status === 'fulfilled') {
    const p = portee.value
    return { likeCount: Math.max(0, p.likeCount ?? 0), commentCount: Math.max(0, p.commentCount ?? 0), viewCount: p.impressionCount, reachCount: p.uniqueImpressionsCount, shareCount: p.shareCount }
  }
  const [actions] = await Promise.allSettled([(async () => await (await api(token, `/socialActions/${encodeURIComponent(postUrn)}`)).json() as {
    likesSummary?: { totalLikes?: number }; commentsSummary?: { aggregatedTotalComments?: number; totalFirstLevelComments?: number }
  })()])
  if (actions.status === 'rejected') throw new Error([court(portee), court(actions)].join(' | '))
  const a = actions.value
  return {
    likeCount: a.likesSummary?.totalLikes ?? 0,
    commentCount: a.commentsSummary?.aggregatedTotalComments ?? a.commentsSummary?.totalFirstLevelComments ?? 0,
    alerte: court(portee) ?? undefined,
  }
}

export interface LinkedInComment {
  commentId: string
  parentId: string | null
  text: string
  authorName: string | null
  /** Identifiant de la page pour un commentaire d'organisation (comparé au compte), urn sinon */
  authorId: string | null
  createdAt: string | null
}

/** Pur, testé : un élément de /socialActions/{urn}/comments en commentaire stocké. */
export function toLinkedInComment(e: {
  $URN?: string; commentUrn?: string; actor?: string; message?: { text?: string }; created?: { time?: number }; parentComment?: string
}, parentId: string | null = null): LinkedInComment | null {
  const commentId = e.$URN ?? e.commentUrn
  if (!commentId) return null
  const actor = e.actor ?? null
  return {
    commentId,
    parentId: e.parentComment ?? parentId,
    text: e.message?.text ?? '',
    authorName: null,
    authorId: actor ? actor.replace(/^urn:li:organization:/, '') : null,
    createdAt: e.created?.time ? new Date(e.created.time).toISOString() : null,
  }
}

/** Commentaires d'un post (et leurs réponses, un niveau), du plus récent au plus ancien. */
export async function listLinkedInComments(postUrn: string, token: string): Promise<LinkedInComment[]> {
  type El = Parameters<typeof toLinkedInComment>[0] & { commentsSummary?: { aggregatedTotalComments?: number } }
  const top = await (await api(token, `/socialActions/${encodeURIComponent(postUrn)}/comments?count=50`)).json() as { elements?: El[] }
  const out: LinkedInComment[] = []
  for (const e of top.elements ?? []) {
    const c = toLinkedInComment(e)
    if (!c) continue
    out.push(c)
    if ((e.commentsSummary?.aggregatedTotalComments ?? 0) > 0) {
      try {
        const sub = await (await api(token, `/socialActions/${encodeURIComponent(c.commentId)}/comments?count=50`)).json() as { elements?: El[] }
        for (const r of sub.elements ?? []) { const x = toLinkedInComment(r, c.commentId); if (x) out.push(x) }
      } catch { /* réponses facultatives */ }
    }
  }
  return out
}

/** Répond au nom de la page sous un commentaire. Renvoie l'urn de la réponse. */
export async function replyToLinkedInComment(organizationId: string, token: string, postUrn: string, commentUrn: string, text: string): Promise<string> {
  const res = await api(token, `/socialActions/${encodeURIComponent(commentUrn)}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actor: `urn:li:organization:${organizationId}`, object: postUrn, parentComment: commentUrn, message: { text } }),
  })
  return res.headers.get('x-restli-id') ?? ((await res.json().catch(() => ({}))) as { $URN?: string }).$URN ?? 'ok'
}

/** Commentaire de la page sous son propre post (le lien et les sources, 22/12/2026 : liens hors du texte du post). */
export async function commentOnLinkedInPost(organizationId: string, token: string, postUrn: string, text: string): Promise<string> {
  const res = await api(token, `/socialActions/${encodeURIComponent(postUrn)}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ actor: `urn:li:organization:${organizationId}`, object: postUrn, message: { text } }),
  })
  return res.headers.get('x-restli-id') ?? 'ok'
}
