'use client'

import { useState } from 'react'
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr'

/** Télécharge le dossier de l'année (route finances/dossier) */
export default function Dossier({ annee }: { annee: number }) {
  const [etat, setEtat] = useState<'' | 'attente' | 'err'>('')
  async function charger() {
    setEtat('attente')
    try {
      const r = await fetch(`/dashboard/finances/dossier?annee=${annee}`, { cache: 'no-store' })
      if (!r.ok || !(r.headers.get('content-type') ?? '').includes('zip')) throw new Error(String(r.status))
      const url = URL.createObjectURL(await r.blob()), a = document.createElement('a')
      a.href = url; a.download = `dossier-${annee}.zip`; a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setEtat('')
    } catch { setEtat('err') }
  }
  return (
    <div className="mf-wr">
      <button type="button" className="mf-cta" disabled={etat === 'attente'} onClick={charger}><DownloadSimple size={17} />{etat === 'attente' ? 'Je prépare ton dossier…' : 'Télécharger mon dossier'}</button>
      {etat === 'err' && <span className="mf-err" role="alert">Le dossier n&apos;a pas pu être préparé. Réessaie dans un instant.</span>}
    </div>
  )
}
