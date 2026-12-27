'use client'

import { useEffect, useRef } from 'react'
import { X } from '@phosphor-icons/react/dist/ssr'
import { fmtInt } from '@/lib/visibility/admin-rules'
import type { Ligne } from '@/lib/visibility/trafic'
import { Gras } from './parts'

const place = (n: number) => (n === 1 ? '1re' : `${n}e`)

/** Le détail d'une ville, d'une page, d'une source… dans une fenêtre, sans allonger la page. */
export default function Fenetre({ l, unite, fermer }: { l: Ligne; unite: string; fermer: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal() }, [])
  const f = (n: number) => (l.place ? place(n) : fmtInt(n))
  return (
    <dialog ref={ref} className="tf-w" aria-labelledby="tf-w-t" onClose={fermer} onClick={e => { if (e.target === ref.current) ref.current?.close() }}>
      <div className="tf-wi">
        <button type="button" className="tf-wx" aria-label="Fermer" onClick={() => ref.current?.close()}><X size={18} weight="bold" /></button>
        <h2 id="tf-w-t" className="tf-t">{l.nom}</h2>
        <p className="tf-txt">{l.sous}</p>
        <div className="tf-wn">
          <div><b>{f(l.n)}</b><span>{l.place ? 'place dans Google' : `${unite} sur la période`}</span></div>
          {l.avant !== null && <div className="av"><b>{f(l.avant)}</b><span>juste avant</span></div>}
        </div>
        {!!l.faits?.length && <ul className="tf-wf">{l.faits.map(x => <li key={x}><Gras t={x} /></li>)}</ul>}
        {!!l.recherches?.length && (
          <>
            <h3 className="tf-wh">Ce que les gens tapent dans Google</h3>
            <ul className="tf-q">{l.recherches.map(x => <li key={x.q}><span>{x.q}</span><span>{place(x.place)} place, vue {fmtInt(x.vues)} fois{x.clics ? `, ${fmtInt(x.clics)} clic${x.clics > 1 ? 's' : ''}` : ''}</span></li>)}</ul>
          </>
        )}
        {!!l.liens?.length && <div className="tf-lk">{l.liens.map(x => <a key={x.href} href={x.href} target="_blank" rel="noopener" className="tf-ch">{x.label}</a>)}</div>}
      </div>
    </dialog>
  )
}
