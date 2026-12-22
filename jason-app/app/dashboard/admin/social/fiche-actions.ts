'use server'

import { requireAdmin } from '@/lib/admin/require-admin'
import { estSlugVideo, parseFiche, type Fiche } from '@/lib/social/fiche'

const RAW = 'https://raw.githubusercontent.com/jasonmarinhopro-create/jasonmarinho-site/main/data/youtube/fiches'

/** Fiche « Comprendre » d'une vidéo, lue dans le dépôt public. */
export async function lireFiche(slug: string): Promise<{ fiche?: Fiche; error?: string }> {
  await requireAdmin()
  if (!estSlugVideo(slug)) return { error: 'Vidéo inconnue.' }
  try {
    const res = await fetch(`${RAW}/${slug}.json`, { cache: 'no-store', signal: AbortSignal.timeout(6000) })
    if (res.status === 404) return { error: 'La fiche de cette vidéo n’est pas encore écrite.' }
    const fiche = res.ok ? parseFiche(await res.text()) : null
    return fiche ? { fiche } : { error: 'Fiche illisible pour l’instant. Réessaie dans quelques minutes.' }
  } catch { return { error: 'Fiche indisponible pour l’instant. Réessaie dans quelques minutes.' } }
}
