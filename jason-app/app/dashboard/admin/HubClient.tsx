'use client'

// Petites animations de la Vue d'ensemble (22/12/2026) : chiffres qui
// montent à l'ouverture et page vue en direct qui défile. Le serveur rend
// déjà la valeur finale : sans JavaScript, ou si l'appareil demande moins
// d'animations, rien ne bouge.

import { useEffect, useRef, useState } from 'react'

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function CountUp({ value, delay = 350 }: { value: number; delay?: number }) {
  const [shown, setShown] = useState(value)
  const raf = useRef(0)
  useEffect(() => {
    if (reduced() || value <= 0) { setShown(value); return }
    setShown(0)
    let start = 0
    const tick = (t: number) => {
      if (!start) start = t
      const p = Math.min(1, (t - start) / 1100)
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    const id = window.setTimeout(() => { raf.current = requestAnimationFrame(tick) }, delay)
    return () => { window.clearTimeout(id); cancelAnimationFrame(raf.current) }
  }, [value, delay])
  // Espace insécable normale : la fine (U+202F) n'existe pas dans Fraunces
  return <>{shown.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')}</>
}

export function LivePages({ pages }: { pages: string[] }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (pages.length < 2 || reduced()) return
    const id = window.setInterval(() => setI(n => (n + 1) % pages.length), 2600)
    return () => window.clearInterval(id)
  }, [pages.length])
  if (!pages.length) return null
  return <span key={i} className="ov-rot">{pages[i % pages.length]}</span>
}

// ── Colonnes du trafic : le chiffre de chaque jour au survol ou au toucher
// (22/12/2026, Jason : « mettre la souris sur mercredi, jeudi pour avoir des
// chiffres »). Sans JavaScript, le titre de la colonne donne le même chiffre.
export interface TrafficDay { key: string; short: string; full: string; visitors: number; prev: number; signups: number; today: boolean }

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('fr-FR')} ${n > 1 ? many : one}`

export function TrafficColumns({ days }: { days: TrafficDay[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(1, ...days.map(d => d.visitors))
  return (
    <div className="ov-cols ov-int" aria-label="Visiteurs des 7 derniers jours" onMouseLeave={() => setActive(null)}>
      {days.map((d, i) => (
        <button key={d.key} type="button" className={active === i ? 'on' : undefined}
          title={`${d.full} : ${plural(d.visitors, 'visiteur')}`}
          onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
          onClick={() => setActive(a => (a === i ? null : i))}>
          {active === i && (
            <span className={`ov-tip${i >= days.length / 2 ? ' r' : ''}`} role="status">
              <strong>{d.full}</strong>
              <span>{plural(d.visitors, 'visiteur')}</span>
              {d.signups > 0 && <span>{plural(d.signups, 'inscrit')}</span>}
              <em>sem. d’avant : {d.prev.toLocaleString('fr-FR')}</em>
            </span>
          )}
          <b className={d.today ? 'today' : undefined} style={{ height: `${Math.max(4, (d.visitors / max) * 100)}%`, animationDelay: `${0.7 + i * 0.07}s` }} />
          <span className="ov-dl">{d.short}</span>
        </button>
      ))}
    </div>
  )
}

// ── Semaine des réseaux sociaux : un jour cliqué montre ses publications
// (22/12/2026, Jason : « je peux pas cliquer sur les différents jours »).
export interface SocialDayView {
  day: string; short: string; num: number; done: number; failed: number; today: boolean
  posts: Array<{ time: string; platforms: string; excerpt: string; status: 'ok' | 'ko' | 'partiel' | 'prevu' }>
}
const STATUS_TXT = { ok: 'publiée', ko: 'échec', partiel: 'en partie', prevu: 'prévue' } as const

export function SocialDays({ week, summary }: { week: SocialDayView[]; summary: string }) {
  const [sel, setSel] = useState<number | null>(null)
  const d = sel === null ? null : week[sel]
  return (
    <>
      <div className="ov-week ov-int" role="group" aria-label="Choisir un jour">
        {week.map((w, i) => (
          <button key={w.day} type="button" aria-pressed={sel === i}
            className={[w.today ? 'today' : '', sel === i ? 'sel' : ''].filter(Boolean).join(' ') || undefined}
            onClick={() => setSel(s => (s === i ? null : i))}>
            {w.short}<b>{w.num}</b>
            <span className="ov-pips">{w.done === 0 ? <i className={w.failed > 0 ? 'ko' : 'none'} /> : Array.from({ length: Math.min(w.done, 3) }, (_, k) => <i key={k} className={w.failed > k ? 'ko' : undefined} />)}</span>
          </button>
        ))}
      </div>
      {d ? (
        <div className="ov-daylist ov-int">
          {d.posts.length === 0 ? <div className="ov-note">Aucune publication ce jour-là</div> : d.posts.map((p, k) => (
            <div key={k} className="ov-post">
              <span className="ov-pt">{p.time}</span>
              <span className="ov-px"><b>{p.platforms || 'Réseaux'}</b>{p.excerpt ? ` · ${p.excerpt}` : ''}</span>
              <span className={`ov-ps ${p.status}`}>{STATUS_TXT[p.status]}</span>
            </div>
          ))}
        </div>
      ) : <div className="ov-note">{summary} · clique sur un jour pour le détail</div>}
    </>
  )
}
