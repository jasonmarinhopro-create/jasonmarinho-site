'use client'

// Le message prêt à partir. Ce que l'app ignore se tape directement dedans.
import type { Morceau } from '@/lib/messages/compose'
import { nomInfo } from '@/lib/messages/textes'

export default function BulleRemplir({ morceaux, tape, onTape }: { morceaux: Morceau[]; tape: Record<string, string>; onTape: (k: string, v: string) => void }) {
  const vus = new Set<string>()
  return (
    <div className="me-bu">{morceaux.map((m, i) => {
      if (m.t === 'text') return m.v
      if (m.t === 'fill') return <b key={i}>{m.v}</b>
      // Une info demandée deux fois ne se tape qu'une fois
      if (vus.has(m.v)) return <b key={i}>{tape[m.v]?.trim() || '…'}</b>
      vus.add(m.v)
      const nom = nomInfo(m.v), val = tape[m.v] ?? ''
      return <input key={i} data-trou={m.v} aria-label={nom} placeholder={nom} value={val} onChange={e => onTape(m.v, e.target.value)} style={{ width: `${Math.min(30, Math.max(nom.length, val.length) + 3)}ch` }} />
    })}</div>
  )
}
export const completer = (m: Morceau[], tape: Record<string, string>) => m.map(x => x.t === 'trou' ? tape[x.v]?.trim() || x.v : x.v).join('')
