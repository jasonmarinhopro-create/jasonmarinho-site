'use client'

// Période commune à Revenus, Journal et Performances (?periode= dans l'URL,
// conservée d'un onglet à l'autre par la barre d'onglets).
// 30/11/2026 (Jason) : pastille qui glisse vers la période choisie, dès le clic.
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PeriodKey } from '@/lib/finances/engine'

export default function PeriodPicker({ current, options }: { current: PeriodKey | null; options: Array<{ key: PeriodKey; short: string }> }) {
  const pathname = usePathname() ?? ''
  const [clicked, setClicked] = useState<PeriodKey | null>(null)
  const active = clicked ?? current
  useEffect(() => { setClicked(null) }, [current])
  const barRef = useRef<HTMLDivElement | null>(null)
  const [pill, setPill] = useState<{ left: number; width: number; anim: boolean } | null>(null)
  useLayoutEffect(() => {
    const el = barRef.current?.querySelector<HTMLElement>(`[data-k="${active}"]`)
    if (!el) { setPill(null); return }
    setPill(p => ({ left: el.offsetLeft, width: el.offsetWidth, anim: !!p }))
  }, [active])

  return (
    <div ref={barRef} style={s.bar} role="tablist" aria-label="Période">
      {pill && <span aria-hidden style={{ ...s.pill, left: pill.left, width: pill.width, transition: pill.anim ? 'left .3s cubic-bezier(.4,0,.2,1), width .3s cubic-bezier(.4,0,.2,1)' : 'none' }} />}
      {options.map(o => {
        const on = o.key === active
        return (
          <Link
            key={o.key}
            data-k={o.key}
            href={o.key === 'annee' ? pathname : `${pathname}?periode=${o.key}`}
            role="tab"
            aria-selected={on}
            prefetch={false}
            scroll={false}
            onClick={() => setClicked(o.key)}
            style={{ ...s.item, ...(on ? s.itemActive : {}) }}
          >
            {o.short}
          </Link>
        )
      })}
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  bar: { position: 'relative', display: 'inline-flex', padding: 3, borderRadius: 999, background: 'var(--tile-bg)', border: '1px solid var(--panel-border)', maxWidth: '100%' },
  pill: { position: 'absolute', top: 3, bottom: 3, borderRadius: 999, background: 'var(--panel-bg)', boxShadow: '0 1px 3px rgba(0,0,0,.14)', pointerEvents: 'none' },
  item: { position: 'relative', padding: '7px clamp(9px, 2.6vw, 14px)', borderRadius: 999, fontSize: 13, fontWeight: 500, color: 'var(--text-2)', textDecoration: 'none', whiteSpace: 'nowrap', transition: 'color .2s ease' },
  itemActive: { color: 'var(--accent-text)', fontWeight: 600 },
}
