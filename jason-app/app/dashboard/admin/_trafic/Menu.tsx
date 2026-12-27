'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ChartBar, Lightbulb, UsersThree, UserPlus, Broadcast, MagnifyingGlass, MapPin, MapTrifold, IdentificationCard, Article, GoogleLogo,
  FacebookLogo, ChatCircleText, LinkSimple, EnvelopeSimple, Handshake, CaretDown, CaretUp, ArrowUp, ArrowDown,
} from '@phosphor-icons/react/dist/ssr'
import { RUB_GROUPES, RUB_NOM, type RubKey } from '@/lib/visibility/trafic'

const ICONE: Record<RubKey, typeof ChartBar> = {
  ensemble: ChartBar, conseils: Lightbulb, direct: Broadcast, visiteurs: UsersThree, inscrits: UserPlus, recherches: MagnifyingGlass, villes: MapPin,
  pagespros: MapTrifold, fiches: IdentificationCard, pages: Article, controle: GoogleLogo, groupes: FacebookLogo, messages: ChatCircleText,
  liens: LinkSimple, newsletter: EnvelopeSimple, partenaires: Handshake,
}
const useAvantAffichage = typeof window === 'undefined' ? useEffect : useLayoutEffect
export interface MenuItem { href: string; texte?: string; gain?: number | null }

/** Menu des rubriques : à gauche sur ordinateur, un bouton qui s'ouvre sur téléphone et tablette. */
export default function Menu({ actif: on, items, aller, preparer, defil }: { actif: RubKey; items: Record<RubKey, MenuItem>; aller: (href: string) => void; preparer: (href: string) => void; defil: { defilMenu: number } }) {
  const [ouvert, setOuvert] = useState(false)
  // Le menu défile seul quand il dépasse l'écran : il garde sa position d'une page à l'autre
  const ref = useRef<HTMLElement>(null)
  useAvantAffichage(() => { if (ref.current) ref.current.scrollTop = defil.defilMenu }, [defil])
  const Actif = ICONE[on]

  const lien = (k: RubKey) => {
    const Icone = ICONE[k], it = items[k], g = it.gain ?? 0
    return (
      <Link key={k} href={it.href} prefetch={false} className={`tf-it${k === on ? ' on' : ''}`} aria-current={k === on ? 'page' : undefined}
        onPointerEnter={() => preparer(it.href)}
        onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); setOuvert(false); if (k !== on) aller(it.href) }}>
        <span className="tf-ic"><Icone size={20} weight={k === on ? 'fill' : 'regular'} /></span>
        <span className="tf-nm">{RUB_NOM[k]}{it.texte && <small>{it.texte}</small>}</span>
        {g !== 0 && (
          <span className={`tf-fl ${g > 0 ? 'u' : 'b'}`}>
            {g > 0 ? <ArrowUp size={12} weight="bold" aria-label="en hausse de" /> : <ArrowDown size={12} weight="bold" aria-label="en baisse de" />}{Math.abs(g)}
          </span>
        )}
      </Link>
    )
  }

  return (
    <nav ref={ref} onScroll={e => { defil.defilMenu = e.currentTarget.scrollTop }} className={`tf-c tf-menu${ouvert ? ' ouvert' : ''}`} aria-label="Rubriques de Trafic & SEO">
      <button type="button" className="tf-pick" aria-expanded={ouvert} onClick={() => setOuvert(o => !o)}>
        <span className="tf-ic"><Actif size={20} weight="fill" /></span>
        <span className="tf-nm"><small>{ouvert ? 'Choisis une rubrique' : 'Changer de rubrique'}</small>{RUB_NOM[on]}</span>
        {ouvert ? <CaretUp size={18} weight="bold" /> : <CaretDown size={18} weight="bold" />}
      </button>
      <div className="tf-items">
        <div className="tf-gr">{lien('ensemble')}{lien('conseils')}</div>
        {RUB_GROUPES.map(g => (
          <div className="tf-gr" key={g.titre}>
            <h2 className="tf-gt">{g.titre}</h2>
            {g.cles.map(lien)}
          </div>
        ))}
      </div>
    </nav>
  )
}
