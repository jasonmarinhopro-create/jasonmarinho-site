'use client'

import { createContext, useContext } from 'react'
import Link from 'next/link'
import { ArrowUp, ArrowDown } from '@phosphor-icons/react/dist/ssr'
import { gainDe, type Conseil, type Ligne } from '@/lib/visibility/trafic'
import { fmtInt } from '@/lib/visibility/admin-rules'

export const AllerCtx = createContext<{ aller: (href: string) => void }>({ aller: () => {} })

/** Lien vers une rubrique : changement immédiat quand les données sont déjà là */
export function Vers({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const { aller } = useContext(AllerCtx)
  return <Link href={href} prefetch={false} className={className} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); aller(href) }}>{children}</Link>
}

/** « **31** sont entrés » : le chiffre en gras, sans HTML dans les données */
export function Gras({ t }: { t: string }) {
  return <>{t.split('**').map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))}</>
}

export function Nombre({ l }: { l: Pick<Ligne, 'n' | 'avant' | 'place'> }) {
  const g = gainDe(l)
  const f = (n: number) => (l.place ? (n === 1 ? '1re' : `${n}e`) : fmtInt(n))
  return (
    <span className="tf-n">
      {f(l.n)}
      {l.avant === null
        ? (l.place ? <em>nouvelle</em> : null)
        : <em className={g > 0 ? 'u' : g < 0 ? 'b' : undefined}>
          {g === 0 ? 'pareil' : <>{g > 0 ? <ArrowUp size={11} weight="bold" aria-label="en hausse" /> : <ArrowDown size={11} weight="bold" aria-label="en baisse" />} {!l.place && l.avant === 0 ? 'nouveau' : `avant ${f(l.avant)}`}</>}
        </em>}
    </span>
  )
}

export function BoutonConseil({ c }: { c: Conseil }) {
  return c.href.startsWith('/')
    ? <Vers href={c.href} className="tf-cta">{c.bouton}</Vers>
    : <a href={c.href} target="_blank" rel="noopener" className="tf-cta">{c.bouton}</a>
}

export function Conseils({ l, tous }: { l: Conseil[]; tous?: boolean }) {
  return (
    <div className={`tf-ad${l.length === 1 ? ' un' : tous || l.length === 2 ? ' deux' : ''}`}>
      {l.map((c, i) => <div key={c.id} className={`tf-co${i ? '' : ' un'}`}><b>{c.titre}</b><p>{c.texte}</p><BoutonConseil c={c} /></div>)}
    </div>
  )
}
