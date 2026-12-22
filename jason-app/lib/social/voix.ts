// Voix de Jason pour les vidéos YouTube (22/12/2026) : trois tons, une prise de
// 15 à 25 secondes par ton. Le texte lu sert de transcription au clonage
// (scripts/youtube/cloner.py) : il doit être lu tel quel.
import textes from './voix-textes.json'

export const VOIX_BUCKET = 'voix-privee'
export type Ton = keyof typeof textes
export const TONS = Object.keys(textes) as Ton[]
export const VOIX_TEXTES: Record<Ton, { nom: string; usage: string; conseil: string; texte: string }> = textes
export const VOIX_MAX_OCTETS = 20 * 1024 * 1024
export interface PriseVoix { path: string; ton: Ton; at: string; url: string | null }

const EXT: Record<string, string> = { 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg' }

/** Type accepté par le bucket. « audio/webm;codecs=opus » → audio/webm ; les MP4 de WhatsApp arrivent en video/mp4. */
export function typeAudio(mime: string): string | null {
  const m = mime.split(';')[0].trim().toLowerCase()
  if (m === 'video/mp4') return 'audio/mp4'
  if (m === 'audio/mp3') return 'audio/mpeg'
  return m in EXT ? m : null
}

export const estTon = (t: string): t is Ton => (TONS as string[]).includes(t)

/** Chemin d'une prise : <ton>/<date>.<ext>, triable par date. */
export function cheminPrise(ton: Ton, mime: string, now: Date): string | null {
  const t = typeAudio(mime)
  return t ? `${ton}/${now.toISOString().replace(/[:.]/g, '-')}.${EXT[t]}` : null
}

/** Chemin de prise valide (aucune remontée de dossier possible). */
export const estCheminPrise = (p: string) => /^(enjoue|pose|complice)\/[0-9TZ-]+\.(webm|m4a|aac|mp3|wav|ogg)$/.test(p)
