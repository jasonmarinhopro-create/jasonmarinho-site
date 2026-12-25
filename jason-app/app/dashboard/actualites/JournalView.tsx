'use client'

import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, BookmarkSimple, CaretLeft, MagnifyingGlass } from '@phosphor-icons/react/dist/ssr'
import { NOUVELLES_GRATUITES, RUBRIQUES, cleEtape, moisDe, normaliser, siteDe, type DateRetenue, type Etape, type Nouvelle } from '@/lib/actualites/journal'
import { sansMotSeul } from '@/lib/actualites/detail'
import type { Annonce } from '@/lib/actualites/annonces'
import { cocherJournal, markActualiteRead, toggleActualiteFavorite } from './actions'
import ArticleView from './ArticleView'
import DatesView, { type Etat } from './DatesView'
import LienAnnonce from './LienAnnonce'
import MessageClients from './MessageClients'

const PAIEMENT = '/dashboard/actualites/abonnement'
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const TZ = { timeZone: 'Europe/Paris' } as const
const jourLong = (j: string) => new Date(`${j}T12:00:00Z`).toLocaleDateString('fr-FR', { ...TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const nomMois = (m: string, annee: string) => majuscule(new Date(`${m}-15T12:00:00Z`).toLocaleDateString('fr-FR', { ...TZ, month: 'long', ...(m.startsWith(annee) ? {} : { year: 'numeric' as const }) }))

/** Le journal d'un métier (components/actualites/JournalPro) : son nom, ses rubriques, ses dates si le pro déclare chaque trimestre */
export interface JournalMetier { titre: string; rubriques: string[]; datesTrimestre: DateRetenue[] }

export default function JournalView({ pro, nouvelles: brutes, dates: datesMois, gratuit, prix, jour, lues, gardees, coches, annonces }: {
  pro?: JournalMetier; nouvelles: Nouvelle[]; dates: DateRetenue[]; gratuit: boolean; prix: string; jour: string; lues: string[]; gardees: string[]; coches: { cle: string; etat: string }[]; annonces: Annonce[]
}) {
  const annee = jour.slice(0, 4)
  // Jamais un mot tout seul sur la dernière ligne (Jason, 24/12/2026)
  const nouvelles = useMemo(() => brutes.map(n => ({
    ...n, titre: sansMotSeul(n.titre), texte: sansMotSeul(n.texte), action: n.action && sansMotSeul(n.action), histoire: n.histoire.map(e => ({ ...e, titre: sansMotSeul(e.titre) })),
  })), [brutes])
  const [ouverte, setOuverte] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [vue, setVue] = useState<string | null>(null) // « gardees », un mois « 2026-11 » ou une rubrique (pros)
  const [tousMois, setTousMois] = useState(false)
  const [lu, setLu] = useState(() => new Set(lues))
  const [garde, setGarde] = useState(() => new Set(gardees))
  const [etats, setEtats] = useState(() => new Map<string, Etat>(coches.map(c => [c.cle, c.etat as Etat])))
  const [dit, setDit] = useState<{ texte: string; annuler?: () => void } | null>(null)
  const [, start] = useTransition()
  const page = useRef<HTMLDivElement>(null)
  const retour = useRef<string | null>(null)

  const date = (iso: string, jourSemaine = true) => new Date(iso).toLocaleDateString('fr-FR', {
    ...TZ, ...(jourSemaine ? { weekday: 'short' as const } : {}), day: 'numeric', month: 'short', ...(iso.startsWith(annee) ? {} : { year: 'numeric' as const }),
  })
  // Un ancien lien ou un ancien favori d'un feuilleton mène à sa nouvelle la plus récente
  const trouver = (id: string) => nouvelles.find(n => n.id === id) ?? nouvelles.find(n => n.avant.includes(id))
  const cles = (n: Nouvelle) => [n.id, ...n.avant].filter(id => garde.has(id))

  // L'article ouvert vit dans l'adresse (#actu-…) : liens de l'accueil, partage, bouton Retour
  useEffect(() => {
    const lire = () => {
      const id = window.location.hash.startsWith('#actu-') ? decodeURIComponent(window.location.hash.slice(6)) : null
      const n = id ? trouver(id) : undefined
      setOuverte(n?.id ?? null)
      if (n) {
        retour.current = n.id
        if (!n.ferme) {
          setLu(s => (s.has(n.id) ? s : new Set(s).add(n.id)))
          if (!lues.includes(n.id)) start(async () => { await markActualiteRead(n.id) })
        }
      }
    }
    lire()
    window.addEventListener('hashchange', lire)
    window.addEventListener('popstate', lire)
    return () => { window.removeEventListener('hashchange', lire); window.removeEventListener('popstate', lire) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nouvelles])

  useEffect(() => {
    if (ouverte) { page.current?.scrollIntoView({ block: 'start' }); return }
    const lien = retour.current && page.current?.querySelector(`a[href="#actu-${retour.current}"]`)
    if (lien) lien.scrollIntoView({ block: 'center' })
    retour.current = null
  }, [ouverte])

  useEffect(() => { if (!dit) return; const t = setTimeout(() => setDit(null), dit.annuler ? 5000 : 2800); return () => clearTimeout(t) }, [dit])

  const garder = (n: Nouvelle) => {
    const avant = new Set(garde), deja = cles(n), ids = deja.length ? deja : [n.id]
    setGarde(s => { const r = new Set(s); ids.forEach(id => (deja.length ? r.delete(id) : r.add(id))); return r })
    start(async () => {
      const res = await Promise.all(ids.map(id => toggleActualiteFavorite(id))).catch(() => [{ error: 'réseau' }])
      const rate = res.some(r => 'error' in r && r.error)
      if (rate) setGarde(avant)
      setDit({ texte: rate ? 'Pas enregistré, réessaie.' : deja.length ? 'Retirée de tes nouvelles gardées' : 'Gardée. Tu la retrouves en haut du journal.' })
    })
  }
  const cocher = (liste: { cle: string; etat: Etat }[], dire?: { texte: string; annuler?: () => void }) => {
    const avant = liste.map(c => ({ cle: c.cle, etat: etats.get(c.cle) ?? null }))
    const poser = (l: { cle: string; etat: Etat }[]) => setEtats(m => { const r = new Map(m); l.forEach(c => (c.etat ? r.set(c.cle, c.etat) : r.delete(c.cle))); return r })
    poser(liste)
    if (dire) setDit(dire)
    start(async () => {
      const res = await cocherJournal(liste).catch(() => ({ error: 'réseau' }))
      if ('error' in res && res.error) { poser(avant); setDit({ texte: 'Pas enregistré, réessaie.' }) }
    })
  }
  const changerDate = (d: DateRetenue, etat: Etat) => cocher([{ cle: d.cle, etat }], etat
    ? { texte: etat === 'fait' ? 'C’est fait, une de moins' : 'Retirée de tes dates', annuler: () => cocher([{ cle: d.cle, etat: null }]) } : undefined)
  // Toutes les étapes cochées : la date de cette nouvelle est faite aussi, et l'inverse
  const changerEtape = (n: Nouvelle, k: number, total: number) => {
    const cle = cleEtape(n.id, k), fait = etats.get(cle) === 'fait'
    const liste: { cle: string; etat: Etat }[] = [{ cle, etat: fait ? null : 'fait' }]
    const date = `date:${n.id}`
    if (n.echeance && etats.get(date) !== 'ecarte') {
      const toutes = !fait && Array.from({ length: total }, (_, i) => i).every(i => i === k || etats.get(cleEtape(n.id, i)) === 'fait')
      if (toutes !== (etats.get(date) === 'fait')) liste.push({ cle: date, etat: toutes ? 'fait' : null })
    }
    cocher(liste)
  }
  const rappel = etats.get('rappel') !== 'non'
  const trimestre = etats.get('urssaf-trimestre') === 'fait'
  const dates = pro && trimestre ? pro.datesTrimestre : datesMois
  const partager = async (n: Nouvelle) => {
    const url = n.source ?? 'https://guidhote.fr'
    if (navigator.share) { await navigator.share({ title: n.titre, url }).catch(() => {}); return }
    try { await navigator.clipboard.writeText(`${n.titre}\n${url}`); setDit({ texte: 'Lien copié' }) } catch { setDit({ texte: 'Le lien n’a pas pu être copié' }) }
  }

  const etiquette = (n: Nouvelle) => <div className="jo-q">{n.rubrique}<span>{date(n.date)}</span>{n.taVille && <b>Ta ville</b>}</div>
  const action = (n: Nouvelle) => n.action && <div className="jo-f"><b>{pro ? 'Pour toi' : 'Ce que tu fais'}</b>{n.action}</div>
  const lien = (n: Nouvelle, sansDate = false) => (
    <a key={n.id} href={`#actu-${n.id}`} className={lu.has(n.id) ? 'jo-n lu' : 'jo-n'}>{n.titre}{!sansDate && <small>{date(n.date)}</small>}</a>
  )
  const source = (n: Nouvelle) => siteDe(n.source) && (
    <a className="jo-l" href={n.source!} target="_blank" rel="noopener noreferrer">Lire sur {siteDe(n.source)} <ArrowUpRight size={13} weight="bold" /></a>
  )
  const garderBtn = (n: Nouvelle, seul = false) => {
    const on = cles(n).length > 0
    return <button type="button" className={on ? 'ja-pil on' : 'ja-pil'} aria-pressed={on} aria-label={seul ? `${on ? 'Ne plus garder' : 'Garder'} : ${n.titre}` : undefined} onClick={() => garder(n)}><BookmarkSimple size={16} weight={on ? 'fill' : 'bold'} />{!seul && (on ? 'Gardée' : 'Garder')}</button>
  }
  const histoire = (titre: string, etapes: Etape[]) => etapes.length > 0 && (
    <div className="jo-h"><h4>{titre}</h4><ul>{etapes.map(e => <li key={e.id}><span>{date(e.date, false)}</span><i /><span>{e.titre}</span></li>)}</ul></div>
  )
  const mur = (titre: string, texte: string) => (
    <section className="jr-hero jo-w">
      <div><h2>{titre}</h2><p>{texte}</p></div>
      <div className="px"><div className="pr">{prix} <small>par an</small></div><Link href={PAIEMENT} className="jc-cta y" style={{ color: '#3A2C00' }}>Lire tout le journal <ArrowRight size={15} weight="bold" /></Link></div>
    </section>
  )
  const petites = (liste: Annonce[], droite = false) => (
    <aside className={droite ? 'jo-ann r' : 'jo-ann'} aria-label="Petites annonces de Guidhôte"><div>
      <small>Petites annonces</small>
      <ul>{liste.map(a => <li key={a.id}><LienAnnonce a={a} /></li>)}</ul>
    </div></aside>
  )

  const ouvert = ouverte ? nouvelles.find(n => n.id === ouverte) : undefined
  const toast = (
    <div role="status" aria-live="polite" style={dit ? { position: 'fixed', left: '50%', bottom: 96, transform: 'translateX(-50%)', zIndex: 120, background: '#00261F', color: '#fff', padding: '11px 18px', borderRadius: 22, fontSize: 14, width: 'max-content', maxWidth: 'calc(100vw - 32px)', boxSizing: 'border-box', display: 'flex', gap: 14, alignItems: 'center' } : undefined}>
      {dit?.texte}{dit?.annuler && <button type="button" onClick={() => { const f = dit.annuler; setDit(null); f?.() }} style={{ background: 'none', border: 'none', color: '#FFD56B', font: 'inherit', fontWeight: 600, cursor: 'pointer', padding: 0 }}>Annuler</button>}
    </div>
  )

  if (ouvert) {
    const lisibles = nouvelles.filter(n => n !== ouvert && !n.ferme)
    const autres = [...lisibles.filter(n => n.rubrique === ouvert.rubrique && !lu.has(n.id)), ...lisibles].filter((n, i, l) => l.indexOf(n) === i).slice(0, 2)
    return (
      <div className="jr jo jc-vars ja" ref={page}>
        <ArticleView pro={!!pro} dire={texte => setDit({ texte })} n={ouvert} autres={autres} annonces={annonces} jour={jour} gardee={cles(ouvert).length > 0} faites={new Set([...etats].filter(e => e[1] === 'fait').map(e => e[0]))}
          onGarder={() => garder(ouvert)} onPartager={() => partager(ouvert)} onEtape={(k, total) => changerEtape(ouvert, k, total)}
          mur={mur('Lis la suite avec Standard', 'Cet article, ce que tu dois faire, et tout le journal.')} />
        {toast}
      </div>
    )
  }

  const [une, ...suite] = nouvelles
  const reste = nouvelles.slice(NOUVELLES_GRATUITES)
  const rubriques: string[] = pro?.rubriques ?? RUBRIQUES
  const vueRubrique = !!vue && rubriques.includes(vue)
  const mois = [...new Set(nouvelles.map(n => moisDe(n.date)))].sort().reverse()
  const mots = normaliser(q)
  const cherche = !!mots || !!vue
  const trouvees = !cherche ? [] : nouvelles.filter(n =>
    mots ? mots.split(' ').every(m => normaliser(`${n.titre} ${n.texte} ${n.action ?? ''}`).includes(m)) : vue === 'gardees' ? cles(n).length > 0 : vueRubrique ? n.rubrique === vue : moisDe(n.date) === vue)
  const fermer = () => { setQ(''); setVue(null) }

  const suiteDuJournal = reste.length === 0 ? null : (() => {
    const colonnes = <div className={pro ? 'jo-r p' : 'jo-r'}>{rubriques.map(r => ({ r, l: reste.filter(n => n.rubrique === r).slice(0, pro ? 3 : 4) })).map(({ r, l }) => <section key={r}><h4>{r}</h4>{l.length ? l.map(n => lien(n)) : <span className="jc-lab">Rien de neuf.</span>}
      {pro && l.length > 0 && <button type="button" className="jo-l" aria-label={`Tout voir : ${r}`} onClick={() => { setVue(r); page.current?.scrollIntoView({ block: 'start' }) }}>Tout voir <ArrowRight size={13} weight="bold" /></button>}</section>)}</div>
    return gratuit ? (
      <><div className="jo-fl">{colonnes}</div>{mur('La suite du journal est pour les abonnés', 'Tu viens de lire les 3 dernières nouvelles. Avec Standard, tu lis tout le reste : impôts, règles de ta ville, plateformes, et les dates à ne pas rater.')}</>
    ) : (
      <>{colonnes}<div className="jo-m"><span>Mois par mois</span>
        {(tousMois ? mois : mois.slice(0, 6)).map(m => <button key={m} type="button" className="jc-chip" onClick={() => { setVue(m); page.current?.scrollIntoView({ block: 'start' }) }}>{nomMois(m, annee)}</button>)}
        {!tousMois && mois.length > 6 && <button type="button" className="jo-l" onClick={() => setTousMois(true)}>Plus ancien</button>}
      </div></>
    )
  })()

  return (
    <div className="jr jo jc-vars" ref={page} id="journal">
      <div className="jr-c jo-p">
        <header className="jo-t">
          <h1>{pro?.titre ?? 'Le journal de l’hôte'}</h1>
          <div>
            <span>{majuscule(jourLong(jour))}</span>
            <div className="jo-o">
              {gratuit ? <span>Formule gratuite : les 3 dernières nouvelles</span> : (
                <label className="jo-s"><MagnifyingGlass size={16} /><input value={q} onChange={e => { setQ(e.target.value); setVue(null) }} placeholder="Chercher" aria-label="Chercher dans le journal" /></label>
              )}
              {(!gratuit || garde.size > 0) && <button type="button" className="jo-l" aria-pressed={vue === 'gardees'} onClick={() => { setQ(''); setVue(v => (v === 'gardees' ? null : 'gardees')) }}><BookmarkSimple size={16} weight={vue === 'gardees' ? 'fill' : 'regular'} />Gardées{garde.size > 0 && ` (${nouvelles.filter(n => cles(n).length).length})`}</button>}
            </div>
          </div>
        </header>

        {cherche ? (
          <>
            <div className="jo-k">
              <h3>{mots ? `« ${q.trim()} »` : vue === 'gardees' ? 'Tes nouvelles gardées' : vueRubrique ? vue : nomMois(vue!, annee)}</h3>
              <button type="button" className="jo-l" onClick={fermer}><CaretLeft size={14} weight="bold" />Revenir au journal</button>
            </div>
            {trouvees.length ? <div className="jo-li">{trouvees.slice(0, 80).map(n => lien(n))}</div>
              : <p className="jo-x" style={{ marginTop: 14 }}>{mots ? 'Rien sur ce sujet. Essaie un mot plus court.' : 'Aucune nouvelle gardée. Ouvre une nouvelle, puis touche « Garder ».'}</p>}
          </>
        ) : !une ? (
          <p className="jo-x" style={{ margin: '24px 0 0', textAlign: 'center' }}>Aucune nouvelle pour le moment. Reviens demain.</p>
        ) : (
          <>
            <div className="jo-1">
              <div className="jo-g">
                <article>
                  {etiquette(une)}<h2><a href={`#actu-${une.id}`}>{une.titre}</a></h2>
                  <div className={une.histoire.length ? 'jo-c2 h' : 'jo-c2'}>
                    <div><p className="jo-x">{une.texte}</p>{action(une)}</div>
                    {histoire('Comment on en est arrivé là', une.histoire)}
                  </div>
                  {pro && une.detail?.message && <MessageClients texte={une.detail.message} dire={texte => setDit({ texte })} />}
                  <div className="jo-b"><a className="jc-cta g" style={{ color: '#fff' }} href={`#actu-${une.id}`}>Lire la nouvelle <ArrowRight size={14} weight="bold" /></a>{garderBtn(une)}</div>
                </article>
                {!pro ? petites(annonces.slice(0, 6)) : !une.detail?.message && petites(annonces.slice(3))}
              </div>
              <div className="jo-d">
                {suite.slice(0, 2).map(n => <article key={n.id} className="jo-2">{etiquette(n)}<h3><a href={`#actu-${n.id}`}>{n.titre}</a></h3><p className="jo-x">{n.texte}</p>{action(n)}<div className="jo-b s">{source(n)}{garderBtn(n, true)}</div></article>)}
                {pro ? petites(annonces.slice(0, 3), true) : petites(annonces.slice(6), true)}
              </div>
            </div>

            {gratuit && suiteDuJournal}
          </>
        )}
      </div>
      {!cherche && une && dates.length > 0 && <DatesView dates={dates} urssaf={pro && { trimestre, onChange: t => cocher([{ cle: 'urssaf-trimestre', etat: t ? 'fait' : null }]) }} etats={etats} rappel={rappel} onEtat={changerDate}
        onRappel={() => cocher([{ cle: 'rappel', etat: rappel ? 'non' : null }], { texte: rappel ? 'Rappels coupés' : 'Je te préviens 7 jours avant' })} />}
      {!cherche && !gratuit && suiteDuJournal && <div className="jr-c jo-p">{suiteDuJournal}</div>}
      {toast}
    </div>
  )
}
