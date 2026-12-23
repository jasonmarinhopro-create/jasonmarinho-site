'use client'

// Fenêtre des pages pros : au centre sur ordinateur, monte du bas sur téléphone.
// Styles : FEUILLE_CSS (feuille-css.ts).
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from '@phosphor-icons/react/dist/ssr'

export function Feuille({ titre, onClose, bloque, children }: { titre: ReactNode; onClose: () => void; bloque?: boolean; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null)
  const fermer = useRef(onClose)
  fermer.current = () => { if (!bloque) onClose() }
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    boite.current?.focus()
    const defil = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') fermer.current() }
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = defil; avant?.focus?.() }
  }, [])
  return createPortal(
    <div className="mn-voile" onMouseDown={e => { if (e.target === e.currentTarget) fermer.current() }}>
      <div ref={boite} tabIndex={-1} className="mn-feuille" role="dialog" aria-modal="true" aria-labelledby="mn-titre">
        <div className="mn-tete"><h3 id="mn-titre">{titre}</h3><button type="button" aria-label="Fermer" onClick={() => fermer.current()}><X size={18} weight="bold" /></button></div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
