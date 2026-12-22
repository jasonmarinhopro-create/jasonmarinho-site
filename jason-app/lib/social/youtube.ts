// Chaîne YouTube de Guidhôte (22/12/2026, audit des réseaux validé par Jason :
// « des Shorts et tout »). API YouTube Data v3 : OAuth Google (accès hors
// ligne, jeton de renouvellement), envoi « resumable » de la vidéo verticale
// des Reels, publiée en public (vidéo verticale de 3 min au plus : Short).
// Tant que le projet Google n'a pas passé l'audit des services d'API YouTube,
// les vidéos envoyées restent privées (developers.google.com/youtube/v3/docs/videos/insert).
// Variables : YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET (secrets GitHub).

const AUTH = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN = 'https://oauth2.googleapis.com/token'
const API = 'https://www.googleapis.com/youtube/v3'
const UPLOAD = 'https://www.googleapis.com/upload/youtube/v3/videos'

export const YOUTUBE_SCOPES = ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.readonly']

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({})) as T & { error?: { message?: string } | string; error_description?: string }
  if (!res.ok) {
    const e = body.error
    throw new Error(`YouTube ${res.status} : ${typeof e === 'string' ? `${e} ${body.error_description ?? ''}` : e?.message ?? 'réponse inattendue'}`)
  }
  return body
}

export function buildYouTubeAuthorizeUrl(redirectUri: string, state: string): string {
  const q = new URLSearchParams({ client_id: process.env.YOUTUBE_CLIENT_ID ?? '', redirect_uri: redirectUri, response_type: 'code', scope: YOUTUBE_SCOPES.join(' '), access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state })
  return `${AUTH}?${q}`
}

const form = (o: Record<string, string>) => ({ method: 'POST', cache: 'no-store' as const, headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString() })

export async function exchangeYouTubeCode(code: string, redirectUri: string): Promise<{ accessToken: string; refreshToken: string | null; expiresIn: number }> {
  const r = await json<{ access_token: string; refresh_token?: string; expires_in: number }>(await fetch(TOKEN, form({
    code, client_id: process.env.YOUTUBE_CLIENT_ID ?? '', client_secret: process.env.YOUTUBE_CLIENT_SECRET ?? '', redirect_uri: redirectUri, grant_type: 'authorization_code',
  })))
  return { accessToken: r.access_token, refreshToken: r.refresh_token ?? null, expiresIn: r.expires_in }
}

export async function refreshYouTubeToken(refreshToken: string): Promise<{ accessToken: string; expiresIn: number }> {
  const r = await json<{ access_token: string; expires_in: number }>(await fetch(TOKEN, form({
    refresh_token: refreshToken, client_id: process.env.YOUTUBE_CLIENT_ID ?? '', client_secret: process.env.YOUTUBE_CLIENT_SECRET ?? '', grant_type: 'refresh_token',
  })))
  return { accessToken: r.access_token, expiresIn: r.expires_in }
}

export async function getMyChannel(token: string): Promise<{ id: string; title: string }> {
  const r = await json<{ items?: Array<{ id: string; snippet?: { title?: string } }> }>(await fetch(`${API}/channels?part=snippet&mine=true`, { cache: 'no-store', headers: { authorization: `Bearer ${token}` } }))
  const c = r.items?.[0]
  if (!c) throw new Error('Aucune chaîne YouTube sur ce compte Google')
  return { id: c.id, title: c.snippet?.title ?? 'YouTube' }
}

/** Titre (100 caractères au plus, sans < ni >) et description d'un Short à partir du texte du post. */
export function youtubeMeta(body: string): { title: string; description: string } {
  const clean = (s: string) => s.replace(/[<>]/g, '').trim()
  const lines = body.split('\n').map(l => l.trim()).filter(Boolean)
  let title = clean(lines[0] ?? 'Guidhôte')
  if (title.length > 92) title = `${title.slice(0, title.lastIndexOf(' ', 90))}…`
  if (!/#shorts/i.test(title)) title = `${title} #Shorts`.slice(0, 100)
  const description = clean(body).slice(0, 4900)
  return { title, description }
}

/** Envoie la vidéo (adresse publique du MP4) et renvoie l'identifiant de la vidéo YouTube. */
export async function uploadYouTubeShort(token: string, videoUrl: string, body: string): Promise<string> {
  const video = await fetch(videoUrl, { cache: 'no-store' })
  if (!video.ok) throw new Error(`Vidéo introuvable (${video.status})`)
  const bytes = Buffer.from(await video.arrayBuffer())
  const { title, description } = youtubeMeta(body)
  const init = await fetch(`${UPLOAD}?uploadType=resumable&part=snippet,status`, {
    method: 'POST', cache: 'no-store',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': 'video/mp4', 'x-upload-content-length': String(bytes.length) },
    body: JSON.stringify({
      snippet: { title, description, categoryId: '26', defaultLanguage: 'fr', defaultAudioLanguage: 'fr', tags: ['location courte durée', 'Airbnb', 'hôte', 'Guidhôte'] },
      status: { privacyStatus: 'public', selfDeclaredMadeForKids: false },
    }),
  })
  if (!init.ok) await json(init)
  const location = init.headers.get('location')
  if (!location) throw new Error('YouTube : pas d’adresse d’envoi')
  const done = await json<{ id: string }>(await fetch(location, { method: 'PUT', cache: 'no-store', headers: { 'content-type': 'video/mp4', 'content-length': String(bytes.length) }, body: bytes }))
  return done.id
}

export async function getYouTubeStats(videoId: string, token: string): Promise<{ likeCount: number; commentCount: number }> {
  const r = await json<{ items?: Array<{ statistics?: { likeCount?: string; commentCount?: string } }> }>(await fetch(`${API}/videos?part=statistics&id=${encodeURIComponent(videoId)}`, { cache: 'no-store', headers: { authorization: `Bearer ${token}` } }))
  const s = r.items?.[0]?.statistics
  return { likeCount: Number(s?.likeCount ?? 0), commentCount: Number(s?.commentCount ?? 0) }
}

/**
 * Envoi par Make (22/12/2026) : l'application YouTube de Make est validée par
 * Google, les Shorts sortent en public sans audit. Le scénario « Guidhôte :
 * Short YouTube » reçoit l'adresse de la vidéo, la télécharge, l'envoie sur la
 * chaîne et répond l'identifiant de la vidéo (ou « Accepted » si l'envoi dure).
 */
export async function sendToMakeYouTube(webhook: string, videoUrl: string, body: string): Promise<string> {
  const { title, description } = youtubeMeta(body)
  const res = await fetch(webhook, {
    method: 'POST', cache: 'no-store',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ video_url: videoUrl, title, description, file_name: 'short.mp4' }),
    signal: AbortSignal.timeout(170_000),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`Make ${res.status} : ${text.slice(0, 200)}`)
  try { const j = JSON.parse(text) as { id?: string }; if (j.id) return j.id } catch { /* « Accepted » : envoi en cours chez Make */ }
  return 'make'
}
