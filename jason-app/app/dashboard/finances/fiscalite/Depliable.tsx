'use client'

// Bloc replié, ouvert tout seul quand on arrive par son ancre (#facture-electronique)
import { useEffect, useRef, useState } from 'react'
import { CaretDown } from '@phosphor-icons/react/dist/ssr'

export default function Depliable({ ancre, titre, texte, children }: { ancre: string; titre: string; texte: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const voir = () => { if (window.location.hash === `#${ancre}`) { setOpen(true); setTimeout(() => ref.current?.scrollIntoView({ block: 'start' }), 60) } }
    voir()
    window.addEventListener('hashchange', voir)
    return () => window.removeEventListener('hashchange', voir)
  }, [ancre])
  return (
    <section className="mf-c" ref={ref} id={`bloc-${ancre}`}>
      <button type="button" className="mf-li" style={{ padding: 0 }} aria-expanded={open} onClick={() => setOpen(v => !v)}>
        <span className="mf-x"><h2>{titre}</h2><small>{texte}</small></span>
        <CaretDown size={18} style={{ transition: 'transform .25s', transform: open ? 'rotate(180deg)' : undefined }} />
      </button>
      {open && children}
    </section>
  )
}
