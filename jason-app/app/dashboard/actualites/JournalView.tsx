'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, BookmarkSimple, BookOpen, CaretLeft, DotsThree, MagnifyingGlass, ShareNetwork } from '@phosphor-icons/react/dist/ssr'
import { RUBRIQUES, moisDe, normaliser, siteDe, type DateRetenue, type Etape, type Nouvelle } from '@/lib/actualites/journal'
import type { Annonce } from '@/lib/actualites/annonces'
import { GUIDE_PATH } from '@/lib/guide/fiches'
import { markActualiteRead, toggleActualiteFavorite } from './actions'

const PAIEMENT = '/dashboard/actualites/abonnement'
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const TZ = { timeZone: 'Europe/Paris' } as const
const jourLong = (j: string) => new Date(`${j}T12:00:00Z`).toLocaleDateString('fr-FR', { ...TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const nomMois = (m: string, annee: string) => majuscule(new Date(`${m}-15T12:00:00Z`).toLocaleDateString('fr-FR', { ...TZ, month: 'long', ...(m.startsWith(annee) ? {} : { year: 'numeric' as const }) }))

export default function JournalView({ nouvelles, dates, gratuit, prix, jour, lues, gardees, annonces }: {
  nouvelles: Nouvelle[]; dates: DateRetenue[]; gratuit: boolean; prix: string; jour: string; lues: string[]; gardees: string[]; annonces: Annonce[]
}) {
  const annee = jour.slice(0, 4)
  const [ouverte, setOuverte] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [vue, setVue] = useState<string | null>(null) // « gardees » ou un mois « 2026-11 »
  const [tousMois, setTousMois] = useState(false)
  const [menu, setMenu] = useState(false)
  const [lu, setLu] = useState(() => new Set(lues))
  const [garde, setGarde] = useState(() => new Set(gardees))
  const [dit, setDit] = useState('')
  const [, start] = useTransition()
  const page = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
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
      setMenu(false)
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

  useEffect(() => {
    if (!menu) return
    const clic = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false) }
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    document.addEventListener('mousedown', clic); document.addEventListener('keydown', touche)
    return () => { document.removeEventListener('mousedown', clic); document.removeEventListener('keydown', touche) }
  }, [menu])

  useEffect(() => { if (!dit) return; const t = setTimeout(() => setDit(''), 2800); return () => clearTimeout(t) }, [dit])

  const garder = (n: Nouvelle) => {
    const avant = new Set(garde), deja = cles(n), ids = deja.length ? deja : [n.id]
    setMenu(false)
    setGarde(s => { const r = new Set(s); ids.forEach(id => (deja.length ? r.delete(id) : r.add(id))); return r })
    start(async () => {
      const res = await Promise.all(ids.map(id => toggleActualiteFavorite(id))).catch(() => [{ error: 'réseau' }])
      const rate = res.some(r => 'error' in r && r.error)
      if (rate) setGarde(avant)
      setDit(rate ? 'Pas enregistré, réessaie.' : deja.length ? 'Retirée des nouvelles gardées' : 'Gardée pour plus tard')
    })
  }
  const partager = async (n: Nouvelle) => {
    setMenu(false)
    const url = n.source ?? 'https://guidhote.fr'
    if (navigator.share) { await navigator.share({ title: n.titre, url }).catch(() => {}); return }
    try { await navigator.clipboard.writeText(`${n.titre}\n${url}`); setDit('Lien copié') } catch { setDit('Le lien n’a pas pu être copié') }
  }

  const etiquette = (n: Nouvelle) => <div className="jo-q">{n.rubrique}<span>{date(n.date)}</span>{n.taVille && <b>Ta ville</b>}</div>
  const action = (n: Nouvelle) => n.action && <div className="jo-f"><b>Ce que tu fais</b>{n.action}</div>
  const lien = (n: Nouvelle, sansDate = false) => (
    <a key={n.id} href={`#actu-${n.id}`} className={lu.has(n.id) ? 'jo-n lu' : 'jo-n'}>{n.titre}{!sansDate && <small>{date(n.date)}</small>}</a>
  )
  const source = (n: Nouvelle) => siteDe(n.source) && (
    <a className="jo-l" href={n.source!} target="_blank" rel="noopener noreferrer">Lire sur {siteDe(n.source)} <ArrowUpRight size={13} weight="bold" /></a>
  )
  const barre = (n: Nouvelle) => (
    <div className="jo-b" ref={menuRef}>
      {siteDe(n.source) && <a className="jc-cta g" style={{ color: '#fff' }} href={n.source!} target="_blank" rel="noopener noreferrer">Lire sur {siteDe(n.source)} <ArrowUpRight size={14} weight="bold" /></a>}
      <button type="button" className="jc-rb" aria-label="Autres choix" aria-expanded={menu} onClick={() => setMenu(m => !m)}><DotsThree size={22} weight="bold" /></button>
      {menu && (
        <div className="jc-pop">
          <button type="button" className="jc-mi" onClick={() => garder(n)}><BookmarkSimple size={17} weight={cles(n).length ? 'fill' : 'regular'} />{cles(n).length ? 'Ne plus garder' : 'Garder pour plus tard'}</button>
          <button type="button" className="jc-mi" onClick={() => partager(n)}><ShareNetwork size={17} />Partager</button>
        </div>
      )}
    </div>
  )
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
  const toast = <div role="status" aria-live="polite" style={dit ? { position: 'fixed', left: '50%', bottom: 96, transform: 'translateX(-50%)', zIndex: 120, background: '#00261F', color: '#fff', padding: '11px 18px', borderRadius: 999, fontSize: 14, whiteSpace: 'nowrap' } : undefined}>{dit}</div>

  if (ouvert) {
    const autres = nouvelles.filter(n => n !== ouvert && (gratuit ? !n.ferme : n.rubrique === ouvert.rubrique)).slice(0, 5)
    return (
      <div className="jr jo jc-vars" ref={page}>
        <a href="#journal" className="jo-l" style={{ alignSelf: 'flex-start', color: 'var(--accent-text)' }}><CaretLeft size={14} weight="bold" />Le journal</a>
        <article className="jr-c jo-a">
          <div>
            {etiquette(ouvert)}<h1>{ouvert.titre}</h1>
            {ouvert.ferme
              ? <><p className="jo-x jo-cut">{ouvert.texte}…</p>{mur('Lis la suite avec Standard', 'Cet article, ce que tu dois faire, et tout le journal.')}</>
              : <><p className="jo-x">{ouvert.texte}</p>{action(ouvert)}{histoire('Toute l’histoire', ouvert.histoire)}{barre(ouvert)}</>}
          </div>
          <aside>
            {autres.length > 0 && <><h4>{gratuit ? 'Tu peux lire' : `Aussi dans ${ouvert.rubrique}`}</h4>{autres.map(n => lien(n))}</>}
            {!ouvert.ferme && ouvert.fiche && <Link prefetch={false} href={`${GUIDE_PATH}#${ouvert.fiche}`} className="jo-l" style={{ color: 'var(--accent-text)' }}><BookOpen size={16} />La fiche du guide</Link>}
            {!ouvert.ferme && <LienAnnonce a={annonces[0]} className="jo-e2" />}
          </aside>
        </article>
        {toast}
      </div>
    )
  }

  const [une, ...suite] = nouvelles
  const reste = nouvelles.slice(3)
  const mois = [...new Set(nouvelles.map(n => moisDe(n.date)))].sort().reverse()
  const mots = normaliser(q)
  const cherche = !!mots || !!vue
  const trouvees = !cherche ? [] : nouvelles.filter(n =>
    mots ? mots.split(' ').every(m => normaliser(`${n.titre} ${n.texte} ${n.action ?? ''}`).includes(m)) : vue === 'gardees' ? cles(n).length > 0 : moisDe(n.date) === vue)
  const fermer = () => { setQ(''); setVue(null) }

  return (
    <div className="jr jo jc-vars" ref={page} id="journal">
      <div className="jr-c jo-p">
        <header className="jo-t">
          <h1>Le journal de l&apos;hôte</h1>
          <div>
            <span>{majuscule(jourLong(jour))}</span>
            <div className="jo-o">
              {gratuit ? <span>Formule gratuite : les 3 dernières nouvelles</span> : (
                <label className="jo-s"><MagnifyingGlass size={16} /><input value={q} onChange={e => { setQ(e.target.value); setVue(null) }} placeholder="Chercher" aria-label="Chercher dans le journal" /></label>
              )}
              {(!gratuit || garde.size > 0) && <button type="button" className="jo-l" aria-pressed={vue === 'gardees'} onClick={() => { setQ(''); setVue(v => (v === 'gardees' ? null : 'gardees')) }}><BookmarkSimple size={16} weight={vue === 'gardees' ? 'fill' : 'regular'} />Gardées</button>}
            </div>
          </div>
        </header>

        {cherche ? (
          <>
            <div className="jo-k">
              <h3>{mots ? `« ${q.trim()} »` : vue === 'gardees' ? 'Tes nouvelles gardées' : nomMois(vue!, annee)}</h3>
              <button type="button" className="jo-l" onClick={fermer}><CaretLeft size={14} weight="bold" />Revenir au journal</button>
            </div>
            {trouvees.length ? <div className="jo-li">{trouvees.slice(0, 80).map(n => lien(n))}</div>
              : <p className="jo-x" style={{ marginTop: 14 }}>{mots ? 'Rien sur ce sujet. Essaie un mot plus court.' : 'Aucune nouvelle gardée. Dans un article, touche « … » puis « Garder pour plus tard ».'}</p>}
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
                  {barre(une)}
                </article>
                {petites(annonces.slice(0, 6))}
              </div>
              <div className="jo-d">
                {suite.slice(0, 2).map(n => <article key={n.id} className="jo-2">{etiquette(n)}<h3><a href={`#actu-${n.id}`}>{n.titre}</a></h3><p className="jo-x">{n.texte}</p>{action(n)}{source(n)}</article>)}
                {petites(annonces.slice(6), true)}
              </div>
            </div>

            {dates.length > 0 && (
              <section className="jo-e"><h3 style={{ margin: '0 0 14px' }}>Dates à retenir</h3><ul>
                {dates.map(d => {
                  const j = new Date(`${d.date}T12:00:00Z`)
                  return <li key={d.id}><a href={`#actu-${d.id}`}><span className="jo-j"><i>{j.getUTCDate() === 1 ? '1er' : j.getUTCDate()}</i>{j.toLocaleDateString('fr-FR', { ...TZ, month: 'short' })}</span><span><b>{d.texte}</b>{d.note && <small>{d.note}</small>}</span></a></li>
                })}
              </ul></section>
            )}

            {reste.length > 0 && (() => {
              const rubriques = <div className="jo-r">{RUBRIQUES.map(r => ({ r, l: reste.filter(n => n.rubrique === r).slice(0, 4) })).map(({ r, l }) => <section key={r}><h4>{r}</h4>{l.length ? l.map(n => lien(n)) : <span className="jc-lab">Rien de neuf.</span>}</section>)}</div>
              return gratuit ? (
                <><div className="jo-fl">{rubriques}</div>{mur('La suite du journal est pour les abonnés', 'Tu viens de lire les 3 dernières nouvelles. Avec Standard, tu lis tout le reste : impôts, règles de ta ville, plateformes, et les dates à ne pas rater.')}</>
              ) : (
                <>{rubriques}<div className="jo-m"><span>Mois par mois</span>
                  {(tousMois ? mois : mois.slice(0, 6)).map(m => <button key={m} type="button" className="jc-chip" onClick={() => { setVue(m); page.current?.scrollIntoView({ block: 'start' }) }}>{nomMois(m, annee)}</button>)}
                  {!tousMois && mois.length > 6 && <button type="button" className="jo-l" onClick={() => setTousMois(true)}>Plus ancien</button>}
                </div></>
              )
            })()}
          </>
        )}
      </div>
      {toast}
    </div>
  )
}

function LienAnnonce({ a, className }: { a: Annonce; className?: string }) {
  const contenu = <><b>{a.titre}</b><span>{a.texte}</span><em>{a.lien}</em></>
  return a.href.startsWith('/')
    ? <Link href={a.href} prefetch={false} className={className}>{contenu}</Link>
    : <a href={a.href} target="_blank" rel="noopener noreferrer" className={className}>{contenu}</a>
}
