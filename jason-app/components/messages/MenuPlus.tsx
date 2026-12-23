'use client'

import { useEffect, useRef, useState } from 'react'
import { DotsThree } from '@phosphor-icons/react/dist/ssr'

export type ChoixPlus = { label: string; Icon: React.ElementType; onClick: () => void; danger?: boolean }

/** Le bouton « … » et ses choix. Se ferme au clic à côté et avec Échap. */
export default function MenuPlus({ choix, disabled }: { choix: ChoixPlus[]; disabled?: boolean }) {
  const [ouvert, setOuvert] = useState(false)
  const boite = useRef<HTMLDivElement>(null)
  const bouton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!ouvert) return
    const dehors = (e: PointerEvent) => { if (!boite.current?.contains(e.target as Node) && !bouton.current?.contains(e.target as Node)) setOuvert(false) }
    const echap = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOuvert(false); bouton.current?.focus() } }
    document.addEventListener('pointerdown', dehors); document.addEventListener('keydown', echap)
    return () => { document.removeEventListener('pointerdown', dehors); document.removeEventListener('keydown', echap) }
  }, [ouvert])
  if (!choix.length) return null
  return (
    <>
      <button ref={bouton} type="button" className="me-mo" disabled={disabled} aria-label="Autres choix" aria-expanded={ouvert} onClick={() => setOuvert(o => !o)}><DotsThree size={24} weight="bold" /></button>
      {ouvert && <div className="me-pop" ref={boite}>{choix.map(c => <button type="button" key={c.label} className={c.danger ? 'del' : undefined} onClick={() => { setOuvert(false); c.onClick() }}><c.Icon size={18} />{c.label}</button>)}</div>}
    </>
  )
}
