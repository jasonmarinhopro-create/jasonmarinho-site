'use client'

// Briques communes des pages Hôtes, Pros et Investisseurs (27/12/2026, maquette
// https://claude.ai/artifact/FBw5nkmmX4g9gSi38p4oPJ validée par Jason) : carte
// verte, « À voir en premier », filtres en chiffres, panneau d'une personne avec
// la raison et le message préparé. Rien ne part sans relecture et confirmation.
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CaretLeft, CaretRight, Check, Copy, DotsThree, EnvelopeSimple, MagnifyingGlass, PaperPlaneTilt, X } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import type { AVoir } from '@/lib/admin/a-voir'
import { marquerRegle } from './actions'
import { PEOPLE_CSS } from './people-css'

export type Icone = typeof Check
export const initiales = (nom: string) => nom.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?'
export const pl = (n: number, un: string, plusieurs = `${un}s`) => `${n.toLocaleString('fr-FR')} ${n > 1 ? plusieurs : un}`
export const dateFr = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }) : '')
export const TON: Record<AVoir['raison'], string> = { bloque: 'ro', depart: 'am', nouveau: '' }

export function PageGens({ children }: { children: React.ReactNode }) {
  return <div className="pe"><InlineStyle css={HH_CSS + PEOPLE_CSS} />{children}</div>
}

export function Avatar({ nom, photo, carre }: { nom: string; photo?: string | null; carre?: boolean }) {
  return <span aria-hidden className={`pe-av${carre ? ' sq' : ''}`} style={photo ? { backgroundImage: `url(${JSON.stringify(photo)})` } : undefined}>{photo ? '' : initiales(nom)}</span>
}

export function Haut({ em, pluriel, liste, nomDe, stats, carre, photoDe, ouvrir }: {
  em: string
  /** « hôtes », « pros » : dans la phrase */
  pluriel: [string, string]
  liste: AVoir[]
  nomDe: (id: string) => string
  photoDe?: (id: string) => string | null
  /** [nombre, libellé, libellé au singulier] */
  stats: Array<[number, string, string?]>
  carre?: boolean
  ouvrir: (id: string) => void
}) {
  const [tout, setTout] = useState(false)
  const n = liste.length
  const visibles = tout ? liste : liste.slice(0, 3)
  const premier = n ? nomDe(liste[0].id) : ''
  const chiffres = stats.filter(([v]) => v > 0)
  return (
    <div className={`pe-top${n ? '' : ' seul'}`}>
      <section className="hh-c hh-hero">
        <div className="hh-hero-top">
          <h1 className="hh-h1">Tes <em>{em}</em></h1>
          <p className="pe-ph">{n === 0 ? 'Personne n’attend rien de toi' : `${n} ${n > 1 ? `${pluriel[1]} ont` : `${pluriel[0]} a`} besoin de toi`}</p>
          {n > 0 && <button type="button" className="hh-cta y" style={{ marginTop: 18, maxWidth: '100%' }} onClick={() => ouvrir(liste[0].id)}><span className="pe-el">Commencer par {carre ? premier : premier.split(' ')[0]}</span><ArrowRight size={16} weight="bold" /></button>}
        </div>
        {chiffres.length > 0 && <div className="hh-hero-bottom"><div className="pe-st">{chiffres.map(([v, l, un]) => <div key={l}><b>{v.toLocaleString('fr-FR')}</b>{v === 1 && un ? un : l}</div>)}</div></div>}
      </section>
      {n > 0 && (
        <section className="hh-c pe-voir" style={{ ['--i' as string]: 1 }}>
          <div className="hh-lab">À voir en premier</div>
          <ul>
            {visibles.map(a => {
              const nom = nomDe(a.id)
              return (
                <li key={a.ref}>
                  <Avatar nom={nom} photo={photoDe?.(a.id)} carre={carre} />
                  <button type="button" className="pe-lig" onClick={() => ouvrir(a.id)}>
                    <span><b className="pe-nm">{nom}</b><i className={`pe-tag ${TON[a.raison]}`} style={{ fontStyle: 'normal' }}>{a.etiquette}</i></span>
                    <small>{a.texte}</small>
                  </button>
                  <button type="button" className="pe-b" aria-label={`Écrire à ${nom}`} onClick={() => ouvrir(a.id)}><EnvelopeSimple size={17} /><span>Lui écrire</span></button>
                </li>
              )
            })}
          </ul>
          {n > 3 && <button type="button" className="pe-rest" onClick={() => setTout(t => !t)}>{tout ? 'Montrer moins' : n === 4 ? 'Voir le dernier' : `Voir les ${n - 3} autres`}<ArrowRight size={16} /></button>}
        </section>
      )}
    </div>
  )
}

