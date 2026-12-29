// Compte Threads de Guidhôte (22/12/2026, Jason : « Lancer Threads »).
// API Threads de Meta : OAuth du compte (cas d'usage « Accéder à l'API
// Threads » de l'application Meta, identifiant et clé secrète propres à
// Threads), puis publication en deux temps (conteneur, puis threads_publish).
// Docs : developers.facebook.com/docs/threads (get-started, posts,
// retrieve-and-manage-replies, insights, long-lived-tokens). Hôte des appels :
// graph.threads.net (journal des changements d'avril 2026).
// Variables : THREADS_APP_ID, THREADS_APP_SECRET (secrets GitHub, recopiés sur
// le serveur par « Guidhôte : mise en ligne »).

const GRAPH = 'https://graph.threads.net'
const API = `${GRAPH}/v1.0`

/** Permissions : profil, publication, lecture et envoi des réponses, statistiques. */
export const THREADS_SCOPES = ['threads_basic', 'threads_content_publish', 'threads_read_replies', 'threads_manage_replies', 'threads_manage_insights']

/** Texte d'un post Threads : 500 caractères au plus. */
export const THREADS_MAX = 500

export class ThreadsMediaTimeoutError extends Error {
  constructor(public creationId: string) { super('Threads traite encore le média : nouvel essai au passage suivant') }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(init?.method === 'POST' ? 90_000 : 30_000), ...init })
  const json = await res.json().catch(() => ({})) as T & { error?: { message?: string } }
  if (!res.ok || json.error) throw new Error(`Threads ${res.status} : ${json.error?.message ?? 'réponse inattendue'}`)
  return json
}

const form = (o: Record<string, string>) => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString() })

export function buildThreadsAuthorizeUrl(redirectUri: string, state: string): string {
  const q = new URLSearchParams({ client_id: process.env.THREADS_APP_ID ?? '', redirect_uri: redirectUri, scope: THREADS_SCOPES.join(','), response_type: 'code', state })
  return `https://threads.net/oauth/authorize?${q}`
}

/** Code de retour → jeton long (60 jours) et identifiant du compte. */
export async function exchangeThreadsCode(code: string, redirectUri: string): Promise<{ accessToken: string; expiresIn: number; userId: string }> {
  const short = await call<{ access_token: string; user_id: string | number }>(`${GRAPH}/oauth/access_token`, form({
    client_id: process.env.THREADS_APP_ID ?? '', client_secret: process.env.THREADS_APP_SECRET ?? '',
    grant_type: 'authorization_code', redirect_uri: redirectUri, code,
  }))
  const long = await call<{ access_token: string; expires_in: number }>(`${GRAPH}/access_token?${new URLSearchParams({
    grant_type: 'th_exchange_token', client_secret: process.env.THREADS_APP_SECRET ?? '', access_token: short.access_token,
  })}`)
  return { accessToken: long.access_token, expiresIn: long.expires_in, userId: String(short.user_id) }
}

/** Prolonge un jeton long encore valable (de nouveau 60 jours). */
export async function refreshThreadsToken(token: string): Promise<{ accessToken: string; expiresIn: number }> {
  const r = await call<{ access_token: string; expires_in: number }>(`${GRAPH}/refresh_access_token?${new URLSearchParams({ grant_type: 'th_refresh_token', access_token: token })}`)
  return { accessToken: r.access_token, expiresIn: r.expires_in }
}

export async function getThreadsProfile(token: string): Promise<{ id: string; username: string }> {
  const r = await call<{ id: string; username?: string }>(`${API}/me?${new URLSearchParams({ fields: 'id,username', access_token: token })}`)
  return { id: String(r.id), username: r.username ?? 'Threads' }
}

/** Paramètres du conteneur selon les médias : texte seul, image, vidéo ou carrousel (2 à 20). */
export function threadsMediaParams(url: string): Record<string, string> {
  return /\.mp4(\?|$)/i.test(url) ? { media_type: 'VIDEO', video_url: url } : { media_type: 'IMAGE', image_url: url }
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

async function waitReady(id: string, token: string, tries = 8): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    const r = await call<{ status?: string; error_message?: string }>(`${API}/${id}?${new URLSearchParams({ fields: 'status,error_message', access_token: token })}`)
    if (r.status === 'FINISHED' || r.status === 'PUBLISHED') return true
    if (r.status === 'ERROR' || r.status === 'EXPIRED') throw new Error(`Threads : média refusé (${r.error_message ?? r.status})`)
    await sleep(4000)
  }
  return false
}

/**
 * Publie un post. `pendingId` : conteneur créé à un passage précédent et encore
 * en traitement (vidéo) ; on le reprend au lieu d'en créer un autre.
 */
