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

/** Dessin d'un logement (les photos ont été retirées à la demande de Jason, 05/10/2026) */
export function DessinLogement({ type, h = 170 }: { type?: string | null; h?: number }) {
  const maison = ['maison', 'villa', 'gite', 'chambres-hotes'].includes(type ?? '')
  return (
    <svg className="mf-mz" viewBox={`0 0 400 ${h}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx="330" cy="46" r="24" fill="#FFD56B" /><path d="M0 130Q90 84 190 122T400 104V240H0z" fill="#A9D0C3" />
      {maison ? (
        <g><path d="M118 240V94L200 40l82 54v146z" fill="#F7FAF8" /><path d="M104 100 200 34l96 66-9 13-87-59-87 59z" fill="#004C3F" /><rect x="184" y="140" width="34" height="60" rx="4" fill="#2E7A66" /><rect x="138" y="122" width="28" height="28" rx="4" fill="#FFE9AE" /><rect x="236" y="122" width="28" height="28" rx="4" fill="#FFE9AE" /><rect x="246" y="48" width="16" height="30" fill="#00261F" /></g>
      ) : (
        <g><rect x="128" y="30" width="144" height="210" rx="6" fill="#F7FAF8" /><rect x="118" y="22" width="164" height="14" rx="4" fill="#004C3F" />
          {[0, 1, 2].map(a => [0, 1].map(b => <rect key={`${a}${b}`} x={148 + a * 40} y={52 + b * 42} width="24" height="28" rx="3" fill={a === 1 && b === 0 ? '#FFD56B' : '#A9D0C3'} />))}
          <rect x="186" y="140" width="30" height="60" rx="4" fill="#2E7A66" /></g>
      )}
      <path d="M0 162Q120 144 230 158T400 150V240H0z" fill="#2E7A66" /><circle cx="66" cy="132" r="22" fill="#0A5A4A" /><rect x="63" y="140" width="6" height="24" fill="#00261F" /><circle cx="352" cy="136" r="17" fill="#0A5A4A" /><rect x="349" y="142" width="6" height="20" fill="#00261F" />
    </svg>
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
