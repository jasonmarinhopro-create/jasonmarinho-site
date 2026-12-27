'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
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
export interface MenuItem { href: string; texte?: string; gain?: number | null }

/** Menu des rubriques : à gauche sur ordinateur, un bouton qui s'ouvre sur téléphone et tablette. */
export default function Menu({ actif, items }: { actif: RubKey; items: Record<RubKey, MenuItem> }) {
  const [ouvert, setOuvert] = useState(false)
  // La rubrique touchée s'allume tout de suite, sans attendre la page
  const [touche, setTouche] = useState<RubKey | null>(null)
  const chemin = usePathname(), params = useSearchParams()
  useEffect(() => { setTouche(null); setOuvert(false) }, [chemin, params])
  const on = touche ?? actif
  const Actif = ICONE[on]

  const lien = (k: RubKey) => {
    const Icone = ICONE[k], it = items[k], g = it.gain ?? 0
    return (
      <Link key={k} href={it.href} prefetch={false} className={`tf-it${k === on ? ' on' : ''}`} aria-current={k === on ? 'page' : undefined}
        onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) setTouche(k) }}>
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
    <nav className={`tf-c tf-menu${ouvert ? ' ouvert' : ''}`} aria-label="Rubriques de Trafic & SEO">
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
