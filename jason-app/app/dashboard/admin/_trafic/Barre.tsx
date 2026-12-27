'use client'

import { useContext } from 'react'
import { ArrowLeft, CaretDown } from '@phosphor-icons/react/dist/ssr'
import { RUB_NOM, rubHref, voisines, type RubKey } from '@/lib/visibility/trafic'
import type { Duree } from '@/lib/visibility/semaines'
import { AllerCtx, Vers } from './parts'

/** En haut d'une rubrique : revenir à l'accueil, passer à une voisine (une liste sur téléphone), changer la durée. */
export default function Barre({ rub, duree }: { rub: RubKey; duree: Duree }) {
  const { aller, durees } = useContext(AllerCtx)
  const v = voisines(rub)
  return (
    <nav className="tf-barre tf-12" aria-label="Rubriques de Trafic & SEO">
      <Vers href={rubHref('ensemble', duree)} className="tf-ch tf-ret"><ArrowLeft size={15} weight="bold" />Trafic & SEO</Vers>
      {v.length > 0 && (
        <>
          <div className="tf-vo">{v.map(k => k === rub ? <span key={k} className="tf-ch on" aria-current="page">{RUB_NOM[k]}</span> : <Vers key={k} href={rubHref(k, duree)} className="tf-ch">{RUB_NOM[k]}</Vers>)}</div>
          <label className="tf-vs">
            <select aria-label="Changer de rubrique" value={rub} onChange={e => aller(rubHref(e.target.value as RubKey, duree))}>{v.map(k => <option key={k} value={k}>{RUB_NOM[k]}</option>)}</select>
            <CaretDown size={14} weight="bold" aria-hidden="true" />
          </label>
        </>
      )}
      {rub !== 'direct' && rub !== 'controle' && durees}
    </nav>
  )
}
