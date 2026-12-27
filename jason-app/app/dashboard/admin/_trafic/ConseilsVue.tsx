'use client'

import { useContext } from 'react'
import { Check } from '@phosphor-icons/react/dist/ssr'
import type { TraficData } from '@/lib/visibility/trafic'
import { AllerCtx, Conseils, ToutVaBien } from './parts'

export default function ConseilsVue({ d }: { d: TraficData }) {
  const { marquer } = useContext(AllerCtx)
  const l = d.conseils
  return (
    <>
      {l.length > 0 ? (
        <section className="tf-c tf-12">
          <h1 className="tf-t">Mes conseils</h1>
          <p className="tf-txt">Du plus utile au moins urgent. Quand c’est corrigé, touche « C’est fait » : je n’en reparle pas avant un moment.</p>
          <div style={{ marginTop: 16 }}><Conseils l={l} tous /></div>
        </section>
      ) : <section className="tf-c tf-12 tf-fa1 tf-bien"><h1 className="tf-lb">Mes conseils</h1><div className="mi"><ToutVaBien d={d} /></div></section>}
      {d.conseilsFaits.length > 0 && (
        <section className="tf-c tf-12">
          <h2 className="tf-h">Déjà faits</h2>
          {d.conseilsFaits.map(c => <div key={c.ref} className="tf-fait"><Check size={17} weight="bold" aria-hidden="true" /><span>{c.titre}</span><button type="button" className="tf-ch" onClick={() => marquer(c, false)}>Remettre</button></div>)}
        </section>
      )}
    </>
  )
}
