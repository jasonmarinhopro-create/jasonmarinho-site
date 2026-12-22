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
  return <>{shown.toLocaleString('fr-FR')}</>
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