export function Segments<T extends string>({ items, valeur, choisir }: { items: Array<{ key: T; n: number; label: string }>; valeur: T | null; choisir: (k: T) => void }) {
  return (
    <div className="pe-seg" role="group" aria-label="Filtrer">
      {items.map(s => <button key={s.key} type="button" aria-pressed={valeur === s.key} className={valeur === s.key ? 'on' : undefined} onClick={() => choisir(s.key)}><b>{s.n}</b>{s.label}</button>)}
    </div>
  )
}

export interface MenuItem { label: string; Icon: Icone; onClick: () => void; danger?: boolean }
export function Barre({ q, setQ, placeholder, children, menu }: { q: string; setQ: (v: string) => void; placeholder: string; children?: React.ReactNode; menu?: MenuItem[] }) {
  return (
    <div className={`pe-out${menu?.length ? '' : ' nu'}`}>
      <label className="pe-find"><MagnifyingGlass size={17} /><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></label>
      {children}
      {menu && menu.length > 0 && <Menu items={menu} />}
    </div>
  )
}

export function Menu({ items }: { items: MenuItem[] }) {
  const [ouvert, setOuvert] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ouvert) return
    const clic = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOuvert(false) }
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOuvert(false) } }
    document.addEventListener('mousedown', clic)
    document.addEventListener('keydown', touche, true)
    return () => { document.removeEventListener('mousedown', clic); document.removeEventListener('keydown', touche, true) }
  }, [ouvert])
  return (
    <div ref={ref} className="pe-men-b" style={{ position: 'relative' }}>
      <button type="button" className="pe-b r" aria-label="Plus d’actions" aria-expanded={ouvert} onClick={() => setOuvert(o => !o)}><DotsThree size={22} weight="bold" /></button>
      {ouvert && <div className="pe-men">{items.map(i => <button key={i.label} type="button" className={i.danger ? 'ro' : undefined} onClick={() => { setOuvert(false); i.onClick() }}><i.Icon size={18} />{i.label}</button>)}</div>}
    </div>
  )
}

export function CopieMail({ email, rond }: { email: string; rond?: boolean }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" className={rond ? 'pe-b' : undefined} aria-label={`Copier ${email}`} onClick={async () => {
      try { await navigator.clipboard.writeText(email); setOk(true); setTimeout(() => setOk(false), 1600) } catch { /* presse-papier refusé */ }
    }}>{ok ? <Check size={15} weight="bold" /> : <Copy size={15} />}{ok ? 'Copié' : rond ? 'Copier l’e-mail' : 'E-mail'}</button>
  )
}

export function Panneau({ nom, sous, photo, carre, file, id, aller, fermer, menu, entete, children }: {
  nom: string; sous: string; photo?: string | null; carre?: boolean
  file: string[]; id: string; aller: (id: string) => void; fermer: () => void
  menu?: MenuItem[]; entete?: React.ReactNode; children: React.ReactNode
}) {
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape' && !/^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName ?? '')) fermer() }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [fermer])
  useEffect(() => { box.current?.scrollTo({ top: 0 }); box.current?.focus({ preventScroll: true }) }, [id])
  const i = file.indexOf(id)
  return (
    <>
      <div className="pe-fond" onClick={fermer} aria-hidden />
      <aside ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={nom} className="pe-pan" style={{ outline: 'none' }}>
        <header className="pe-ph0">
          <div className="pe-nav">
            {i >= 0 && file.length > 1 && <>
              <button type="button" className="pe-b r" aria-label="Personne précédente" disabled={i === 0} onClick={() => aller(file[i - 1])}><CaretLeft size={17} weight="bold" /></button>
              <span>{i + 1} sur {file.length}</span>
              <button type="button" className="pe-b r" aria-label="Personne suivante" disabled={i === file.length - 1} onClick={() => aller(file[i + 1])}><CaretRight size={17} weight="bold" /></button>
            </>}
            <span style={{ flex: 1 }} />
            {menu && menu.length > 0 && <div style={{ color: 'var(--text)' }}><Menu items={menu} /></div>}
            <button type="button" className="pe-b r" aria-label="Fermer" onClick={fermer}><X size={17} weight="bold" /></button>
          </div>
          <div className="pe-id"><Avatar nom={nom} photo={photo} carre={carre} /><span>{entete ?? <h2>{nom}</h2>}<p>{sous}</p></span></div>
        </header>
        <div className="pe-pb">{children}</div>
      </aside>
    </>
  )
}

