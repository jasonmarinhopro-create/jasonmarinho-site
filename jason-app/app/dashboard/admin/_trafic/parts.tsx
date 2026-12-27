'use client'

import { createContext, useContext } from 'react'
import Link from 'next/link'
import { ArrowUp, ArrowDown } from '@phosphor-icons/react/dist/ssr'
import { gainDe, type Conseil, type Ligne } from '@/lib/visibility/trafic'
import { fmtInt } from '@/lib/visibility/admin-rules'

type Ctx = { aller: (href: string) => void; preparer: (href: string) => void; quand: string; durees: React.ReactNode }
/** Changer de rubrique, période affichée et choix de la durée, pour tout le cadre */
export const AllerCtx = createContext<Ctx>({ aller: () => {}, preparer: () => {}, quand: '', durees: null })

/** Lien vers une rubrique : changement immédiat quand les données sont déjà là */
export function Vers({ href, className, nom, children }: { href: string; className?: string; nom?: string; children: React.ReactNode }) {
  const { aller, preparer } = useContext(AllerCtx)
  return <Link href={href} prefetch={false} className={className} aria-label={nom} onPointerEnter={() => preparer(href)} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); aller(href) }}>{children}</Link>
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

export const TEINTES = ['#004C3F', '#2E8B6A', '#FFD56B', '#8CC9AE', '#D9A441', '#C9D8D0', '#A7B5AE']

/** Évolution en une pastille */
export function Pastille({ l, texte }: { l: Pick<Ligne, 'n' | 'avant' | 'place'>; texte?: boolean }) {
  const g = gainDe(l)
  if (!g) return null
  const f = g > 0 ? <ArrowUp size={12} weight="bold" aria-label="en hausse de" /> : <ArrowDown size={12} weight="bold" aria-label="en baisse de" />
  return <span className={`${texte ? 'tf-gn' : 'tf-fl'} ${g > 0 ? 'u' : 'b'}`}>{f}{fmtInt(Math.abs(g))}</span>
}
