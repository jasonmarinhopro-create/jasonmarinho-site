'use client'

// L'app ne devine jamais qu'un logement est géré en conciergerie : elle demande
// une fois, quand la fiche porte un autre nom (Jason, 25/12/2026).
import { useState, useTransition } from 'react'
import { UserCircle } from '@phosphor-icons/react/dist/ssr'
import { repondreConciergerie } from '../reglages-actions'

export default function QuestionConciergerie({ logements }: { logements: { id: string; nom: string; proprietaire: string }[] }) {
  const [faits, setFaits] = useState<string[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [, start] = useTransition()
  const l = logements.find(x => !faits.includes(x.id))
  if (!l) return null
  function repondre(oui: boolean) {
    const id = l!.id
    setFaits(f => [...f, id]); setErr(null)
    start(async () => { const r = await repondreConciergerie(id, oui); if (r.error) { setFaits(f => f.filter(x => x !== id)); setErr(r.error) } })
  }
  return (
    <section className="mf-c">
      <div className="mf-li" style={{ alignItems: 'flex-start', padding: 0, border: 0 }}>
        <span className="mf-ic w"><UserCircle size={19} /></span>
        <div className="mf-x">
          <b style={{ fontWeight: 600 }}>Tu gères {l.nom} en conciergerie&nbsp;?</b>
          <small>La fiche est au nom de {l.proprietaire}. Pour l&apos;instant, je compte cet argent comme le tien.</small>
          <div className="mf-wr" style={{ gap: 8, marginTop: 10 }}>
            <button type="button" className="mf-cta g" onClick={() => repondre(false)}>Non, l&apos;argent est à moi</button>
            <button type="button" className="mf-cta l" onClick={() => repondre(true)}>Oui, je touche des honoraires</button>
          </div>
          {err && <span className="mf-err" role="alert">{err}</span>}
        </div>
      </div>
    </section>
  )
}
