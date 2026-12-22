'use client'

// Parties vivantes de l'Accueil des pros : vues jour par jour avec infobulle,
// et lien de la fiche à copier ou envoyer.
import { useState } from 'react'
import { Copy, Check, WhatsappLogo, EnvelopeSimple } from '@phosphor-icons/react/dist/ssr'

export function ViewsColumns({ days }: { days: Array<{ day: string; views: number }> }) {
  const [on, setOn] = useState<number | null>(null)
  const max = Math.max(1, ...days.map(d => d.views))
  const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
  return (
    <div className="hh-cols" onMouseLeave={() => setOn(null)}>
      {days.map((d, i) => (
        <button key={d.day} type="button" className={`hh-col${on === i ? ' on' : ''}`}
          onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(c => (c === i ? null : c))} onClick={() => setOn(i)}
          aria-label={`${fmt(d.day, { weekday: 'long', day: 'numeric', month: 'long' })} : ${d.views} vue${d.views > 1 ? 's' : ''}`}>
          <b className={i === days.length - 1 ? 'cur' : undefined} style={{ height: `${Math.max(d.views ? 6 : 2, (d.views / max) * 100)}%`, animationDelay: `${0.4 + i * 0.03}s` }} />
          <span>{fmt(d.day, { weekday: 'narrow' })}</span>
          {on === i && (
            <span className={`hh-ctip${i >= days.length / 2 ? ' r' : ''}`} role="status">
              <strong>{fmt(d.day, { weekday: 'long', day: 'numeric', month: 'short' })}</strong>
              <span>{d.views} vue{d.views > 1 ? 's' : ''}</span>
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

export function ShareFiche({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  const msg = `Voici ma fiche : ${url}`
  return (
    <div className="hh-int">
      <div className="hh-url">
        <span>{url.replace(/^https:\/\//, '')}</span>
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500) } catch {} }}>
          {copied ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />}{copied ? 'Copié' : 'Copier'}
        </button>
      </div>
      <div className="hh-chips">
        <a className="hh-cta l" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer"><WhatsappLogo size={14} weight="bold" /> WhatsApp</a>
        <a className="hh-cta l" href={`mailto:?subject=${encodeURIComponent('Ma fiche')}&body=${encodeURIComponent(msg)}`}><EnvelopeSimple size={14} weight="bold" /> E-mail</a>
      </div>
    </div>
  )
}
