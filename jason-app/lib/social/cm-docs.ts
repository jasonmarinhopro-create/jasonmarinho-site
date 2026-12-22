// Documents du community manager lus depuis le dépôt public (24/10/2026) :
// dernier rapport du dimanche (data/social/rapports/) et règles du moment
// (data/social/APPRENTISSAGES.md). Aucun nom de personne dedans (dépôt public).

import { planPins, type PinPlan } from '@/lib/social/hub'

const REPO = 'jasonmarinhopro-create/jasonmarinho-site'
const RAW = `https://raw.githubusercontent.com/${REPO}/main`

export type PinRow = PinPlan

/** Vidéo longue du programme YouTube (data/youtube/programme.json, 22/12/2026). */
export interface VideoRow { slug: string; titre: string; question: string; etat: string; etatLabel: string; duree?: string; note?: string; date?: string; ton?: string; youtube_id?: string }

/** Programme des vidéos ; fichier absent ou abîmé : liste vide. */
export function parseVideos(raw: string | null): VideoRow[] {
  try {
    const d = JSON.parse(raw ?? '{}') as { etats?: Record<string, string>; videos?: Array<Omit<VideoRow, 'etatLabel'>> }
    return (d.videos ?? []).filter(v => v.slug && v.titre).map(v => ({ ...v, etatLabel: d.etats?.[v.etat] ?? v.etat }))
  } catch { return [] }
}

export interface CmDocs {
  report: { date: string; text: string } | null
  learnings: string | null
  /** Épingles Pinterest planifiées (data/pinterest/calendrier.json + accroches.json, 22/12/2026) */
  pins: PinRow[]
  videos: VideoRow[]
}

async function text(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    return res.ok ? await res.text() : null
  } catch { return null }
}

export async function loadCmDocs(): Promise<CmDocs> {
  const [listRaw, learnings, calRaw, accRaw, vidRaw] = await Promise.all([
    text(`https://api.github.com/repos/${REPO}/contents/data/social/rapports?ref=main`),
    text(`${RAW}/data/social/APPRENTISSAGES.md`),
    text(`${RAW}/data/pinterest/calendrier.json`),
    text(`${RAW}/data/pinterest/accroches.json`),
    text(`${RAW}/data/youtube/programme.json`),
  ])
  let pins: PinRow[] = []
  try {
    const cal = JSON.parse(calRaw ?? '{}') as Record<string, string>
    const acc = JSON.parse(accRaw ?? '{}') as { ordre?: Array<{ slug: string; accroche: string; sous: string }>; exclus?: Record<string, string> }
    const today = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date())
    pins = planPins(cal, acc.ordre ?? [], acc.exclus ?? {}, today, 200)
  } catch { /* fichiers illisibles : pas d'épingle affichée */ }
  let report: CmDocs['report'] = null
  try {
    const files = (JSON.parse(listRaw ?? '[]') as Array<{ name: string }>)
      .map(f => f.name).filter(n => /^\d{4}-\d{2}-\d{2}\.md$/.test(n)).sort()
    const last = files.at(-1)
    if (last) {
      const body = await text(`${RAW}/data/social/rapports/${last}`)
      if (body) report = { date: last.slice(0, 10), text: body }
    }
  } catch { /* liste illisible : pas de rapport affiché */ }
  return { report, learnings, pins, videos: parseVideos(vidRaw) }
}
