'use client'

// Fenêtre commune de l'Accueil des pros : WhatsApp, e-mail, QR code et badge
// (22/12/2026, Jason : « le même panneau »). À gauche sur fond vert, ce que le
// client verra ; à droite, les réglages et les boutons.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Link as LinkIcon, X } from '@phosphor-icons/react/dist/ssr'

export function Panneau({ label, onClose, vue, children }: { label: string; onClose: () => void; vue: ReactNode; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    boite.current?.focus()
    return () => avant?.focus?.()
  }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return createPortal(
    <div className="hh-modal" onClick={onClose}>
      <div ref={boite} tabIndex={-1} className="pa-bdg" role="dialog" aria-modal="true" aria-label={label} onClick={e => e.stopPropagation()}>
        <button type="button" className="pa-bdg-x" onClick={onClose} aria-label="Fermer"><X size={16} weight="bold" /></button>
        <div className="pa-bdg-vue">{vue}</div>
        <div className="pa-bdg-how">{children}</div>
      </div>
    </div>,
    document.body
  )
}

/** Boutons à droite : une seule option à la fois */
export function Choix<K extends string>({ titre, options, valeur, onChange }: { titre: string; options: Array<[K, string]>; valeur: K; onChange: (k: K) => void }) {
  return (
    <>
      <div className="pa-sub">{titre}</div>
      <div className="hh-tabs">
        {options.map(([k, nom]) => <button key={k} type="button" aria-pressed={k === valeur} className={k === valeur ? 'on' : undefined} onClick={() => onChange(k)}>{nom}</button>)}
      </div>
    </>
  )
}

/** Pastille sous l'aperçu : clair, sombre… */
export function Versions<K extends string>({ label, options, valeur, onChange, masque }: { label: string; options: Array<[K, string]>; valeur: K; onChange: (k: K) => void; masque?: boolean }) {
  return (
    <div className="pa-seg" role="radiogroup" aria-label={label} style={masque ? { visibility: 'hidden' } : undefined}>
      {options.map(([k, nom]) => <button key={k} type="button" role="radio" aria-checked={k === valeur} className={k === valeur ? 'on' : undefined} onClick={() => onChange(k)}>{nom}</button>)}
    </div>
  )
}

export const Etapes = ({ etapes }: { etapes: readonly string[] }) => (
  <ol className="pa-steps" key={etapes[0]}>{etapes.map(e => <li key={e}>{e}</li>)}</ol>
)

/** Copie, avec le texte affiché à l'écran si le presse-papiers est refusé */
export function useCopie() {
  const [copie, setCopie] = useState<string | null>(null)
  const [secours, setSecours] = useState<string | null>(null)
  async function copier(cle: string, texte: string, html?: string) {
    try {
      if (html && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([texte], { type: 'text/plain' }) })])
      } else await navigator.clipboard.writeText(texte)
      setSecours(null)
      setCopie(cle)
      setTimeout(() => setCopie(null), 2500)
    } catch {
      setSecours(texte)
    }
  }
  const bouton = (cle: string, texte: string, label: string, fait: string, cls = 'g', html?: string) => (
    <button type="button" className={`hh-cta ${cls}`} onClick={() => copier(cle, texte, html)}>
      {copie === cle ? <Check size={14} weight="bold" /> : cle === 'lien' ? <LinkIcon size={14} weight="bold" /> : <Copy size={14} weight="bold" />}{copie === cle ? fait : label}
    </button>
  )
  const aLaMain = secours ? <textarea className="hh-area" readOnly rows={4} value={secours} aria-label="Texte à copier" autoFocus onFocus={e => e.currentTarget.select()} /> : null
  return { bouton, aLaMain, oublier: () => setSecours(null) }
}
