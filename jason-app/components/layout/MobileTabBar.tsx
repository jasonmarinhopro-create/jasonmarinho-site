'use client'

// Barre du bas sur téléphone (29/11/2026, version A validée par Jason).
// - Sous 768 px seulement (même seuil que le menu tiroir) ; l'ordinateur ne change pas.
// - « + » au milieu, enfoncé dans la barre : encoche arrondie avec 6 px d'écart.
// - Pastille qui glisse sous l'onglet actif ; animations courtes, sans rebond
//   (Jason : « léger, ne pas donner mal à la tête »), coupées si le téléphone
//   demande de réduire les animations.
// - Barre flottante (01/12/2026). Le « + » et « Plus » ouvrent des fenêtres
//   collées à la barre, avec une encoche autour du « + » (BarPopover.tsx) ;
//   le « + » tourne en croix quand sa fenêtre est ouverte.
// - Masquée en admin, en aperçu admin d'une fiche pro (?id=) et quand le
//   clavier est ouvert ; les leçons en plein écran passent par-dessus (z-index).
// Onglets et actions : lib/nav/mobile-tabs.ts (testé).

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  HouseSimple, CalendarBlank, GraduationCap, List, Plus, Tray, AddressBook, CalendarCheck,
  IdentificationCard, MapTrifold, Calculator, Signature, Users, ShieldCheck, CurrencyEur, House,
  Receipt, UserPlus, ShareNetwork, PresentationChart, X, SquaresFour, UsersThree,
  ChartLineUp, Binoculars, LinkSimple, Heartbeat, ChartBar, Camera, Buildings,
} from '@phosphor-icons/react/dist/ssr'
import { mobileNav, activeTab, moreSections, type TabIcon, type ActionIcon } from '@/lib/nav/mobile-tabs'
import MobileMore from './MobileMore'
import BarPopover from './BarPopover'
import type { UserSpace } from '@/lib/queries/spaces'
import type { ProKind } from '@/lib/pros/metiers'
import InlineStyle from '@/components/ui/InlineStyle'

type Icon = typeof HouseSimple
const TAB_ICONS: Record<TabIcon, Icon> = {
  home: HouseSimple, calendar: CalendarBlank, formations: GraduationCap, fiche: IdentificationCard,
  demandes: Tray, clients: AddressBook, menages: CalendarCheck, villes: MapTrifold, rentabilite: Calculator,
  overview: SquaresFour, qg: ShieldCheck, users: UsersThree, stats: ChartBar,
}
const ACTION_ICONS: Record<ActionIcon, Icon> = {
  reservation: CalendarBlank, contrat: Signature, voyageur: Users, verifier: ShieldCheck, finances: CurrencyEur,
  logement: House, devis: Receipt, client: UserPlus, partager: ShareNetwork, stats: PresentationChart,
  ventes: ChartLineUp, trafic: Binoculars, provenance: LinkSimple, sante: Heartbeat,
  hotes: House, pros: Camera, investisseurs: Buildings,
}

/** Champ qui ouvre le clavier du téléphone */
function opensKeyboard(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  if (el.isContentEditable) return true
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true
  if (el instanceof HTMLInputElement) return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'file', 'color', 'image'].includes(el.type)
  return false
}

