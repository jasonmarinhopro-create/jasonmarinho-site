'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { PrefetchKind } from 'next/dist/client/components/router-reducer/router-reducer-types'
import { WarningCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { RUB_NOM, parseVisRub, rubDeAdresse, rubHref, type Conseil, type RubKey, type TraficData } from '@/lib/visibility/trafic'
import { DUREES, periodeEnClair, type Duree } from '@/lib/visibility/semaines'
import Barre from './Barre'
import { TF_CSS } from './trafic-css'
import { AllerCtx } from './parts'
import Accueil from './Accueil'
import { marquerConseil } from './actions'
import RubriqueVue from './RubriqueVue'
import ConseilsVue from './ConseilsVue'

const pageDe = (k: RubKey) => rubDeAdresse(rubHref(k, 'semaine'))!.page

const useAvantAffichage = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Dernières données reçues, gardées dans l'onglet du navigateur (jamais sur le
// serveur : écrites dans un effet) : `Attente` s'en sert pour
// montrer la rubrique tout de suite pendant qu'une autre page se charge.
// `haut` : où était l'accueil quand on l'a quitté, pour y revenir au même endroit.
export const memoire: { tout?: TraficData; haut: number } = { haut: 0 }

/**
 * Cadre commun des 3 pages (visibilite, provenance, indexation) : l'accueil en
 * cartes, ou une rubrique avec sa barre de retour. Plus de menu à gauche
 * (Jason, 27/12/2026 : « il fait un peu flipper »). Les données de toutes les rubriques (`tout`)
 * arrivent en une fois : en changer s'affiche tout de suite. `children` : les
 * outils propres à la page (créer un lien, groupes, lettre…), lus à part.
 * `direct` : les personnes sur le site maintenant, lues à part aussi.
 */
export default function Cadre({ rub: rubServeur, tout: recu, enAttente, direct, children }: { rub: RubKey; tout: TraficData; enAttente?: boolean; direct?: React.ReactNode; children?: React.ReactNode }) {
  const router = useRouter()
  // « C'est fait » s'affiche tout de suite, puis s'enregistre ; annulé si l'enregistrement échoue
  const [regles, setRegles] = useState<Record<string, boolean>>({})
  const [erreur, setErreur] = useState('')
  const tout = useMemo<TraficData>(() => {
    if (!Object.keys(regles).length) return recu
    const fait = (c: Conseil, avant: boolean) => regles[c.ref] ?? avant
    const l = [...recu.conseils.map(c => ({ c, f: fait(c, false) })), ...recu.conseilsFaits.map(c => ({ c, f: fait(c, true) }))]
    return { ...recu, conseils: l.filter(x => !x.f).map(x => x.c), conseilsFaits: l.filter(x => x.f).map(x => x.c) }
  }, [recu, regles])
  const fin = recu.periode.end
  const marquer = useCallback((c: Conseil, f: boolean) => {
    setErreur(''); setRegles(r => ({ ...r, [c.ref]: f }))
    const rate = (m: string) => { setErreur(m); setRegles(r => ({ ...r, [c.ref]: !f })) }
    marquerConseil(c.ref, fin, f).then(r => { if (r.error) rate(r.error) }, () => rate('Pas enregistré, réessaie dans un instant.'))
  }, [fin])
  const params = useSearchParams()
  const [attente, start] = useTransition()
  const [touche, setTouche] = useState<RubKey | null>(null)
  const surVis = pageDe(rubServeur) === 'visibilite'
  const arrivee = surVis ? parseVisRub(params.get('onglet')) : rubServeur
  const rub = touche ?? arrivee
  const detail = params.get('detail') === '1'
  useEffect(() => { if (!attente) setTouche(null) }, [attente, arrivee])
  useEffect(() => { memoire.tout = tout }, [tout])
  // Les ventes et les analyses arrivent sous la rubrique : y descendre
  useEffect(() => { if (detail && !enAttente) document.getElementById('detail')?.scrollIntoView({ block: 'start' }) }, [detail, enAttente])

  // Retour à l'accueil : au même endroit, une fois les cartes affichées
  const retour = useRef(false)
  useAvantAffichage(() => { if (rub === 'ensemble' && retour.current) { retour.current = false; window.scrollTo({ top: memoire.haut, behavior: 'instant' }) } }, [rub])

  const aller = useCallback((href: string) => {
    const but = rubDeAdresse(href)
    if (!but) { start(() => router.push(href)); return }
    if (href.includes('detail=')) { start(() => router.push(href, { scroll: false })); return }
    if (rub === 'ensemble') memoire.haut = window.scrollY
    retour.current = but.rub === 'ensemble'
    if (!retour.current) window.scrollTo({ top: 0, behavior: 'instant' })
    if (surVis && !attente && but.page === 'visibilite') { window.history.pushState(null, '', href); return }
    setTouche(but.rub)
    start(() => router.push(href, { scroll: false }))
  }, [router, surVis, attente, rub])

  // Au survol d'une rubrique d'une autre page : son écran d'attente seulement
  // (AUTO, pas les données), pour qu'elle s'affiche dès le clic
  const preparer = useCallback((href: string) => {
    if (rubDeAdresse(href)?.page !== pageDe(rubServeur)) router.prefetch(href, { kind: PrefetchKind.AUTO })
  }, [router, rubServeur])

  const p = tout.periode, duree = tout.duree, alertes = tout.alertes
  const r = tout.rubriques[rub]
  const ctx = useMemo(() => ({
    aller, preparer, marquer, quand: `${p.days === 7 ? 'Semaine' : 'Quatre semaines,'} ${periodeEnClair(p)}`,
    durees: (
      <div className="tf-du" role="group" aria-label="Durée">
        {DUREES.map(x => <button type="button" key={x.key} disabled={attente} aria-pressed={x.key === duree} className={`tf-ch${x.key === duree ? ' on' : ''}`} onClick={() => { if (x.key !== duree) start(() => router.push(rubHref(rub, x.key as Duree), { scroll: false })) }}>{x.label}</button>)}
      </div>
    ),
  }), [aller, preparer, marquer, p, duree, attente, router, rub])
  // Outils de la rubrique visée pas encore reçus
  const outilsAttendus = (enAttente || touche !== null) && pageDe(rub) !== 'visibilite'

  return (
    <AllerCtx.Provider value={ctx}>
      <InlineStyle css={TF_CSS} />
      <div className="tf">
        <div className={`tf-main${attente && !touche ? ' tf-attend' : ''}`} aria-busy={attente || !!enAttente}>
          {rub !== 'ensemble' && <Barre rub={rub} duree={duree} />}
          {alertes.google && rub !== 'controle' && (
            <Alerte>{alertes.google.reconnecter
              ? <>La connexion à Google a expiré : les chiffres de Google manquent. <Link href="/dashboard/admin/indexation" prefetch={false}>La refaire</Link></>
              : <>Google ne répond pas pour l’instant : ses chiffres manquent, le reste est à jour.</>}</Alerte>
          )}
          {alertes.visites && <Alerte>Mes mesures de visites ne répondent pas. Réessaie dans quelques minutes.</Alerte>}
          {alertes.autres.map(a => <Alerte key={a}>{a}</Alerte>)}
          {erreur && <Alerte>{erreur}</Alerte>}
          {rub === 'ensemble' ? <Accueil d={tout} direct={direct} />
            : rub === 'conseils' ? <ConseilsVue d={tout} />
              : r ? <RubriqueVue key={`${rub}-${duree}`} r={r} duree={duree} conseil={tout.conseils.find(x => x.rub === rub)} />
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
