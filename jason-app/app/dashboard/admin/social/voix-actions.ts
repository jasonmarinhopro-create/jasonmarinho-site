'use server'

import { requireAdmin } from '@/lib/admin/require-admin'
import { getServiceClient } from '@/lib/supabase/service'
import { TONS, VOIX_BUCKET, cheminPrise, estCheminPrise, estTon, typeAudio, type PriseVoix } from '@/lib/social/voix'

/** Prises enregistrées, la plus récente d'abord ; adresse d'écoute valable une heure. */
export async function listerPrises(): Promise<{ prises: PriseVoix[]; error?: string }> {
  await requireAdmin()
  const bucket = getServiceClient().storage.from(VOIX_BUCKET)
  const listes = await Promise.all(TONS.map(async ton => ({ ton, r: await bucket.list(ton, { limit: 20, sortBy: { column: 'name', order: 'desc' } }) })))
  const erreur = listes.find(l => l.r.error)?.r.error
  if (erreur) return { prises: [], error: 'L’espace de la voix n’est pas encore prêt. Réessaie dans quelques minutes.' }
  const fichiers = listes.flatMap(l => (l.r.data ?? []).filter(f => f.id).map(f => ({ ton: l.ton, path: `${l.ton}/${f.name}`, at: f.created_at ?? '' })))
  if (!fichiers.length) return { prises: [] }
  const { data } = await bucket.createSignedUrls(fichiers.map(f => f.path), 3600)
  const urls = new Map((data ?? []).map(u => [u.path, u.signedUrl]))
  return { prises: fichiers.map(f => ({ ...f, url: urls.get(f.path) ?? null })) }
}

/** Droit d'envoi direct du navigateur vers le stockage privé, pour une seule prise. */
export async function preparerPrise(ton: string, mime: string): Promise<{ path?: string; token?: string; type?: string; error?: string }> {
  await requireAdmin()
  if (!estTon(ton)) return { error: 'Ton inconnu.' }
  const path = cheminPrise(ton, mime, new Date()), type = typeAudio(mime)
  if (!path || !type) return { error: 'Format non pris en charge : envoie un MP3, un M4A, un MP4 ou un WAV.' }
  const { data, error } = await getServiceClient().storage.from(VOIX_BUCKET).createSignedUploadUrl(path)
  if (error || !data) return { error: 'L’espace de la voix n’est pas encore prêt. Réessaie dans quelques minutes.' }
  return { path, token: data.token, type }
}

export async function supprimerPrise(path: string): Promise<{ error?: string }> {
  await requireAdmin()
  if (!estCheminPrise(path)) return { error: 'Prise inconnue.' }
  const { error } = await getServiceClient().storage.from(VOIX_BUCKET).remove([path])
  return error ? { error: 'Suppression impossible pour l’instant.' } : {}
}
