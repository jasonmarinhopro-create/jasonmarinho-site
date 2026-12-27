'use client'

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { WarningCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { RUB_NOM, parseVisRub, rubHref, type RubKey, type TraficData } from '@/lib/visibility/trafic'
import { DUREES, periodeEnClair, type Duree } from '@/lib/visibility/semaines'
import Menu, { type MenuItem } from './Menu'
import { TF_CSS } from './trafic-css'
import { AllerCtx } from './parts'
import Accueil from './Accueil'
import RubriqueVue from './RubriqueVue'
import ConseilsVue from './ConseilsVue'

export type CadreData = Pick<TraficData, 'periode' | 'duree' | 'alertes'> & { items: Record<RubKey, MenuItem> }

/**
 * Cadre commun des 3 pages (visibilite, provenance, indexation) : menu,
 * période, alertes. Sur `visibilite`, toutes les données (`tout`) arrivent en
 * une fois : passer d'une rubrique à l'autre ne demande plus rien au serveur.
 */
export default function Cadre({ c, rub: rubServeur, tout, children }: { c: CadreData; rub: RubKey; tout?: TraficData; children?: React.ReactNode }) {
  const router = useRouter()
  const params = useSearchParams()
  const [attente, start] = useTransition()
  const rub = tout ? parseVisRub(params.get('onglet')) : rubServeur
  const [touche, setTouche] = useState<RubKey | null>(null)
  useEffect(() => { if (!attente) setTouche(null) }, [attente, rub])

  const local = useCallback((href: string) => !!tout && href.startsWith('/dashboard/admin/visibilite') && !href.includes('detail='), [tout])
  const aller = useCallback((href: string, k?: RubKey) => {
    if (local(href)) {
      window.history.pushState(null, '', href)
      document.querySelector('.dash-main')?.scrollTo?.(0, 0)
      window.scrollTo(0, 0)
      return
    }
    if (k) setTouche(k)
    start(() => router.push(href))
  }, [local, router])

  const p = c.periode
  const changer = (d: Duree) => start(() => router.push(rubHref(rub, d), { scroll: false }))
  const r = tout?.rubriques[rub]
  const ctx = useMemo(() => ({ aller }), [aller])

  return (
    <AllerCtx.Provider value={ctx}>
      <InlineStyle css={TF_CSS} />
      <div className="tf">
        <Menu actif={touche ?? rub} items={c.items} aller={aller} />
        <div className={`tf-main${attente ? ' tf-attend' : ''}`} aria-busy={attente}>
          {rub !== 'direct' && (
            <div className="tf-bar tf-12">
              <p>{p.days === 7 ? 'Semaine' : 'Quatre semaines,'} {periodeEnClair(p)}, comparée{p.days === 7 ? '' : 's'} à {p.days === 7 ? 'celle' : 'celles'} d’avant</p>
              <div className="tf-du" role="group" aria-label="Durée">
                {DUREES.map(x => <button type="button" key={x.key} disabled={attente} aria-pressed={x.key === c.duree} className={`tf-ch${x.key === c.duree ? ' on' : ''}`} onClick={() => x.key !== c.duree && changer(x.key)}>{x.label}</button>)}
              </div>
            </div>
          )}
          {c.alertes.google && rub !== 'controle' && (
            <Alerte>{c.alertes.google.reconnecter
              ? <>La connexion à Google a expiré : les chiffres de Google manquent. <Link href="/dashboard/admin/indexation" prefetch={false}>La refaire</Link></>
              : <>Google ne répond pas pour l’instant : ses chiffres manquent, le reste est à jour.</>}</Alerte>
          )}
          {c.alertes.visites && <Alerte>Mes mesures de visites ne répondent pas. Réessaie dans quelques minutes.</Alerte>}
          {c.alertes.autres.map(a => <Alerte key={a}>{a}</Alerte>)}
          {tout && (rub === 'ensemble' ? <Accueil d={tout} />
            : rub === 'conseils' ? <ConseilsVue l={tout.conseils} />
              : r ? <RubriqueVue key={rub} r={r} duree={c.duree} conseil={tout.conseils.find(x => x.rub === rub)} />
                : <section className="tf-c tf-12"><h1 className="tf-t">{RUB_NOM[rub]}</h1><p className="tf-txt">Pas de réponse pour l’instant. Réessaie dans quelques minutes.</p></section>)}
          {(!tout || params.get('detail') === '1') && children}
        </div>
      </div>
    </AllerCtx.Provider>
  )
}

export function Alerte({ children }: { children: React.ReactNode }) {
  return <div role="status" className="tf-al tf-12"><WarningCircle size={20} weight="fill" style={{ flexShrink: 0, color: 'var(--ton-ambre)' }} /><span>{children}</span></div>
}
