'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Calculator, CaretDown, CaretLeft, CaretRight, FileText, MagnifyingGlass, Scales, TextAa } from '@phosphor-icons/react/dist/ssr'
import { QUESTIONS, SOMMAIRE } from '@/lib/guide/sommaire'
import { normaliser } from '@/lib/actualites/journal'
import type { FicheRendue } from './GuideCards'
import { GLOSSARY } from './glossaire'

export interface NouveauteFiche { id: string; titre: string; date: string; recent: boolean }

const PANNEAUX: Record<string, string> = { comparer: 'Comparer les activités', mots: 'Les mots compliqués', documents: 'Documents officiels' }

/** Le Guide (24/12/2026, maquette validée par Jason) : un sommaire, une fiche à la fois.
 *  La fiche ouverte est dans l'adresse (#commun-taxe-sejour) : liens de l'app et bouton Retour. */
export default function GuideUI({ fiches, nouveautes, tableau, documents }: {
  fiches: Record<string, FicheRendue>; nouveautes: Record<string, NouveauteFiche[]>; tableau: React.ReactNode; documents: React.ReactNode
}) {
  const [ouvert, setOuvert] = useState('')
  const [q, setQ] = useState('')
  const [groupe, setGroupe] = useState(0)
  const page = useRef<HTMLDivElement>(null)
  const retour = useRef('')

  useEffect(() => {
    const lire = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      const ok = id in fiches || id in PANNEAUX
      if (ok) retour.current = id
      setOuvert(ok ? id : '')
    }
    lire()
    window.addEventListener('hashchange', lire)
    window.addEventListener('popstate', lire)
    return () => { window.removeEventListener('hashchange', lire); window.removeEventListener('popstate', lire) }
  }, [fiches])

  useEffect(() => {
    if (ouvert) { page.current?.scrollIntoView({ block: 'start' }); return }
    if (retour.current) page.current?.querySelector(`a[href="#${retour.current}"]`)?.scrollIntoView({ block: 'center' })
    retour.current = ''
  }, [ouvert])

  const revenir = <a href="#guide" className="jo-l" style={{ alignSelf: 'flex-start', color: 'var(--accent-text)' }}><CaretLeft size={14} weight="bold" />Tout le guide</a>

  if (ouvert in PANNEAUX) {
    return (
      <div className="jr jo jc-vars" ref={page}>
        {revenir}
        <section className="jr-c">
          <h3 style={{ margin: 0 }}>{PANNEAUX[ouvert]}</h3>
          {ouvert === 'comparer' ? tableau : ouvert === 'documents' ? documents : (
            <dl className="jo-dl">{GLOSSARY.map(g => <div key={g.term}><dt>{g.term}</dt><dd>{g.def}</dd></div>)}</dl>
          )}
        </section>
      </div>
    )
  }

  const f = fiches[ouvert]
  if (f) {
    const g = SOMMAIRE.find(x => x.fiches.some(y => y[0] === ouvert))!
    const neuf = nouveautes[ouvert] ?? []
    return (
      <div className="jr jo jc-vars" ref={page}>
        {revenir}
        <div className="jo-fi">
          <article className="jr-c"><div className="jc-lab" style={{ fontSize: 13 }}>{g.titre}, vérifié en septembre 2026</div><h1>{g.fiches.find(y => y[0] === ouvert)![1]}</h1>{f.regles}</article>
          <div>
            {neuf.length > 0 && (
              <section className="jr-c"><div className="jc-lab">Du nouveau sur ce sujet</div>
                {neuf.map(n => <Link key={n.id} prefetch={false} href={`/dashboard/actualites#actu-${n.id}`} className="jo-fe"><span>{n.titre}<small>{n.date}</small></span><CaretRight size={14} weight="bold" /></Link>)}
              </section>
            )}
            {f.liens}
            <section className="jr-c"><div className="jc-lab">Ta situation n&apos;est pas là ?</div><Link prefetch={false} href="/dashboard/entre-hotes/forum?ask=1" className="jo-fe"><span>Poser ma question<small>Réponse sous 48 h</small></span><ArrowRight size={14} weight="bold" /></Link></section>
          </div>
        </div>
      </div>
    )
  }

  const mots = normaliser(q).split(' ').filter(Boolean)
  const groupes = SOMMAIRE.map((g, i) => ({ ...g, i, fiches: g.fiches.filter(([id, t]) => mots.every(m => normaliser(`${t} ${fiches[id]?.recherche ?? ''}`).includes(m))) })).filter(g => g.fiches.length)

  return (
    <div className="jr jo jc-vars" ref={page} id="guide">
      <section className="jr-hero jo-hg">
        <h1>Qu&apos;est-ce que tu veux <em>savoir</em> ?</h1>
        <label className="jo-s"><MagnifyingGlass size={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="DPE, caution, taxe de séjour" aria-label="Chercher dans le guide" /></label>
        {!mots.length && <div className="jc-wrap">{QUESTIONS.map(([t, id]) => <a key={id} href={`#${id}`}>{t}</a>)}</div>}
      </section>

      <section className="jr-c">
        {groupes.length ? (
          <div className="jo-so">{groupes.map(g => {
            const on = !!mots.length || groupe === g.i
            return (
              <section key={g.titre} className={on ? 'on' : ''} style={{ order: g.i === 1 ? 2 : g.i === 2 ? 1 : g.i }}>
                <h2><span>{g.titre}</span><button type="button" aria-expanded={on} onClick={() => setGroupe(x => (x === g.i ? -1 : g.i))}>{g.titre}{on ? <CaretDown size={16} /> : <CaretRight size={16} />}</button></h2>
                {g.fiches.map(([id, t]) => <a key={id} href={`#${id}`} className="jo-fe"><span>{t}</span>{nouveautes[id]?.some(n => n.recent) && <em>du nouveau</em>}</a>)}
              </section>
            )
          })}
            {!mots.length && (
              <div className="jo-so2">
                <Link href="/dashboard/entre-hotes/forum?ask=1" prefetch={false} className="jo-e2"><b>Ta situation n&apos;est pas là{'\u00a0'}?</b><span>Pose ta question, réponse sous 48 h.</span><em>Poser ma question</em></Link>
                <a href="https://guidhote.fr/blog/driing-plateforme-vacances-sans-commissions" target="_blank" rel="noopener noreferrer" className="jo-e2"><b>Tu connais Driing{'\u00a0'}?</b><span>Une plateforme de réservation en direct, sans commission. J&apos;en suis co-fondateur.</span><em>Découvrir Driing</em></a>
              </div>
            )}
          </div>
        ) : <p className="jo-x" style={{ margin: 0 }}>Aucune fiche sur « {q.trim()} ». Essaie un mot plus court, ou <Link href="/dashboard/entre-hotes/forum?ask=1" prefetch={false} style={{ color: 'var(--accent-text)', fontWeight: 600 }}>pose ta question</Link>.</p>}
      </section>

      <section className="jr-c">
        <h3 style={{ margin: 0 }}>À garder sous la main</h3>
        <div className="jo-4">
          <a href="#comparer"><Scales size={22} /><span><b>Comparer les activités</b><small>Gîte, chambre d&apos;hôtes, conciergerie</small></span></a>
          <a href="#mots"><TextAa size={22} /><span><b>Les mots compliqués</b><small>LMNP, ERP, DPE, expliqués</small></span></a>
          <a href="#documents"><FileText size={22} /><span><b>Documents officiels</b><small>Cerfa, classement, déclaration</small></span></a>
          <Link href="/dashboard/simulateurs" prefetch={false}><Calculator size={22} /><span><b>Calculateurs</b><small>Impôts, statut, rentabilité</small></span></Link>
        </div>
      </section>
    </div>
  )
}