/** Sujet (un par post) et sondage natif (2 à 4 choix) : paramètres du conteneur. */
export function threadsExtras(opts: { topic_tag?: string | null; poll?: string[] | null } | null | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  const tag = String(opts?.topic_tag ?? '').replace(/[#.&]/g, '').trim().slice(0, 50)
  if (tag) out.topic_tag = tag
  const poll = (opts?.poll ?? []).map(x => String(x).trim().slice(0, 25)).filter(Boolean).slice(0, 4)
  if (poll.length >= 2) out.poll_attachment = JSON.stringify(Object.fromEntries(poll.map((o, i) => [`option_${'abcd'[i]}`, o])))
  return out
}

export async function publishToThreads(userId: string, token: string, content: { body: string; mediaUrls: string[] }, pendingId: string | null = null, opts: { topic_tag?: string | null; poll?: string[] | null } | null = null): Promise<string> {
  const text = content.body.slice(0, THREADS_MAX)
  const extras = threadsExtras(opts)
  let creationId = pendingId
  if (!creationId) {
    const media = content.mediaUrls.slice(0, 20)
    if (media.length >= 2) {
      const children: string[] = []
      for (const url of media) {
        const c = await call<{ id: string }>(`${API}/${userId}/threads`, form({ ...threadsMediaParams(url), is_carousel_item: 'true', access_token: token }))
        children.push(c.id)
      }
      for (const c of children) if (!(await waitReady(c, token))) throw new Error('Threads : une image du carrousel n’est pas prête')
      creationId = (await call<{ id: string }>(`${API}/${userId}/threads`, form({ media_type: 'CAROUSEL', children: children.join(','), text, ...(extras.topic_tag ? { topic_tag: extras.topic_tag } : {}), access_token: token }))).id
    } else {
      const params: Record<string, string> = media.length ? threadsMediaParams(media[0]) : { media_type: 'TEXT' }
      // Sondage : posts texte seulement ; sujet : tous. Refusés par l'API : on publie sans.
      const ex = media.length ? (extras.topic_tag ? { topic_tag: extras.topic_tag } : {}) : extras
      try {
        creationId = (await call<{ id: string }>(`${API}/${userId}/threads`, form({ ...params, text, ...ex, access_token: token }))).id
      } catch (err) {
        if (!Object.keys(ex).length) throw err
        creationId = (await call<{ id: string }>(`${API}/${userId}/threads`, form({ ...params, text, access_token: token }))).id
      }
    }
  }
  if (!(await waitReady(creationId, token))) throw new ThreadsMediaTimeoutError(creationId)
  return (await call<{ id: string }>(`${API}/${userId}/threads_publish`, form({ creation_id: creationId, access_token: token }))).id
}

/** J'aime et réponses d'un post. */
export async function getThreadsPostStats(mediaId: string, token: string): Promise<{ likeCount: number; commentCount: number; viewCount?: number; shareCount?: number }> {
  const r = await call<{ data?: Array<{ name: string; values?: Array<{ value: number }>; total_value?: { value: number } }> }>(
    `${API}/${mediaId}/insights?${new URLSearchParams({ metric: 'views,likes,replies,reposts,quotes', access_token: token })}`)
  const v = (n: string) => { const m = r.data?.find(d => d.name === n); return Number(m?.values?.[0]?.value ?? m?.total_value?.value ?? 0) }
  return { likeCount: v('likes'), commentCount: v('replies'), viewCount: r.data?.some(d => d.name === 'views') ? v('views') : undefined, shareCount: v('reposts') + v('quotes') }
}

export interface ThreadsReply { commentId: string; parentId: string | null; text: string; authorId: string | null; authorName: string | null; createdAt: string | null }

/** Réponse de l'API → commentaire enregistré (parent : la réponse à laquelle elle répond, sauf le post lui-même). */
export function toThreadsReply(e: { id: string; text?: string; username?: string; timestamp?: string; replied_to?: { id: string } }, postId: string): ThreadsReply {
  const parent = e.replied_to?.id && e.replied_to.id !== postId ? e.replied_to.id : null
  return { commentId: e.id, parentId: parent, text: e.text ?? '', authorId: null, authorName: e.username ?? null, createdAt: e.timestamp ?? null }
}

/** Toutes les réponses d'un post (conversation complète, 100 au plus). */
export async function listThreadsReplies(postId: string, token: string): Promise<ThreadsReply[]> {
  const r = await call<{ data?: Array<{ id: string; text?: string; username?: string; timestamp?: string; replied_to?: { id: string } }> }>(
    `${API}/${postId}/conversation?${new URLSearchParams({ fields: 'id,text,username,timestamp,replied_to', reverse: 'false', limit: '100', access_token: token })}`)
  return (r.data ?? []).map(e => toThreadsReply(e, postId))
}

/** Répond publiquement sous une réponse. */
export async function replyToThreads(userId: string, token: string, replyToId: string, text: string): Promise<string> {
  const c = await call<{ id: string }>(`${API}/${userId}/threads`, form({ media_type: 'TEXT', text: text.slice(0, THREADS_MAX), reply_to_id: replyToId, access_token: token }))
  await waitReady(c.id, token, 4)
  return (await call<{ id: string }>(`${API}/${userId}/threads_publish`, form({ creation_id: c.id, access_token: token }))).id
}
