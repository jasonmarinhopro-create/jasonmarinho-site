'use client'
import { useEffect } from 'react'

/** Ferme un menu « … » au clic ailleurs ou avec Échap */
export function useFermerDehors(ouvert: boolean, fermer: () => void) {
  useEffect(() => {
    if (!ouvert) return
    const clic = (e: PointerEvent) => { if (!(e.target as Element).closest('.mf-menu,[aria-expanded="true"]')) fermer() }
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') fermer() }
    document.addEventListener('pointerdown', clic)
    document.addEventListener('keydown', touche)
    return () => { document.removeEventListener('pointerdown', clic); document.removeEventListener('keydown', touche) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert])
}
