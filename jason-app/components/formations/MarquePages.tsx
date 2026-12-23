'use client'

// « Ce que tu sauras faire » : six marque-pages glissés dans un livre
// (maquettes validées par Jason le 23/12/2026). Ils se soulèvent au survol ; au
// clic, le livre s'ouvre dessous avec la leçon, une phrase et un bouton.
// Titres toujours sur la même ligne, en bas, quelle que soit la hauteur. Livre
// étroit (téléphone) : marque-pages plus fins, titre écrit dans la hauteur.
import { useId, useState } from 'react'
import { PAPIERS, sceneSvg, type MarquePage } from '@/lib/formations/marque-pages'

const DECALAGES = [14, 0, 24, 8, 20, 4]
export interface LeconMarquee { id: number; titre: string; duree: string; numero: number; faite: boolean; encours: boolean }

export default function MarquePages({ pages, lecons, onLecon }: { pages: MarquePage[]; lecons: LeconMarquee[]; onLecon: (id: number) => void }) {
  const [ouvert, setOuvert] = useState(false)
  // La page reste affichée pendant que le livre se referme
  const [choix, setChoix] = useState(0)
  const id = useId()
  const page = pages[choix]
  const lecon = lecons.find(l => l.id === page?.lecon)
  if (!page || !lecon) return null

  return (
    <div className="mp">
      <div className="mp-l" style={{ ['--n' as string]: pages.length }}>
        {pages.map((m, i) => {
          const k = PAPIERS[i % PAPIERS.length]
          const on = ouvert && i === choix
          return (
            <button
              key={m.lecon} type="button" className={`mp-m${on ? ' on' : ''}`} aria-expanded={on} aria-controls={id}
              style={{ ['--d' as string]: `${DECALAGES[i % DECALAGES.length]}px` }}
              onClick={() => { setOuvert(!on); setChoix(i) }}
            >
              <span className="mp-i">
                <span className="mp-c" style={{ background: `linear-gradient(${k.ciel} 40px, ${k.sol} 40px)`, color: k.encre }}>
                  <svg viewBox="0 0 100 172" aria-hidden="true" dangerouslySetInnerHTML={{ __html: sceneSvg(m.scene, i) }} />
                  <span className="mp-t">{m.titre}</span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="mp-b">
        <div className="mp-p">
          <div className={`mp-o${ouvert ? ' on' : ''}`} id={id} aria-hidden={!ouvert}>
            <div>
              <div className="mp-in">
                <div aria-live="polite">
                  <small>Leçon {lecon.numero}, {lecon.duree}</small>
                  <b>{lecon.titre}</b>
                  <p>{page.phrase}</p>
                </div>
                <button type="button" tabIndex={ouvert ? 0 : -1} onClick={() => onLecon(lecon.id)}>{lecon.faite ? 'Revoir la leçon' : lecon.encours ? 'Reprendre' : 'Ouvrir la leçon'}</button>
              </div>
            </div>
          </div>
          <div className="mp-tr" />
        </div>
        <div className="mp-co" />
      </div>
    </div>
  )
}

export const MP_CSS = `
.mp { container-type: inline-size; margin-top: 46px; padding: 0 12px; }
.mp-l { --g: 14px; --w: min(128px, calc((100cqi - 24px - (var(--n) - 1) * var(--g)) / var(--n))); display: grid; grid-template-columns: repeat(var(--n), var(--w)); justify-content: space-between; align-items: end; }
.mp-m { position: relative; display: block; width: 100%; height: calc(var(--w) * 1.72 + 56px + var(--d)); padding: 0; border: 0; background: none; font: inherit; cursor: pointer; clip-path: inset(-70px -24px 0 -24px); -webkit-tap-highlight-color: transparent; }
.mp-i { display: block; height: calc(100% + 48px); filter: drop-shadow(0 2px 3px rgba(0,20,14,.15)) drop-shadow(0 8px 10px rgba(0,20,14,.13)); transition: transform .32s cubic-bezier(.3,1.5,.5,1); }
.mp-m.on .mp-i { transform: translateY(-20px); }
.mp-c { position: relative; display: block; height: 100%; border-radius: 12px 12px 0 0; overflow: hidden; }
.mp-c::after { content: ""; position: absolute; inset: 4px 4px -4px; border: 1px solid rgba(246,223,160,.62); border-bottom: 0; border-radius: 9px 9px 0 0; }
.mp-c svg { display: block; width: calc(100% + 2px); height: auto; margin: -1px 0 0 -1px; }
.mp-c svg > * { filter: drop-shadow(0 2px 3px rgba(0,20,14,.22)); }
.mp-t { position: absolute; left: 0; right: 0; bottom: 62px; padding: 0 6px; font-family: var(--font-fraunces), serif; font-size: clamp(12.5px, calc(var(--w) * .15), 17px); line-height: 1.24; text-align: center; text-wrap: balance; }
.mp-b { position: relative; z-index: 1; margin: 0 -12px; }
.mp-p { margin: 0 7px; background: #FBF8EF; color: #0B2A22; border-radius: 2px 2px 0 0; box-shadow: 0 -4px 8px -3px rgba(0,20,14,.3); }
.mp-o { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .38s ease; }
.mp-o.on { grid-template-rows: 1fr; }
.mp-o > div { overflow: hidden; min-height: 0; }
.mp-in { display: flex; align-items: center; gap: 28px; padding: 24px 26px; visibility: hidden; opacity: 0; transform: perspective(700px) rotateX(-55deg); transform-origin: 50% 0; transition: transform .42s ease, opacity .3s ease, visibility .3s; }
.mp-o.on .mp-in { visibility: visible; opacity: 1; transform: none; }
.mp-in > div { flex: 1; min-width: 0; }
.mp-in small { display: block; font-size: 14px; color: #4B6159; }
.mp-in b { display: block; margin-top: 3px; font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 23px; line-height: 1.2; text-wrap: balance; }
.mp-in p { margin: 7px 0 0; font-size: 16px; line-height: 1.5; color: #24433A; }
.mp-in button { flex-shrink: 0; min-height: 46px; padding: 0 20px; border: 0; border-radius: 14px; background: #004C3F; color: #fff; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; }
.mp-tr { height: 22px; background: repeating-linear-gradient(180deg, #FBF8EF 0 2px, #DDD5C1 2px 3px); }
.mp-co { height: 9px; border-radius: 3px 3px 5px 5px; background: #0A5A4A; box-shadow: 0 8px 14px -6px rgba(0,20,14,.4); }
@media (hover: hover) {
  .mp-m:hover .mp-i { transform: translateY(-14px) rotate(-1.2deg); }
  .mp-m.on:hover .mp-i { transform: translateY(-26px) rotate(-1.2deg); }
}
@container (max-width: 540px) {
  .mp-l { --g: 7px; }
  .mp-m { height: calc(var(--w) * 1.72 + 128px + var(--d)); }
  .mp-c { border-radius: 9px 9px 0 0; }
  .mp-c::after { inset: 3px 3px -4px; border-radius: 6px 6px 0 0; }
  .mp-t { bottom: 60px; padding: 0; display: flex; align-items: center; writing-mode: vertical-rl; text-orientation: sideways; transform: rotate(180deg); font-size: 15.5px; white-space: nowrap; }
  .mp-in { display: block; padding: 20px 16px; }
  .mp-in b { font-size: 21px; }
  .mp-in button { width: 100%; margin-top: 16px; }
  .mp-tr { height: 16px; }
}
@media (max-width: 767px) { .mp { margin-top: 38px; padding: 0; } .mp-b { margin: 0 -8px; } .mp-l { --w: calc((100cqi - (var(--n) - 1) * var(--g)) / var(--n)); } }
@media (prefers-reduced-motion: reduce) { .mp-i, .mp-o, .mp-in { transition: none; } }
`
