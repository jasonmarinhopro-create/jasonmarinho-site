'use client'

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { PrefetchKind } from 'next/dist/client/components/router-reducer/router-reducer-types'
import { WarningCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { RUB_NOM, parseVisRub, rubDeAdresse, rubHref, type RubKey, type TraficData } from '@/lib/visibility/trafic'
import { DUREES, periodeEnClair, type Duree } from '@/lib/visibility/semaines'
import Menu, { type MenuItem } from './Menu'
import { TF_CSS } from './trafic-css'
import { AllerCtx } from './parts'
import Accueil from './Accueil'
import RubriqueVue from './RubriqueVue'
import ConseilsVue from './ConseilsVue'

const pageDe = (k: RubKey) => rubDeAdresse(rubHref(k, 'semaine'))!.page

export type CadreData = Pick<TraficData, 'periode' | 'duree' | 'alertes'> & { items: Record<RubKey, MenuItem> }

// Dernières données reçues, gardées dans l'onglet du navigateur (jamais sur le
// serveur : écrites dans un effet) : `Attente` s'en sert pour garder le menu et
// montrer la rubrique tout de suite pendant qu'une autre page se charge.
export const memoire: { c?: CadreData; tout?: TraficData; defilMenu: number } = { defilMenu: 0 }

/**
 * Cadre commun des 3 pages (visibilite, provenance, indexation) : menu,
 * période, alertes et rubrique. Les données de toutes les rubriques (`tout`)
 * arrivent en une fois : en changer s'affiche tout de suite. `children` : les
 * outils propres à la page (créer un lien, groupes, lettre…), lus à part.
 */
export default function Cadre({ c, rub: rubServeur, tout, enAttente, children }: { c: CadreData; rub: RubKey; tout: TraficData; enAttente?: boolean; children?: React.ReactNode }) {
  const router = useRouter()
  const params = useSearchParams()
  const [attente, start] = useTransition()
  const [touche, setTouche] = useState<RubKey | null>(null)
  const surVis = pageDe(rubServeur) === 'visibilite'
  const arrivee = surVis ? parseVisRub(params.get('onglet')) : rubServeur
  const rub = touche ?? arrivee
  const detail = params.get('detail') === '1'
  useEffect(() => { if (!attente) setTouche(null) }, [attente, arrivee])
  useEffect(() => { memoire.c = c; memoire.tout = tout }, [c, tout])
  // Les ventes et les analyses arrivent sous la rubrique : y descendre
  useEffect(() => { if (detail && !enAttente) document.getElementById('detail')?.scrollIntoView({ block: 'start' }) }, [detail, enAttente])

  const aller = useCallback((href: string) => {
    const but = rubDeAdresse(href)
    if (!but) { start(() => router.push(href)); return }
    if (href.includes('detail=')) { start(() => router.push(href, { scroll: false })); return }
    // Le menu reste où il est, seul le contenu repart du début
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (surVis && !attente && but.page === 'visibilite') { window.history.pushState(null, '', href); return }
    setTouche(but.rub)
    start(() => router.push(href, { scroll: false }))
  }, [router, surVis, attente])

  // Au survol d'une rubrique d'une autre page : son écran d'attente seulement
  // (AUTO, pas les données), pour que le menu ne disparaisse jamais au clic
  const preparer = useCallback((href: string) => {
    if (rubDeAdresse(href)?.page !== pageDe(rubServeur)) router.prefetch(href, { kind: PrefetchKind.AUTO })
  }, [router, rubServeur])

  const p = c.periode
  const changer = (d: Duree) => start(() => router.push(rubHref(rub, d), { scroll: false }))
  const r = tout.rubriques[rub]
  const ctx = useMemo(() => ({ aller }), [aller])
  // Outils de la rubrique visée pas encore reçus
  const outilsAttendus = (enAttente || touche !== null) && pageDe(rub) !== 'visibilite'

  return (
    <AllerCtx.Provider value={ctx}>
      <InlineStyle css={TF_CSS} />
      <div className="tf">
        <Menu actif={rub} items={c.items} aller={aller} preparer={preparer} defil={memoire} />
        <div className={`tf-main${attente && !touche ? ' tf-attend' : ''}`} aria-busy={attente || !!enAttente}>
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
          {rub === 'ensemble' ? <Accueil d={tout} />
            : rub === 'conseils' ? <ConseilsVue l={tout.conseils} />
              : r ? <RubriqueVue key={`${rub}-${c.duree}`} r={r} duree={c.duree} conseil={tout.conseils.find(x => x.rub === rub)} />
                : rub !== 'direct' && <section className="tf-c tf-12"><h1 className="tf-t">{RUB_NOM[rub]}</h1><p className="tf-txt">Pas de réponse pour l’instant. Réessaie dans quelques minutes.</p></section>}
          {outilsAttendus ? <div className="tf-c tf-12 tf-os" aria-hidden="true" /> : touche === null && (!surVis || detail) && children}
        </div>
      </div>
    </AllerCtx.Provider>
  )
}

export function Alerte({ children }: { children: React.ReactNode }) {
  return <div role="status" className="tf-al tf-12"><WarningCircle size={20} weight="fill" style={{ flexShrink: 0, color: 'var(--ton-ambre)' }} /><span>{children}</span></div>
}
