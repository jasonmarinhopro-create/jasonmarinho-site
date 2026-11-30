'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import type { CalendarBlank } from '@phosphor-icons/react/dist/ssr'

type Icon = typeof CalendarBlank

/**
 * Onglets des espaces du dashboard (23/11/2026, Jason : « que tous les autres
 * endroits aient la même direction artistique avec le titre et quelques
 * mots »). Modèle : les onglets Actualités / Guide LCD (VeilleTabBar) :
 * une icône, un titre et une ligne qui dit à quoi sert l'onglet, posés à
 * gauche sous l'en-tête. Utilisé par S'informer, Calendrier, Trouver des
 * voyageurs, Partenaires, Mes finances et Formations.
 *
 * Un onglet avec `onSelect` ne recharge pas la page (Formations : l'adresse
 * est mise à jour sur place) ; sinon c'est un lien normal.
 * Sous 560 px, la ligne d'explication est masquée (`.jm-veille-hint`).
 */
export interface HubTabItem {
  href: string
  label: string
  hint: string
  Icon: Icon
  active: boolean
  prefetch?: boolean
  onSelect?: () => void
}

// Position de la pastille des onglets de l'en-tête, gardée d'une page à
// l'autre : la nouvelle page la fait glisser depuis l'ancien onglet.
let lastPill: { left: number; width: number } | null = null

export default function HubTabBar({ tabs, label, flush = false }: {
  tabs: HubTabItem[]
  /** Nom de la barre pour les lecteurs d'écran */
  label: string
  /** Sans marge latérale et dans la page (filtre interne, ex. métiers de l'admin) */
  flush?: boolean
}) {
  // 30/11/2026 (proposition B validée par Jason) : les onglets d'un espace
  // montent dans la barre blanche de l'en-tête, à la place du titre (qui
  // était écrit deux fois). Les onglets « flush » restent dans la page.
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (flush) return
    setSlot(document.getElementById('jm-header-tabs'))
  }, [flush])

  // Pastille qui glisse (30/11/2026, Jason : « des animations smooth, là
  // c'est sec ») : elle part tout de suite vers l'onglet cliqué, sans
  // attendre le chargement de la page.
  const navRef = useRef<HTMLElement | null>(null)
  const [clicked, setClicked] = useState<string | null>(null)
  const [pill, setPill] = useState<{ left: number; width: number; anim: boolean } | null>(null)
  const activeHref = clicked ?? tabs.find(t => t.active)?.href ?? null
  useEffect(() => { setClicked(null) }, [tabs.find(t => t.active)?.href])
  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav || !activeHref) return
    const el = nav.querySelector<HTMLElement>(`[data-href="${CSS.escape(activeHref)}"]`)
    if (!el) return
    const target = { left: el.offsetLeft, width: el.offsetWidth }
    if (!pill && lastPill && (lastPill.left !== target.left || lastPill.width !== target.width)) {
      setPill({ ...lastPill, anim: false })
      requestAnimationFrame(() => requestAnimationFrame(() => setPill({ ...target, anim: true })))
    } else {
      setPill({ ...target, anim: !!pill })
    }
    // Position de l'onglet réellement ouvert : si la page change avant la fin
    // du glissé, la nouvelle barre repart de là
    if (!clicked) lastPill = target
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot, activeHref])

  if (!flush) {
    if (!slot) return null
    return createPortal(
      <nav className="jm-htabs" aria-label={label} ref={navRef}>
        {pill && <span aria-hidden className={`jm-htab-pill${pill.anim ? '' : ' still'}`} style={{ left: pill.left, width: pill.width }} />}
        {tabs.map(({ href, label: l, hint, Icon, active: isActive, prefetch, onSelect }) => {
          const active = activeHref ? href === activeHref : isActive
          return (
          <Link
            key={href}
            href={href}
            prefetch={prefetch}
            scroll={!onSelect}
            title={hint}
            data-href={href}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
              setClicked(href)
              if (onSelect) { e.preventDefault(); onSelect() }
            }}
            aria-current={active ? 'page' : undefined}
            className={`jm-htab${active ? ' on' : ''}`}
          >
            <Icon size={15} weight={active ? 'fill' : 'regular'} />
            <span>{l}</span>
          </Link>
          )
        })}
      </nav>,
      slot,
    )
  }

  return (
    <nav style={{ ...s.wrap, padding: 0 }} aria-label={label}>
      <div style={s.bar} className="jm-veille-tabs">
        {tabs.map(({ href, label: l, hint, Icon, active, prefetch, onSelect }) => (
          <Link
            key={href}
            href={href}
            prefetch={prefetch}
            scroll={!onSelect}
            onClick={onSelect ? (e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
              e.preventDefault()
              onSelect()
            } : undefined}
            aria-current={active ? 'page' : undefined}
            style={{
              ...s.tab,
              border: active ? '1px solid var(--border)' : '1px solid transparent',
              background: active ? 'var(--surface)' : 'transparent',
              boxShadow: active ? 'var(--card-shadow)' : 'none',
            }}
          >
            <span style={{ ...s.icon, color: active ? 'var(--accent-text)' : 'var(--text-3)', background: active ? 'var(--accent-bg)' : 'transparent' }}>
              <Icon size={16} weight={active ? 'fill' : 'regular'} />
            </span>
            <span style={s.text}>
              <span style={{ ...s.label, color: active ? 'var(--text)' : 'var(--text-2)' }}>{l}</span>
              <span style={s.hint} className="jm-veille-hint">{hint}</span>
            </span>
          </Link>
        ))}
      </div>
    </nav>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { padding: '20px var(--dash-page-px) 0' },
  bar: {
    display: 'inline-flex', gap: 4, padding: 4,
    background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 14,
    maxWidth: '100%', overflowX: 'auto', scrollbarWidth: 'none',
  },
  tab: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '8px 16px 8px 8px', borderRadius: 10,
    textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0,
    transition: 'background 0.15s, box-shadow 0.15s, border 0.15s',
  },
  icon: {
    width: 30, height: 30, borderRadius: 8, flexShrink: 0,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  },
  text: { display: 'flex', flexDirection: 'column', lineHeight: 1.2 },
  label: { fontSize: 14, fontWeight: 600 },
  hint: { fontSize: 11.5, color: 'var(--text-3)', marginTop: 2 },
}
