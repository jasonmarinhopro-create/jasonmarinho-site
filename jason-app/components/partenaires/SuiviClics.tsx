'use client'
// Un seul écouteur pour toute l'app : tout lien rel="sponsored" (et Driing) est
// compté, sans rien ajouter aux pages. Voir app/api/partenaires/clic.
import { useEffect } from 'react'

export default function SuiviClics() {
  useEffect(() => {
    const clic = (e: MouseEvent) => {
      if (e.type === 'auxclick' && e.button !== 1) return
      const a = (e.target as Element | null)?.closest?.('a[rel~="sponsored"],a[href*="//www.driing.co/"]') as HTMLAnchorElement | null
      if (!a) return
      const corps = JSON.stringify({ href: a.href, page: window.location.pathname })
      try {
        if (!navigator.sendBeacon?.('/api/partenaires/clic', new Blob([corps], { type: 'application/json' }))) throw new Error('refus')
      } catch { void fetch('/api/partenaires/clic', { method: 'POST', body: corps, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {}) }
    }
    document.addEventListener('click', clic, true)
    document.addEventListener('auxclick', clic, true)
    return () => { document.removeEventListener('click', clic, true); document.removeEventListener('auxclick', clic, true) }
  }, [])
  return null
}
