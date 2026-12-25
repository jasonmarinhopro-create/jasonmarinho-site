'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import type { CalendarBlank } from '@phosphor-icons/react/dist/ssr'

type Icon = typeof CalendarBlank

/**
 * Onglets des espaces du dashboard, version du 25/12/2026 (proposition 1
 * validée par Jason, maquette https://claude.ai/artifact/D9odfT1nsTA29QaQJuCcQT) :
 * plus de fond gris, l'onglet ouvert est une pastille verte à icône jaune.
 *  - Ordinateur : dans l'en-tête (portail vers #jm-header-tabs).
 *  - Téléphone (768 px et moins) : l'en-tête garde le nom de l'espace, les
 *    onglets sont une rangée juste dessous, tous visibles, rien à faire
 *    défiler. Quatre onglets au plus. La rangée défile avec la page.
 * À poser AVANT le contenu, hors de tout bloc qui a sa propre marge.
 * Bascule à l'intérieur d'une page : components/layout/SectionTabs.tsx.
 *
 * Un onglet avec `onSelect` ne recharge pas la page (Formations : l'adresse
 * est mise à jour sur place) ; sinon c'est un lien normal.
 */
export interface HubTabItem {
  href: string
  label: string
  /** Nom plus court sur téléphone, quand le nom complet ne tient pas */
  court?: string
  /** Ce que l'onglet contient (info-bulle) */
  hint: string
  Icon: Icon
  active: boolean
  prefetch?: boolean
  onSelect?: () => void
}

type Place = 'entete' | 'rangee'
type Pos = { left: number; width: number }

// Position de la pastille gardée d'une page à l'autre : la nouvelle page la
// fait glisser depuis l'ancien onglet.
const lastPill: Record<Place, Pos | null> = { entete: null, rangee: null }

export default function HubTabBar({ tabs, label }: {
  tabs: HubTabItem[]
  /** Nom de la barre pour les lecteurs d'écran */
  label: string
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => { setSlot(document.getElementById('jm-header-tabs')) }, [])

  // La pastille part tout de suite vers l'onglet touché, sans attendre le
  // chargement de la page.
  const [clicked, setClicked] = useState<string | null>(null)
  const real = tabs.find(t => t.active)?.href ?? null
  useEffect(() => { setClicked(null) }, [real])
  const props = { tabs, label, activeHref: clicked ?? real, settled: !clicked, onPick: setClicked }

  return (
    <>
      <Rangee place="rangee" {...props} />
      {slot && createPortal(<Rangee place="entete" {...props} />, slot)}
    </>
  )
}

function Rangee({ place, tabs, label, activeHref, settled, onPick }: {
  place: Place; tabs: HubTabItem[]; label: string; activeHref: string | null; settled: boolean; onPick: (href: string) => void
}) {
  const navRef = useRef<HTMLElement | null>(null)
  const [pill, setPill] = useState<(Pos & { anim: boolean }) | null>(null)

  const mesure = useCallback((): Pos | null => {
    const el = activeHref ? navRef.current?.querySelector<HTMLElement>(`[data-href="${CSS.escape(activeHref)}"]`) : null
    // Largeur nulle : la rangée est cachée à cette taille d'écran
    return el && el.offsetWidth ? { left: el.offsetLeft, width: el.offsetWidth } : null
  }, [activeHref])

  useLayoutEffect(() => {
    const target = mesure()
    if (!target) { setPill(null); return }
    const from = lastPill[place]
    if (!pill && from && (from.left !== target.left || from.width !== target.width)) {
      setPill({ ...from, anim: false })
      requestAnimationFrame(() => requestAnimationFrame(() => setPill({ ...target, anim: true })))
    } else {
      setPill({ ...target, anim: !!pill })
    }
    // Position de l'onglet réellement ouvert : si la page change avant la fin
    // du glissé, la nouvelle barre repart de là
    if (settled) lastPill[place] = target
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeHref, tabs.length])

  // Écran tourné, fenêtre élargie, police arrivée : la pastille suit
  useEffect(() => {
    const nav = navRef.current
    if (!nav || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      const t = mesure()
      setPill(p => !t ? null : p && p.left === t.left && p.width === t.width ? p : p?.anim ? p : { ...t, anim: false })
      if (t) lastPill[place] = t
    })
    ro.observe(nav)
    return () => ro.disconnect()
  }, [mesure, place])

  // Fin du glissé : la pastille redevient fixe, prête à suivre l'écran
  const fini = () => {
    const t = mesure()
    if (t) setPill({ ...t, anim: false })
  }

  return (
    <nav ref={navRef} aria-label={label} className={`jm-tabs ${place === 'entete' ? 'jm-tabs-h' : 'jm-tabs-p'}${tabs.length < 3 ? ' duo' : ''}${pill ? ' pret' : ''}`}>
      {pill && <span aria-hidden className={`jm-tab-pill${pill.anim ? '' : ' still'}`} style={{ left: pill.left, width: pill.width }} onTransitionEnd={fini} />}
      {tabs.map(({ href, label: l, court, hint, Icon, prefetch, onSelect }) => {
        const active = href === activeHref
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
              onPick(href)
              if (onSelect) { e.preventDefault(); onSelect() }
            }}
            aria-current={active ? 'page' : undefined}
            className={`jm-tab${active ? ' on' : ''}`}
          >
            <Icon size={20} weight={active ? 'fill' : 'regular'} />
            <span>{place === 'rangee' ? court ?? l : l}</span>
          </Link>
        )
      })}
    </nav>
  )
}
