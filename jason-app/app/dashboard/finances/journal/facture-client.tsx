'use client'

// Photo d'une facture (25/12/2026) : allégée dans le téléphone, puis envoyée
// tout droit dans le stockage privé avec un droit d'envoi unique.
import { useEffect, useState, useTransition } from 'react'
import { ArrowSquareOut, Camera, FilePdf } from '@phosphor-icons/react/dist/ssr'
import { createClient } from '@/lib/supabase/client'
import { compressImage } from '@/lib/images/compress'
import { attacherFacture, lienFacture, preparerFacture, retirerFacture } from '../reglages-actions'

const MAX = 6 * 1024 * 1024
export const ACCEPTE = 'image/*,application/pdf'

export async function envoyerFacture(chargeId: string, file: File): Promise<{ error?: string }> {
  try {
    const blob: Blob = file.type === 'application/pdf' ? file : await compressImage(file, 1600, 0.75)
    if (blob.size > MAX) return { error: 'Ce fichier est trop lourd : 6 Mo au plus.' }
    const p = await preparerFacture(blob.type)
    if ('error' in p) return p
    const { error } = await createClient().storage.from('factures').uploadToSignedUrl(p.chemin, p.token, blob, { contentType: blob.type })
    if (error) return { error: 'La facture n’est pas partie. Vérifie ta connexion et réessaie.' }
    return await attacherFacture(chargeId, p.chemin)
  } catch { return { error: 'La facture n’est pas partie. Vérifie ta connexion et réessaie.' } }
}

export function FactureBloc({ chargeId, facture, serie }: { chargeId: string; facture: boolean; serie: boolean }) {
  const [lien, setLien] = useState<{ url: string; pdf: boolean } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [pending, start] = useTransition()
  useEffect(() => {
    let vivant = true
    setLien(null)
    if (facture) lienFacture(chargeId).then(r => { if (vivant) { if ('error' in r) setErr(r.error); else setLien(r) } }).catch(() => { if (vivant) setErr('La facture ne s’ouvre pas pour le moment.') })
    return () => { vivant = false }
  }, [chargeId, facture])
  const choisir = (texte: string, cls: string) => (
    <label className={`${cls} mf-file`} style={{ alignSelf: 'flex-start' }}><Camera size={17} />{pending ? 'Envoi…' : texte}
      <input type="file" accept={ACCEPTE} disabled={pending} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) start(async () => { const r = await envoyerFacture(chargeId, f); setErr(r.error ?? null) }) }} />
    </label>
  )
  return (
    <div style={{ display: 'grid', gap: 10, borderTop: '1px solid var(--line-soft)', paddingTop: 14 }}>
      {facture ? (
        <>
          <a href={lien?.url} target="_blank" rel="noopener noreferrer" className="mf-fa" aria-label="Ouvrir la facture">
            {lien && !lien.pdf && !lien.url.includes('.heic') ? <img src={lien.url} alt="Facture gardée" /> : <FilePdf size={34} />}
          </a>
          <div className="mf-wr" style={{ gap: '0 18px' }}>
            {lien && <a href={lien.url} target="_blank" rel="noopener noreferrer" className="mf-lk">Ouvrir<ArrowSquareOut size={15} /></a>}
            {choisir('Remplacer', 'mf-lk')}
            <button type="button" className="mf-lk" disabled={pending} onClick={() => start(async () => { const r = await retirerFacture(chargeId); setErr(r.error ?? null) })}>Retirer</button>
          </div>
          <small>Gardée avec ta dépense, toi seul peux l&apos;ouvrir dans l&apos;app. Garde aussi l&apos;original : les pièces se conservent six ans.</small>
        </>
      ) : (
        <>{choisir('Ajouter la facture', 'mf-cta l')}<small>Une photo ou un PDF.{serie ? ' Elle vaut pour toute la série.' : ''}</small></>
      )}
      {err && <span className="mf-err" role="alert">{err}</span>}
    </div>
  )
}
