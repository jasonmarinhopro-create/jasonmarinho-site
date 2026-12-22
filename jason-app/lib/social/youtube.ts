// Chaîne YouTube de Guidhôte (22/12/2026, audit des réseaux validé par Jason :
// « des Shorts et tout »). Les Reels partent en Shorts par Make : l'application
// YouTube de Make est validée par Google, les vidéos sortent en public sans
// audit (le branchement direct par l'API Google, qui demandait cet audit, a été
// retiré le jour même). Scénario Make « Guidhôte : Short YouTube » (dossier
// « Guidhôte · Réseaux sociaux ») : webhook, téléchargement du MP4, envoi sur
// la chaîne, réponse { id }. Adresse du webhook : secret MAKE_YOUTUBE_WEBHOOK.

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

/**
 * Statistiques publiques des vidéos (22/12/2026) : videos.list avec une simple
 * clé d'API (secret YOUTUBE_API_KEY), 1 unité de quota par appel, jusqu'à 50
 * vidéos à la fois. Lecture seule : ni OAuth ni audit de Google.
 */
export async function getYouTubeStats(ids: string[], key: string): Promise<Map<string, { viewCount: number; likeCount: number; commentCount: number }>> {
  const out = new Map<string, { viewCount: number; likeCount: number; commentCount: number }>()
  const valid = ids.filter(isYouTubeId)
  for (let i = 0; i < valid.length; i += 50) {
    const qs = new URLSearchParams({ part: 'statistics', id: valid.slice(i, i + 50).join(','), key })
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${qs}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`YouTube statistiques : HTTP ${res.status}`)
    const j = await res.json() as { items?: Array<{ id: string; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } }> }
    for (const it of j.items ?? []) {
      out.set(it.id, { viewCount: Number(it.statistics?.viewCount ?? 0), likeCount: Number(it.statistics?.likeCount ?? 0), commentCount: Number(it.statistics?.commentCount ?? 0) })
    }
  }
  return out
}

/** Identifiant de vidéo YouTube (11 caractères), et non « make » ou « Accepted ». */
export function isYouTubeId(id: string | null | undefined): id is string {
  return !!id && /^[A-Za-z0-9_-]{11}$/.test(id)
}