export interface Lettre { cle: string; titre: string; objet: string; message: string; ref: string }
/** Message préparé, à relire : part de contact@guidhote.fr, comme l'onglet Mails */
export function Conseil({ lettre, email, nom, regler, onFait }: {
  lettre: Lettre; email: string | null; nom: string
  /** Montrer « C'est réglé » (la personne est dans une liste) */
  regler: boolean
  onFait: (ref: string) => void
}) {
  const [objet, setObjet] = useState(lettre.objet)
  const [texte, setTexte] = useState(lettre.message)
  const [etat, setEtat] = useState<'' | 'envoi' | 'parti'>('')
  const [err, setErr] = useState<string | null>(null)
  const { confirm, dialog } = useConfirm()
  useEffect(() => { setObjet(lettre.objet); setTexte(lettre.message); setEtat(''); setErr(null) // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lettre.cle])

  async function regle() {
    const r = await marquerRegle(lettre.ref).catch(() => ({ error: 'Pas enregistré, réessaie dans un instant.' }))
    if (r.error) { setErr(r.error); return false }
    onFait(lettre.ref)
    return true
  }
  async function envoyer() {
    if (!email || texte.trim().length < 2) { setErr('Écris d’abord ton message.'); return }
    if (!(await confirm({ message: `Envoyer ce message à ${nom} (${email}) ? Il part de ton adresse contact@guidhote.fr.`, confirmLabel: 'Envoyer' }))) return
    setEtat('envoi'); setErr(null)
    try {
      const fd = new FormData()
      fd.set('from', 'guidhote'); fd.set('to', email); fd.set('subject', objet); fd.set('text', texte); fd.set('signature', '1')
      const res = await fetch('/api/admin/mails/envoyer', { method: 'POST', body: fd, cache: 'no-store' })
      const j = await res.json().catch(() => null) as { ok?: boolean; error?: string } | null
      if (!res.ok || !j?.ok) throw new Error(j?.error ?? 'Le message n’est pas parti.')
      setEtat('parti')
      await regle()
    } catch (e) { setEtat(''); setErr(e instanceof Error ? e.message : 'Le message n’est pas parti.') }
  }
  return (
    <section className="pe-co">
      {dialog}
      <h3>{lettre.titre}</h3>
      {etat === 'parti' ? <p role="status" style={{ margin: '8px 0 0', fontSize: 14 }}>Message envoyé.</p> : !email ? <p style={{ margin: '8px 0 0', fontSize: 14 }}>Pas d’adresse e-mail pour cette personne.</p> : <>
        <input value={objet} onChange={e => setObjet(e.target.value)} aria-label="Objet" placeholder="Objet" />
        <textarea value={texte} onChange={e => setTexte(e.target.value)} aria-label="Message" placeholder="Ton message" />
        <p className="pe-no">Ta signature s’ajoute toute seule.</p>
      </>}
      {etat !== 'parti' && <div className="pe-rg">
        {email && <button type="button" className="pe-b y" disabled={etat === 'envoi'} onClick={envoyer}><PaperPlaneTilt size={17} />{etat === 'envoi' ? 'Envoi' : 'Envoyer'}</button>}
        {regler && <button type="button" className="pe-b n" disabled={etat === 'envoi'} title="Ne plus la montrer pendant 14 jours" onClick={() => void regle()}>C’est réglé</button>}
      </div>}
      {err && <p role="alert" style={{ margin: '10px 0 0', fontSize: 13.5, color: 'var(--danger)' }}>{err}</p>}
    </section>
  )
}

export const Titre = ({ children }: { children: React.ReactNode }) => <div className="hh-lab" style={{ marginBottom: 6 }}>{children}</div>
export function Tuiles({ items }: { items: Array<[React.ReactNode, string]> }) {
  return <div className="pe-til">{items.map(([v, l]) => <div key={l}><b>{v}</b>{l}</div>)}</div>
}
export function Lignes({ titre, items }: { titre: string; items: Array<[React.ReactNode, React.ReactNode] | null> }) {
  const l = items.filter((x): x is [React.ReactNode, React.ReactNode] => !!x)
  return l.length ? <section><Titre>{titre}</Titre>{l.map(([a, b], i) => <div key={i} className="pe-li"><span>{a}</span><span>{b}</span></div>)}</section> : null
}
export const NIVEAU = {
  actif: { label: 'Vu cette semaine', ton: '' },
  tiede: { label: 'À relancer', ton: 'am' },
  endormi: { label: 'Plus vu depuis 30 j', ton: 'gr' },
} as const

/** 24 cartes d'abord, le reste à la demande */
export function useSuite(cle: string) {
  const [n, setN] = useState(24)
  useEffect(() => setN(24), [cle])
  return { n, suite: (total: number) => total > n ? <div className="pe-plus"><button type="button" className="pe-b" onClick={() => setN(v => v + 24)}>Afficher la suite</button></div> : null }
}
