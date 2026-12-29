// Envoi des photos du client, une par une : réduites sur l'appareil, puis rangées directement dans le stockage.
import { createClient } from '@/lib/supabase/client'
import { compressImage } from '@/lib/images/compress'
import { PHOTOS_MAX, type Photo } from '@/lib/refonte/regles'
import { demanderPhoto } from '../actions'

export type Vue = Photo & { apercu: string }

function dimensions(url: string) {
  return new Promise<{ l: number; h: number; vignette: string }>((ok, ko) => {
    const i = new Image()
    i.onload = () => {
      // Petite vignette gardée avec la saisie : les photos restent visibles si la page est rechargée
      const c = document.createElement('canvas'), e = 260 / i.naturalWidth
      c.width = 260; c.height = Math.max(1, Math.round(i.naturalHeight * e))
      c.getContext('2d')?.drawImage(i, 0, 0, c.width, c.height)
      ok({ l: i.naturalWidth, h: i.naturalHeight, vignette: c.toDataURL('image/jpeg', .6) })
    }
    i.onerror = ko; i.src = url
  })
}

export async function envoyerPhotos(jeton: string, fichiers: File[], place: number, avance: (t: string) => void, recue: (p: Vue) => void): Promise<{ erreur: string }> {
  const lot = fichiers.slice(0, Math.max(0, place))
  let rates = 0
  for (const [i, f] of lot.entries()) {
    avance(`Photo ${i + 1} sur ${lot.length}…`)
    try {
      const blob = await compressImage(f, 1600, 0.8), url = URL.createObjectURL(blob), { vignette, ...d } = await dimensions(url).finally(() => URL.revokeObjectURL(url))
      const p = await demanderPhoto(jeton, blob.type)
      if ('error' in p) return { erreur: p.error }
      const { error } = await createClient().storage.from('refonte-photos').uploadToSignedUrl(p.chemin, p.token, blob, { contentType: blob.type })
      if (error) throw error
      recue({ chemin: p.chemin, ...d, apercu: vignette })
    } catch { rates++ }
  }
  return { erreur: rates ? `${rates} photo${rates > 1 ? 's' : ''} pas envoyée${rates > 1 ? 's' : ''}. Réessaie avec des photos JPEG ou PNG.` : fichiers.length > lot.length ? `${PHOTOS_MAX} photos au plus.` : '' }
}
