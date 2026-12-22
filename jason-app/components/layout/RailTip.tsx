'use client'

// Menu réduit (22/12/2026, version A validée par Jason) : le nom de la page à
// côté de l'icône, au survol et au clavier. Un seul élément pour tout le menu,
// posé hors de la zone qui défile (elle couperait l'étiquette). État à part de
// Sidebar : un rendu du menu au survol remonterait tous ses liens.
import { useEffect, useRef, useState } from 'react'

export default function RailTip() {
  const ref = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<{ nom: string; plus: string | null; top: number } | null>(null)
  useEffect(() => {
    const menu = ref.current?.closest('aside')
    if (!menu) return
    const montre = (e: Event) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-tip]')
      // Au clavier seulement : un clic donne aussi le focus
      if (!el || (e.type === 'focusin' && !el.matches(':focus-visible'))) { setTip(null); return }
      const r = el.getBoundingClientRect(), m = menu.getBoundingClientRect()
      setTip({ nom: el.dataset.tip ?? '', plus: el.dataset.tipPlus || null, top: r.top - m.top + r.height / 2 })
    }
    const cache = () => setTip(null)
    menu.addEventListener('pointerover', montre)
    menu.addEventListener('focusin', montre)
    for (const t of ['pointerleave', 'focusout', 'click']) menu.addEventListener(t, cache)
    menu.addEventListener('scroll', cache, true)
    return () => {
      menu.removeEventListener('pointerover', montre)
      menu.removeEventListener('focusin', montre)
      for (const t of ['pointerleave', 'focusout', 'click']) menu.removeEventListener(t, cache)
      menu.removeEventListener('scroll', cache, true)
    }
  }, [])
  return (
    <div ref={ref} aria-hidden>
      {tip && <span key={tip.nom} className="jm-rail-tip" style={{ top: tip.top }}>{tip.nom}{tip.plus && <small>{tip.plus}</small>}</span>}
    </div>
  )
}
