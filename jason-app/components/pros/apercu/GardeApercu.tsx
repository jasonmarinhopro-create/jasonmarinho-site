'use client'
// Vue admin de l'espace d'un pro : les liens internes gardent ?id= (sinon ils
// mèneraient à la fiche de l'admin) et les boutons qui écrivent sont arrêtés.
// Un bouton reste actif s'il porte data-apercu-ok (onglets, dépliage, copie).
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function GardeApercu({ espace, id, bloquer, children }: { espace: string; id: string; bloquer: boolean; children: React.ReactNode }) {
  const router = useRouter()
  const [msg, setMsg] = useState(false)
  const minuteur = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(minuteur.current), [])

  const stop = (e: React.SyntheticEvent) => {
    e.preventDefault(); e.stopPropagation()
    setMsg(true)
    clearTimeout(minuteur.current)
    minuteur.current = setTimeout(() => setMsg(false), 2600)
  }
  const clic = (e: React.MouseEvent) => {
    const cible = e.target as Element
    const a = cible.closest('a')
    if (a) {
      const href = a.getAttribute('href') ?? ''
      if (/^(mailto|tel):/.test(href)) { if (bloquer) stop(e); return }
      if (!href.startsWith('/dashboard')) return
      const u = new URL(href, window.location.origin)
      if (u.pathname !== espace && !u.pathname.startsWith(`${espace}/`)) return
      if (u.pathname.startsWith(`${espace}/devis/`)) return stop(e)
      e.preventDefault(); e.stopPropagation()
      u.searchParams.set('id', id)
      const vers = `${u.pathname}${u.search}${u.hash}`
      if (e.metaKey || e.ctrlKey || e.button === 1) window.open(vers, '_blank', 'noopener')
      else if (e.button === 0) router.push(vers)
      return
    }
    if (bloquer && e.button === 0 && cible.closest('button') && !cible.closest('[data-apercu-ok]')) stop(e)
  }
  return (
    <div onClickCapture={clic} onAuxClickCapture={clic} onSubmitCapture={bloquer ? stop : undefined}>
      {children}
      <div role="status" style={{ position: 'fixed', left: '50%', bottom: 28, transform: 'translateX(-50%)', zIndex: 300, pointerEvents: 'none' }}>
        {msg && <span style={{ display: 'block', padding: '11px 18px', borderRadius: 999, background: '#00362B', color: '#fff', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', boxShadow: '0 10px 30px rgba(0,0,0,.25)' }}>Vue admin : lecture seule</span>}
      </div>
    </div>
  )
}
