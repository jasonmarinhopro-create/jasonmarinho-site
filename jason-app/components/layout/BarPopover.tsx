'use client'

// Fenêtres qui sortent de la barre du bas sur téléphone (01/12/2026, maquette
// validée par Jason : « j'aime beaucoup le fait que ça épouse le bouton + »).
// Même fond, bordure et coins que la barre, posée 6 px au-dessus d'elle, avec
// une encoche qui fait le tour du « + » : même rayon (30 px) et même centre que
// l'encoche de la barre, donc 6 px d'écart tout autour du bouton (48 px).
//
// Géométrie (en px, origine = bas de la fenêtre) : le centre du « + » est
// 4 px sous le haut de la barre, la fenêtre 6 px au-dessus, soit 10 px sous le
// bas de la fenêtre ; cercle de 30 px → coupe à y = 20 (x = 42 ± 26,53).
// Utilisée par la fenêtre du « + » (MobileTabBar) et le menu Plus (MobileMore).

import type { ReactNode } from 'react'
import InlineStyle from '@/components/ui/InlineStyle'

export default function BarPopover({ open, label, children, className = '' }: {
  open: boolean
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`jm-pop${open ? ' on' : ''} ${className}`} role="dialog" aria-modal="false" aria-label={label} aria-hidden={!open}>
      <InlineStyle css={CSS} />
      <div className="jm-pop-body">{children}</div>
      <div className="jm-pop-foot" aria-hidden>
        <span className="jm-pop-side" />
        <svg width="84" height="24" viewBox="0 0 84 24">
          <path className="f" d="M0 0 H84 V24 H78 Q70 24 68.53 20 A30 30 0 0 0 15.47 20 Q14 24 6 24 H0 Z" />
          <path className="l" d="M0 23.5 H6 Q14 23.5 15.47 20 A30 30 0 0 1 68.53 20 Q70 23.5 78 23.5 H84" />
        </svg>
        <span className="jm-pop-side" />
      </div>
    </div>
  )
}

const CSS = `
.jm-pop { display: none; }
@media (max-width: 768px) {
  .jm-pop {
    --tb-bg: #0A3F35; --tb-line: rgba(255,255,255,.10);
    display: flex; flex-direction: column; position: fixed; left: 16px; right: 16px; z-index: 94;
    bottom: calc(12px + env(safe-area-inset-bottom, 0px) + 66px);
    filter: drop-shadow(0 12px 26px rgba(0,25,18,.20)) drop-shadow(0 1px 3px rgba(0,25,18,.08));
    transform: translateY(16px) scale(.97); transform-origin: 50% 100%; opacity: 0; visibility: hidden; pointer-events: none;
    transition: transform .26s cubic-bezier(.2,.8,.2,1), opacity .18s ease, visibility 0s linear .26s;
  }
  [data-theme="light"] .jm-pop { --tb-bg: #FFFFFF; --tb-line: rgba(0,76,63,.10); }
  [data-theme="amoled"] .jm-pop { --tb-bg: #0a0a0a; }
  .jm-pop.on { transform: none; opacity: 1; visibility: visible; pointer-events: auto; transition: transform .3s cubic-bezier(.2,.8,.2,1), opacity .2s ease, visibility 0s; }
  .jm-pop-body {
    background: var(--tb-bg); border: 1px solid var(--tb-line); border-bottom: none; border-radius: 22px 22px 0 0;
    overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    max-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 12px - 66px - 24px - 24px);
  }
  .jm-pop-foot { display: flex; height: 24px; flex: none; }
  .jm-pop-side { flex: 1; background: var(--tb-bg); border-bottom: 1px solid var(--tb-line); }
  .jm-pop-side:first-child { border-left: 1px solid var(--tb-line); border-radius: 0 0 0 22px; }
  .jm-pop-side:last-child { border-right: 1px solid var(--tb-line); border-radius: 0 0 22px 0; }
  .jm-pop-foot svg { flex: none; display: block; margin: 0 -0.5px; }
  .jm-pop-foot .f { fill: var(--tb-bg); }
  .jm-pop-foot .l { fill: none; stroke: var(--tb-line); stroke-width: 1; }
}
@media (prefers-reduced-motion: reduce) { .jm-pop, .jm-pop.on { transition: none; } }
`
