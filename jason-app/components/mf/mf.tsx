// Cadre et petits éléments de Mes finances, Mes logements et Outils (25/12/2026).
import type { ReactNode } from 'react'
import InlineStyle from '@/components/ui/InlineStyle'
import { MF_CSS } from './mf-css'
import { FORM_CSS } from './form-css'

export function MfPage({ children }: { children: ReactNode }) {
  return <div className="mf"><InlineStyle css={MF_CSS + FORM_CSS} />{children}</div>
}

export function Tete({ t, children }: { t: ReactNode; children?: ReactNode }) {
  return <div className="mf-ti"><h2>{t}</h2>{children}</div>
}

/** Ton prix et celui de la ville sur la même règle, sans que les deux textes sortent du cadre */
export function Echelle({ toi, ville, nomVille }: { toi: string; ville: string; nomVille: string }) {
  const n = (v: string) => Number(v.replace(/\D/g, '')) || 0
  const a = n(toi), b = n(ville), max = Math.max(a, b, 1)
  const pos = (v: number) => `${Math.max(20, Math.min(78, (v / max) * 78))}%`
  return (
    <div className="mf-ech">
      <span className="t" style={{ left: pos(a) }}><b>{toi}</b> toi</span>
      <span className="m" style={{ left: pos(b) }}><b>{ville}</b> {nomVille}</span>
    </div>
  )
}


/** Les 14 prochaines nuits. `depart` = jour du départ (dernière nuit + 1). */
export function Bande14({ stays, today }: { stays: Array<{ arrive: string; depart: string }>; today: string }) {
  const jour = (n: number) => { const [y, m, d] = today.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10) }
  return (
    <div className="mf-nu" role="img" aria-label={`Les 14 prochaines nuits : ${Array.from({ length: 14 }, (_, k) => jour(k)).filter(d => stays.some(s => s.arrive <= d && d < s.depart)).length} déjà réservées`}>
      {Array.from({ length: 14 }, (_, k) => {
        const d = jour(k), s = stays.find(x => x.arrive <= d && d < x.depart)
        const cls = s ? `o${k === 0 || s.arrive === d ? ' d' : ''}${k === 13 || jour(k + 1) >= s.depart ? ' e' : ''}` : ''
        return <div key={d} className={cls}>{Number(d.slice(8))}<i /></div>
      })}
    </div>
  )
}