export default function MobileTabBar({ contratsTodo = 0, hasLogement, demandes, pathnameForPreview, userName, planLabel, spaces, isAdmin, hasNewActualites, proNewActus, onSignOut, qgCount = 0 }: {
  qgCount?: number
  userName?: string
  planLabel?: string
  spaces?: UserSpace[]
  isAdmin?: boolean
  hasNewActualites?: boolean
  proNewActus?: Partial<Record<string, boolean>>
  onSignOut: () => void
  /** Aperçus et tests seulement : adresse à simuler */
  pathnameForPreview?: string
  contratsTodo?: number
  hasLogement?: boolean
  demandes?: Partial<Record<ProKind, number>>
}) {
  const current = usePathname()
  const pathname = pathnameForPreview ?? current ?? '/dashboard'
  const [sheet, setSheet] = useState(false)
  const [more, setMore] = useState(false)
  const [keyboard, setKeyboard] = useState(false)
  const [preview, setPreview] = useState(false)

  const nav = useMemo(() => mobileNav(pathname, { contratsTodo, hasLogement, demandes, qgCount }), [pathname, contratsTodo, hasLogement, demandes, qgCount])
  // Pastille qui part dès le toucher (01/12/2026, Jason : « le petit smooth de
  // l'ordinateur »), sans attendre la page suivante
  const [tapped, setTapped] = useState<number | null>(null)
  useEffect(() => { setTapped(null) }, [pathname])
  const active = nav ? (more ? 3 : tapped ?? activeTab(nav, pathname)) : -1
  const shown = !!nav && !preview

  // Aperçu admin d'une fiche pro (?id=) : les onglets mèneraient à la fiche de l'admin
  useEffect(() => {
    setPreview(pathname.startsWith('/dashboard/ma-fiche-') && new URLSearchParams(window.location.search).has('id'))
    setSheet(false)
    setMore(false)
  }, [pathname])

  // Espace réservé en bas des pages et éléments fixés relevés (app/globals.css)
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('jm-tabbar-on', shown)
    return () => root.classList.remove('jm-tabbar-on')
  }, [shown])

  // Clavier ouvert : la barre s'efface
  useEffect(() => {
    let t: number | undefined
    const onIn = (e: FocusEvent) => { if (opensKeyboard(e.target)) { window.clearTimeout(t); setKeyboard(true) } }
    const onOut = () => { t = window.setTimeout(() => setKeyboard(opensKeyboard(document.activeElement)), 120) }
    document.addEventListener('focusin', onIn)
    document.addEventListener('focusout', onOut)
    return () => { document.removeEventListener('focusin', onIn); document.removeEventListener('focusout', onOut); window.clearTimeout(t) }
  }, [])

  useEffect(() => {
    if (!sheet) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheet])

  if (!shown || !nav) return null
  const single = nav.actions.length === 1 ? nav.actions[0] : null
  // Colonnes : 2 onglets, le « + » (84 px), 1 onglet, Plus
  const left = (i: number) => `calc(${i} * (100% - 84px) / 4 + ${i >= 2 ? '84px' : '0px'} + (100% - 84px) / 8 - 26px)`
  const slots = [nav.tabs[0], nav.tabs[1], null, nav.tabs[2]]

  const spaceKey: UserSpace['key'] | 'admin' = nav.space.kind === 'pro' ? nav.space.pro : nav.space.kind
  return (
    <>
      <InlineStyle css={CSS} />
      <MobileMore
        open={more}
        onClose={() => setMore(false)}
        sections={moreSections(nav.space, { contratsTodo, hasNewActualites, proNewActus: nav.space.kind === 'pro' ? !!proNewActus?.[nav.space.pro] : false })}
        userName={userName}
        planLabel={planLabel}
        spaces={spaces}
        currentSpace={spaceKey}
        isAdmin={isAdmin}
        onSignOut={onSignOut}
      />
      <div className={`jm-tb-dim${sheet || more ? ' on' : ''}`} onClick={() => { setSheet(false); setMore(false) }} aria-hidden />
      {!single && (
        <BarPopover open={sheet} label={nav.sheetTitle ?? 'Que veux-tu faire ?'} className="jm-tb-sheet">
          <span className="jm-tb-sheet-t">{nav.sheetTitle ?? 'Que veux-tu faire ?'}</span>
          <div className="jm-tb-acts">
            {nav.actions.map(a => {
              const I = ACTION_ICONS[a.icon]
              return (
                <Link key={a.href} href={a.href} prefetch={false} className="jm-tb-act" tabIndex={sheet ? 0 : -1} onClick={() => setSheet(false)}>
                  <span className="jm-tb-act-i"><I size={17} weight="bold" /></span>
                  <span className="jm-tb-act-l">{a.label}</span>
                  <span className="jm-tb-act-h">{a.hint}</span>
                </Link>
              )
            })}
          </div>
        </BarPopover>
      )}

      <nav className={`jm-tb${keyboard ? ' kb' : ''}`} aria-label="Navigation principale">
        <div className="jm-tb-shape" aria-hidden>
          <span className="jm-tb-side" />
          <svg className="jm-tb-notch" width="84" height="60" viewBox="0 0 84 60">
            <path className="f" d="M0 0 H4 Q11 0 12.07 6 A30 30 0 0 0 71.93 6 Q73 0 80 0 H84 V60 H0 Z" />
            <path className="l" d="M0 0.5 H4 Q11 0.5 12.07 6 A30 30 0 0 0 71.93 6 Q73 0.5 80 0.5 H84" />
            <path className="l" d="M0 59.5 H84" />
          </svg>
          <span className="jm-tb-side" />
        </div>
        <span className="jm-tb-pill" style={{ left: left(active), opacity: active >= 0 ? 1 : 0 }} aria-hidden />
        <div className="jm-tb-row">
          {slots.map((t, i) => {
            if (!t) return <span key="gap" />
            const idx = i > 2 ? 2 : i
            const I = TAB_ICONS[t.icon]
            const on = active === idx
            return (
              <Link key={t.href} href={t.href} className={`jm-tb-tab${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => { setSheet(false); setMore(false); setTapped(idx) }}>
                <span className="jm-tb-ic">
                  <I size={22} weight={on ? 'fill' : 'regular'} />
                  {!!t.count && <span className="jm-tb-count">{t.count > 9 ? '9+' : t.count}</span>}
                </span>
                <span className="jm-tb-l">{t.label}</span>
              </Link>
            )
          })}
          <button type="button" className={`jm-tb-tab${active === 3 ? ' on' : ''}`} onClick={() => { setSheet(false); setMore(m => !m) }} aria-expanded={more} aria-label={nav.plusDot ? 'Plus (contrats à traiter)' : 'Plus'}>
            <span className="jm-tb-ic">
              <List size={22} weight={active === 3 ? 'bold' : 'regular'} />
              {nav.plusDot && <span className="jm-tb-dot" />}
            </span>
            <span className="jm-tb-l">Plus</span>
          </button>
        </div>
        {single ? (
          <Link href={single.href} prefetch={false} className="jm-tb-fab" aria-label={single.label}>
            <Plus size={24} weight="bold" />
          </Link>
        ) : (
          <button type="button" className={`jm-tb-fab${sheet ? ' open' : ''}`} onClick={() => { setMore(false); setSheet(o => !o) }} aria-expanded={sheet} aria-label={sheet ? 'Fermer' : (nav.sheetTitle ?? 'Que veux-tu faire ?')}>
            {/* Le « + » tourne en croix (01/12/2026, Jason : « animation smooth du + qui devient un x ») ;
                les autres icônes du milieu laissent la place à la croix en tournant */}
            {!nav.center || nav.center === 'plus' ? (
              <span className="jm-tb-fab-i rot"><Plus size={24} weight="bold" /></span>
            ) : (
              <>
                <span className="jm-tb-fab-i a">{nav.center === 'chart' ? <ChartLineUp size={23} weight="bold" /> : <UsersThree size={23} weight="bold" />}</span>
                <span className="jm-tb-fab-i b"><X size={22} weight="bold" /></span>
              </>
            )}
          </button>
        )}
        <div className="jm-tb-safe" aria-hidden />
      </nav>
    </>
  )
}

// Couleurs : sombre = fond du menu (--shell-bg) et « + » jaune ; clair = blanc et « + » vert.
const CSS = `
.jm-tb, .jm-tb-dim { display: none; }
@media (max-width: 768px) {
  .jm-tb {
    --tb-bg: #0A3F35; --tb-line: rgba(255,255,255,.10); --tb-fab: var(--yellow, #FFD56B); --tb-fab-ic: #003329;
    /* Barre flottante (01/12/2026, version A validée par Jason) : carte à 12 px
       des bords et du bas, comme le menu sur ordinateur ; l'encoche autour du « + »
       est gardée. Plus de fond prolongé dessous : sous une barre flottante on
       voit la page, le trou de l'app Google disparaît. */
    display: block; position: fixed; left: 16px; right: 16px; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); z-index: 96;
    transition: transform .22s cubic-bezier(.4,0,.2,1);
    -webkit-tap-highlight-color: transparent;
  }
  [data-theme="light"] .jm-tb { --tb-bg: #FFFFFF; --tb-line: rgba(0,76,63,.10); --tb-fab: #004C3F; --tb-fab-ic: #FFFFFF; }
  [data-theme="amoled"] .jm-tb { --tb-bg: #0a0a0a; }
  .jm-tb.kb { transform: translateY(calc(100% + 60px)); }
  /* Navigateurs intégrés (app Google, Instagram…) : quand leur barre d'outils se
     replie, un espace apparaissait sous la barre avec la page dessous. Le fond
     se prolonge vers le bas pour le combler (29/11/2026). */
  .jm-tb-shape { display: flex; height: 60px; filter: drop-shadow(0 8px 18px rgba(0,30,22,.14)) drop-shadow(0 1px 3px rgba(0,30,22,.08)); }
  .jm-tb-side { flex: 1; background: var(--tb-bg); border-top: 1px solid var(--tb-line); border-bottom: 1px solid var(--tb-line); }
  .jm-tb-side:first-child { border-left: 1px solid var(--tb-line); border-radius: 22px 0 0 22px; }
  .jm-tb-side:last-child { border-right: 1px solid var(--tb-line); border-radius: 0 22px 22px 0; }
  .jm-tb-notch { flex: none; display: block; margin: 0 -0.5px; }
  .jm-tb-notch .f { fill: var(--tb-bg); }
  .jm-tb-notch .l { fill: none; stroke: var(--tb-line); stroke-width: 1; }
  .jm-tb-safe { display: none; }
  .jm-tb-row { position: absolute; top: 0; left: 0; right: 0; height: 60px; display: grid; grid-template-columns: 1fr 1fr 84px 1fr 1fr; }
  .jm-tb-tab {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
    background: none; border: none; padding: 0; margin: 0; font: inherit; cursor: pointer;
    color: var(--text-3); text-decoration: none; min-width: 0; -webkit-tap-highlight-color: transparent;
    transition: color .2s ease;
  }
  .jm-tb-tab.on { color: var(--accent-text); }
  .jm-tb-ic { position: relative; display: flex; align-items: center; justify-content: center; width: 52px; height: 28px; transition: transform .12s ease; }
  .jm-tb-tab:active .jm-tb-ic { transform: scale(.94); }
  .jm-tb-l { font-size: 10.5px; font-weight: 500; line-height: 1; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
  .jm-tb-tab.on .jm-tb-l { font-weight: 600; }
  .jm-tb-pill { position: absolute; top: 9px; width: 52px; height: 28px; border-radius: 14px; background: var(--accent-bg-2); pointer-events: none; transition: left .28s cubic-bezier(.4,0,.2,1), opacity .2s ease; }
  .jm-tb-count { position: absolute; top: -3px; left: 30px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 8px; background: #C2410C; color: #fff; font-size: 9.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; border: 2px solid var(--tb-bg); box-sizing: content-box; }
  .jm-tb-dot { position: absolute; top: 1px; left: 33px; width: 8px; height: 8px; border-radius: 50%; background: #C2410C; border: 2px solid var(--tb-bg); }
  .jm-tb-fab {
    position: absolute; left: 50%; top: -20px; width: 48px; height: 48px; margin-left: -24px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center; border: none; cursor: pointer; text-decoration: none;
    background: var(--tb-fab); color: var(--tb-fab-ic);
    box-shadow: 0 6px 16px rgba(0,0,0,.16);
    transition: transform .14s ease, box-shadow .2s ease;
    -webkit-tap-highlight-color: transparent;
  }
  .jm-tb-fab:active { transform: scale(.94); }
  .jm-tb-fab-i { display: flex; transition: transform .32s cubic-bezier(.4,0,.2,1), opacity .2s ease; }
  .jm-tb-fab.open .jm-tb-fab-i.rot { transform: rotate(135deg); }
  .jm-tb-fab-i.a, .jm-tb-fab-i.b { position: absolute; }
  .jm-tb-fab-i.b { opacity: 0; transform: rotate(-90deg) scale(.6); }
  .jm-tb-fab.open .jm-tb-fab-i.a { opacity: 0; transform: rotate(90deg) scale(.6); }
  .jm-tb-fab.open .jm-tb-fab-i.b { opacity: 1; transform: none; }
  .jm-tb-fab:focus-visible, .jm-tb-tab:focus-visible, .jm-tb-act:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }
  .jm-tb-dim { display: block; position: fixed; inset: 0; z-index: 93; background: rgba(0,15,12,.38); opacity: 0; pointer-events: none; transition: opacity .2s ease; }
  .jm-tb-dim.on { opacity: 1; pointer-events: auto; }
  .jm-tb-sheet .jm-pop-body { display: flex; flex-direction: column; gap: 12px; padding: 18px 14px 6px; }
  .jm-tb-sheet-t { font-family: var(--font-fraunces), serif; font-size: 19px; color: var(--text); }
  .jm-tb-acts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .jm-tb-act { display: flex; flex-direction: column; gap: 3px; padding: 11px 12px; border-radius: 14px; border: 1px solid var(--tb-line); background: rgba(255,255,255,.04); color: var(--text); text-decoration: none; min-width: 0; transition: background .15s ease; }
  [data-theme="light"] .jm-tb-act { background: #F6F9F7; }
  .jm-tb-act:active { background: var(--surface-2); }
  .jm-tb-act-i { width: 30px; height: 30px; border-radius: 9px; display: flex; align-items: center; justify-content: center; background: var(--accent-bg-2); color: var(--accent-text); margin-bottom: 4px; }
  .jm-tb-act-l { font-size: 13.5px; font-weight: 600; line-height: 1.25; }
  .jm-tb-act-h { font-size: 11.5px; color: var(--text-3); line-height: 1.3; }
}
@media (prefers-reduced-motion: reduce) {
  .jm-tb, .jm-tb-pill, .jm-tb-dim, .jm-tb-ic, .jm-tb-fab, .jm-tb-fab-i, .jm-tb-tab { transition: none !important; }
}
`
