'use client'

// QG (26/12/2026, 4e maquette validée par Jason : « il faut que ce soit le
// plus simple possible, le plus automatique »). Une seule page, de haut en bas :
// « À toi de jouer » (ce qui est bloqué, un bouton par ligne), « Avancent
// toutes seules » (chaque demande avec son chemin et ce qui va se passer),
// « Terminées ». Une demande bloquée monte en haut, une demande finie descend.
// Le message de l'hôte n'est jamais affiché ; son nom et ses coordonnées, dans
// la fiche seulement (Jason, 28/12/2026). Règles : lib/demandes/suite.ts.

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import {
  ArrowRight, ArrowCounterClockwise, Camera, CaretDown, Check, Copy, EnvelopeSimple, Heart, Hourglass, Lightbulb,
  MagnifyingGlass, Phone, ShareNetwork, Sparkle, Warning, WhatsappLogo, Wrench, X,
} from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { HH_CSS } from '../../hub-css'
import { CARTES_CSS } from '../_ui/cartes-css'
import { etablissementLabel } from '@/lib/pros/clienteles'
import { adequationLabel, besoinPhoto } from '@/lib/demandes/rules'
import { prosAProposer, proximiteLabel, texteAPartager, type ProChoix } from '@/lib/demandes/admin'
import { ISSUE_LABELS, trierSuite, type SuiteQG } from '@/lib/demandes/suite'
import type { DemandeQG, DemandesQGData } from './demandes-load'
import { attendreUnPro, reglerDemande, rouvrirDemande, saveDemandeNote, sendDemandeToPro } from './demandes-actions'
import { confirmDriingMember } from '../actions'

const METIER = {
  photographe: { label: 'Photographe', Icon: Camera },
  menage: { label: 'Ménage', Icon: Sparkle },
  depannage: { label: 'Dépannage', Icon: Wrench },
} as const
const ETAPES = ['Reçue', 'Envoyée', 'Prise en charge', 'Pro trouvé']
const PREMIERES = 5
const pl = (n: number, un: string, x = `${un}s`) => `${n} ${n > 1 ? x : un}`
const titre = (d: DemandeQG) => `${METIER[d.metier].label} à ${d.ville}`
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const cherche = (l: DemandeQG[], q: string) => { const k = norm(q.trim()); return k ? l.filter(d => norm(`${titre(d)} ${d.nom} ${d.email} ${d.telephone ?? ''}`).includes(k)) : l }

function besoinTxt(d: DemandeQG): string {
  return [d.etablissement && d.etablissement !== 'lcd' ? etablissementLabel(d.etablissement) : null, d.logement, d.frequence, d.quand, d.budget ? `budget ${d.budget}` : null]
    .filter(Boolean).join(' · ') || 'L’hôte n’a pas donné de détails.'
}

export interface AutreAFaire { id: string; type: 'driing' | 'signalement' | 'suggestion'; titre: string; sous: string; texte: string }

export default function QgView({ demandes: data, autres, boites, initialId }: {
  demandes: DemandesQGData
  /** Accès Driing, signalements et suggestions en attente */
  autres: AutreAFaire[]
  boites: { driing: number; reports: number; suggestions: number }
  initialId: string | null
}) {
  const toast = useToast()
  const [, startT] = useTransition()
  // Changements affichés tout de suite, oubliés dès que le serveur renvoie la page à jour
  const [local, setLocal] = useState<Record<string, Partial<DemandeQG>>>({})
  const [faits, setFaits] = useState<string[]>([])
  useEffect(() => { setLocal({}) }, [data])
  useEffect(() => { setFaits([]) }, [autres])
  const demandes = useMemo(() => data.demandes.map(d => (local[d.id] ? { ...d, ...local[d.id] } : d)), [data, local])
  const [ouverte, setOuverte] = useState<string | null>(initialId && data.demandes.some(d => d.id === initialId) ? initialId : null)
  const [tout, setTout] = useState(false)
  const [q, setQ] = useState('')
  const [qFini, setQFini] = useState('')

  const toi = trierSuite(demandes, 'toi')
  const route = trierSuite(demandes, 'route')
  const finies = trierSuite(demandes, 'fini')
  const autresLa = autres.filter(a => !faits.includes(a.id))
  const n = toi.length + autresLa.length
  const trouves = finies.filter(d => d.suite.issue === 'trouve').length
  const routeVue = cherche(route, q)
  const finiesVue = cherche(finies, qFini)
  const active = demandes.find(d => d.id === ouverte) ?? null

  const patch = (id: string, p: Partial<DemandeQG>) => setLocal(l => ({ ...l, [id]: { ...l[id], ...p } }))
  const oublie = (id: string) => setLocal(l => { const r = { ...l }; delete r[id]; return r })
  const fermer = useCallback(() => setOuverte(null), [])

  function agir(d: DemandeQG, suite: SuiteQG, action: (id: string) => Promise<{ ok: true } | { error: string }>, ok: string) {
    patch(d.id, { suite })
    setOuverte(null)
    startT(async () => {
      const res = await action(d.id)
      if ('error' in res) { oublie(d.id); toast.error(res.error) } else toast.success(ok)
    })
  }

  function confirmerDriing(a: AutreAFaire) {
    setFaits(l => [...l, a.id])
    startT(async () => {
      const res = await confirmDriingMember(a.id)
      if (res?.error) { setFaits(l => l.filter(x => x !== a.id)); toast.error('L’accès n’a pas été confirmé. Essaie encore.') }
      else toast.success('Accès Driing confirmé')
    })
  }

  const seules = route.length ? (route.length > 1 ? `${route.length} demandes avancent toutes seules.` : 'Une demande avance toute seule.') : ''
  const premiere = toi[0]
  const lead = n
    ? `${premiere ? `D’abord : ${titre(premiere)}, ${premiere.recue.toLowerCase()}. ` : ''}${seules}`.trim() || 'Un clic sur chaque ligne, et c’est fini.'
    : route.length ? `${seules} Si l’une se bloque, elle passe en haut.`
      : 'Aucune demande en cours. Dès qu’un hôte écrit, elle s’affiche ici et tu reçois un e-mail.'

  return (
    <div className="ac ac-page">
      <InlineStyle css={HH_CSS + CARTES_CSS} />
      <div className="ac-g">
        {data.error ? (
          <section className="hh-c"><p className="ac-err" role="alert">{data.error}</p></section>
        ) : (
          <section className="hh-c hh-hero lo">
            <div className="hh-hero-top">
              <h1 className="hh-h1">{n === 0 ? <>Rien <em>à faire</em></> : n === 1 ? <>Une chose <em>t’attend</em></> : <>{n} choses <em>t’attendent</em></>}</h1>
              <p className="hh-lead">{lead}</p>
              {premiere && <button type="button" className="hh-cta y" onClick={() => setOuverte(premiere.id)}>Choisir un pro <ArrowRight size={16} weight="bold" /></button>}
            </div>
          </section>
        )}

        {n > 0 && (
          <section className="hh-c" aria-label="À toi de jouer">
            <div className="ac-h"><h2 className="ac-t">À toi de jouer</h2>{n > 1 && <small>{n}, la plus urgente d’abord</small>}</div>
            {toi.map(d => <Ligne key={d.id} d={d} bloquee onOpen={() => setOuverte(d.id)} />)}
            {autresLa.map(a => {
              const Icon = a.type === 'driing' ? Heart : a.type === 'signalement' ? Warning : Lightbulb
              return (
                <div key={a.id} className="ac-dl a">
                  <span className="ac-ic y"><Icon size={18} weight="duotone" /></span>
                  <span><b>{a.titre}</b><small>{a.sous}</small></span>
                  <span className="q w">{a.texte}</span>
                  <span className="e">
                    {a.type === 'driing'
                      ? <button type="button" className="ac-b" onClick={() => confirmerDriing(a)}>Confirmer</button>
                      : <Link prefetch={false} className="ac-b" href={`/dashboard/admin/qg?onglet=${a.type === 'signalement' ? 'reports' : 'suggestions'}`}>Lire</Link>}
                  </span>
                </div>
              )
            })}
          </section>
        )}

        {route.length > 0 && (
          <section className="hh-c" aria-label="Avancent toutes seules">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="ac-h"><h2 className="ac-t">Avancent toutes seules</h2><small>{pl(route.length, 'demande')}</small></div>
              {route.length > PREMIERES && <Recherche value={q} onChange={setQ} />}
            </div>
            {(tout || q ? routeVue : routeVue.slice(0, PREMIERES)).map(d => <Ligne key={d.id} d={d} onOpen={() => setOuverte(d.id)} />)}
            {q && !routeVue.length && <p className="ac-n" style={{ padding: '14px 0 4px' }}>Aucune demande en route avec ces mots.</p>}
            {!q && !tout && route.length > PREMIERES && (
              <div className="ac-pl"><span>{PREMIERES} sur {route.length}</span><button type="button" className="ac-b" onClick={() => setTout(true)}>Voir les autres</button></div>
            )}
          </section>
        )}

        {finies.length > 0 && (
          <details className="ac-f">
            <summary><span>Terminées</span><small>{finies.length}{trouves ? `, dont ${trouves} avec un pro trouvé` : ''}</small><CaretDown className="car" size={16} /></summary>
            <div>
              {finies.length > 10 && <div style={{ paddingBottom: 10 }}><Recherche value={qFini} onChange={setQFini} /></div>}
              {finiesVue.slice(0, qFini ? 100 : 30).map(d => {
                const M = METIER[d.metier]
                return (
                  <button key={d.id} type="button" className="ac-r" style={{ border: 0, borderTop: '1px solid var(--line-soft)', background: 'none', color: 'var(--text)', textAlign: 'left', fontSize: 14 }} onClick={() => setOuverte(d.id)}>
                    <span className="ac-ic"><M.Icon size={17} weight="duotone" /></span>
                    <span className="x"><b>{titre(d)}</b><small>{d.recue}</small></span>
                    <span className="ac-tag">{ISSUE_LABELS[d.suite.issue ?? 'reglee']}</span>
                  </button>
                )
              })}
              {!qFini && finies.length > 30 && <p className="ac-n" style={{ paddingTop: 12 }}>Les 30 dernières. Cherche une ville pour retrouver une plus ancienne.</p>}
            </div>
          </details>
        )}

        <details className="ac-f">
          <summary><span>Ce qui part tout seul</span><small>quand un pro ou un hôte ne répond pas</small><CaretDown className="car" size={16} /></summary>
          <div className="ac-jr">
            <div><b>Jour 2</b>Le pro n’a pas répondu : la demande part à un autre. L’hôte reçoit « As-tu trouvé ? ».</div>
            <div><b>Jour 5</b>L’hôte n’a pas répondu : un deuxième et dernier e-mail. Le pro qui s’en occupe reçoit « Où en es-tu ? ».</div>
            <div><b>Le pro dit non</b>La demande repart aussitôt chez d’autres pros. S’il n’y en a plus, elle passe en haut.</div>
            <div><b>Jour 14</b>Toujours rien : elle se range toute seule dans Terminées. Tu peux la rouvrir.</div>
          </div>
        </details>

        {(boites.driing > 0 || boites.reports > 0 || boites.suggestions > 0) && (
          <p className="ac-n" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 18px', padding: '2px 4px' }}>
            {boites.driing > 0 && <Link prefetch={false} style={lien} href="/dashboard/admin/qg?onglet=driing">Membres Driing</Link>}
            {boites.reports > 0 && <Link prefetch={false} style={lien} href="/dashboard/admin/qg?onglet=reports">Signalements</Link>}
            {boites.suggestions > 0 && <Link prefetch={false} style={lien} href="/dashboard/admin/qg?onglet=suggestions">Suggestions</Link>}
          </p>
        )}
      </div>

      {active && (
        <Fiche
          key={active.id} d={active} pros={data.pros[active.metier]} suiteOk={data.suiteOk} onClose={fermer}
          onNote={note => patch(active.id, { note })}
          onRegler={() => agir(active, { ...active.suite, zone: 'fini', issue: 'reglee', texte: 'Tu l’as rangée ici.', tri: Date.now() }, reglerDemande, 'Rangée dans Terminées')}
          onRouvrir={() => agir(active, { ...active.suite, zone: 'route', issue: undefined, texte: 'Rouverte.', tri: Date.now() }, rouvrirDemande, 'Demande rouverte')}
          onAttendre={() => agir(active, { ...active.suite, zone: 'route', texte: 'Attend qu’un pro s’inscrive.', tri: Number.MAX_SAFE_INTEGER }, attendreUnPro, 'Elle partira au premier pro qui s’inscrit')}
        />
      )}
    </div>
  )
}

const lien: React.CSSProperties = { color: 'var(--text-2)', padding: '8px 0' }

function Recherche({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <label className="ac-ch"><MagnifyingGlass size={15} /><input type="search" value={value} onChange={e => onChange(e.target.value)} placeholder="Ville, nom ou e-mail" aria-label="Chercher une demande" /></label>
}

function Ligne({ d, bloquee, onOpen }: { d: DemandeQG; bloquee?: boolean; onOpen: () => void }) {
  const M = METIER[d.metier]
  const e = d.suite.etape
  const cl = (i: number) => [i < e ? 'f' : '', i === e - 1 ? 'm' : '', bloquee && i === e - 1 ? 'bl' : ''].filter(Boolean).join(' ')
  return (
    <button type="button" className={`ac-dl${bloquee ? ' a' : ''}`} onClick={onOpen}>
      <span className={`ac-ic${bloquee ? ' y' : ''}`}><M.Icon size={18} weight="duotone" /></span>
      <span><b>{titre(d)}</b><small>{d.recue}</small><span className="ac-mi" aria-hidden="true">{ETAPES.map((x, i) => <i key={x} className={cl(i)} />)}</span></span>
      <span className="ac-et" aria-label={`Étape : ${ETAPES[e - 1]}`}>{ETAPES.map((x, i) => <span key={x} className={cl(i)}>{x}</span>)}</span>
      <span className="q">{d.suite.texte.replace(/ ([?:])/g, '\u00a0$1')}</span>
      {bloquee && <span className="e"><span className="ac-b">Choisir un pro</span></span>}
    </button>
  )
}

/** Une ligne de contact : la valeur en clair, copier, puis écrire ou appeler */
function Coordonnee({ icone, valeur, href, action }: { icone: React.ReactNode; valeur: string; href: string; action: string }) {
  const toast = useToast()
  const [ok, setOk] = useState(false)
  const copier = () => navigator.clipboard?.writeText(valeur).then(() => { setOk(true); setTimeout(() => setOk(false), 2000) }).catch(() => toast.error('Copie impossible : sélectionne le texte.'))
  return (
    <div className="ac-r">
      <span className="ac-ic">{icone}</span>
      <span className="x" style={{ minWidth: 0, overflowWrap: 'anywhere', userSelect: 'text' }}><b>{valeur}</b></span>
      <button type="button" className="ac-b" onClick={copier} aria-label={`Copier ${valeur}`} title="Copier">{ok ? <Check size={16} weight="bold" /> : <Copy size={16} />}</button>
      <a className="ac-b" href={href}>{action}</a>
    </div>
  )
}

// ── La fiche, à droite (plein écran sur téléphone) ───────────────────────

function Fiche({ d, pros, suiteOk, onClose, onNote, onRegler, onRouvrir, onAttendre }: {
  d: DemandeQG; pros: ProChoix[]; suiteOk: boolean; onClose: () => void
  onNote: (n: string) => void; onRegler: () => void; onRouvrir: () => void; onAttendre: () => void
}) {
  const toast = useToast()
  const { confirm, dialog } = useConfirm()
  const [envoi, setEnvoi] = useState<string | null>(null)
  const [note, setNote] = useState(d.note)
  const garde = useRef(d.note)
  const [recherche, setRecherche] = useState('')
  const [chercher, setChercher] = useState(false)
  const [partager, setPartager] = useState(false)
  const [copie, setCopie] = useState(false)
  const [monte, setMonte] = useState(false)
  const croix = useRef<HTMLButtonElement>(null)
  const panneau = useRef<HTMLDivElement>(null)
  const finie = d.suite.zone === 'fini'
  const propositions = useMemo(() => prosAProposer(pros, d, recherche), [pros, d, recherche])
  // Sans recherche : seulement les pros de la zone ; les autres se cherchent par nom ou par ville
  const visibles = (chercher ? propositions : propositions.filter(p => p.score > 0)).slice(0, chercher ? 8 : 4)
  const partage = texteAPartager(d, true)
  const [ouvrirPros, setOuvrirPros] = useState(false)
  const montrePros = d.suite.zone === 'toi' || ouvrirPros

  const garderNote = useCallback(() => {
    if (note === garde.current) return
    garde.current = note
    onNote(note)
    saveDemandeNote(d.id, note).then(r => { if ('error' in r) toast.error('Ta note n’est pas enregistrée. Essaie encore.') }).catch(() => toast.error('Ta note n’est pas enregistrée. Essaie encore.'))
  }, [note, d.id, onNote, toast])
  const fermer = useCallback(() => { garderNote(); onClose() }, [garderNote, onClose])

  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    const o = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    setMonte(true)
    return () => { document.body.style.overflow = o; avant?.focus?.() }
  }, [])
  useEffect(() => { if (monte) croix.current?.focus() }, [monte])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      // Une confirmation est ouverte par-dessus : elle gère ses propres touches
      const f = panneau.current
      if (!f || (document.activeElement && document.activeElement !== document.body && !f.contains(document.activeElement))) return
      if (e.key === 'Escape') { fermer(); return }
      if (e.key !== 'Tab') return
      const l = [...f.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,textarea')]
      if (!l.length) return
      if (e.shiftKey && document.activeElement === l[0]) { e.preventDefault(); l[l.length - 1].focus() }
      else if (!e.shiftKey && document.activeElement === l[l.length - 1]) { e.preventDefault(); l[0].focus() }
    }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [fermer])

  async function envoyer(p: ProChoix) {
    if (!(await confirm({ message: `Envoyer la demande à ${p.nom} ? Il la reçoit par e-mail et dans ses Demandes reçues, avec les coordonnées de l’hôte, et l’hôte est prévenu.`, confirmLabel: 'Envoyer' }))) return
    setEnvoi(p.id)
    try {
      const res = await sendDemandeToPro(d.id, p.id)
      if ('error' in res) toast.error(res.error)
      // Pro gratuit qui a utilisé sa demande offerte : un aperçu, sans les coordonnées de l'hôte
      else if (res.apercu) toast.success(`Aperçu envoyé à ${res.nom}, sans les coordonnées (formule gratuite)`)
      else { toast.success(`Demande envoyée à ${res.nom}`); fermer() }
    } catch { toast.error('L’envoi n’est pas passé. Essaie encore dans un instant.') }
    setEnvoi(null)
  }

  if (!monte) return null
  return createPortal(
    <div className="ac ac-dr" onMouseDown={e => { if (e.target === e.currentTarget) fermer() }}>
      <div ref={panneau} role="dialog" aria-modal="true" aria-label={titre(d)}>
        <button ref={croix} type="button" className="ac-x" onClick={fermer} aria-label="Fermer"><X size={19} /></button>
        <h2>{titre(d)}</h2>
        <p className="ac-n">{besoinTxt(d)}</p>
        {d.autresVilles.length > 0 && <p className="ac-n" style={{ marginTop: 4 }}>Le même hôte cherche aussi à {d.autresVilles.join(', ')}.</p>}

        <h3>{d.nom || 'L’hôte'}</h3>
        <Coordonnee icone={<EnvelopeSimple size={17} />} valeur={d.email} href={`mailto:${d.email}?subject=${encodeURIComponent(`Ta demande à ${d.ville}`)}`} action="Écrire" />
        {d.telephone && <Coordonnee icone={<Phone size={17} />} valeur={d.telephone} href={`tel:${d.telephone.replace(/[^\d+]/g, '')}`} action="Appeler" />}
        {d.provenance && <p className="ac-n" style={{ marginTop: 8 }}>Venu de : {d.provenance}</p>}

        {!finie && montrePros && (
          <>
            <h3>{d.suite.zone === 'toi' ? 'À faire : choisir un pro' : 'Envoyer à un autre pro'}</h3>
            {visibles.map(p => (
              <div key={p.id} className="ac-r">
                <div><b>{p.nom}</b><small>{p.ville} · {proximiteLabel(p.score).toLowerCase()}{d.metier === 'photographe' && besoinPhoto(d.frequence) ? ` · ${adequationLabel(p.adequation)}` : ''}</small></div>
                <button type="button" className="ac-b" disabled={envoi !== null} onClick={() => envoyer(p)}>{envoi === p.id ? 'Envoi…' : 'Envoyer'}</button>
              </div>
            ))}
            {!visibles.length && <p className="ac-n" style={{ paddingBottom: 10 }}>{chercher ? 'Aucun pro ne correspond.' : `Aucun ${d.sent_to.length ? 'autre ' : ''}pro inscrit dans la zone.`}</p>}
            {chercher
              ? <label className="ac-ch"><MagnifyingGlass size={15} /><input autoFocus type="search" value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Nom ou ville du pro" aria-label="Chercher un pro" /></label>
              : pros.length > 0 && <button type="button" className="ac-r" onClick={() => setChercher(true)}><span className="ac-ic"><MagnifyingGlass size={17} /></span><span className="x"><b>Chercher un autre pro</b><small>par nom ou par ville</small></span></button>}
            <button type="button" className="ac-r" aria-expanded={partager} onClick={() => setPartager(v => !v)}><span className="ac-ic"><ShareNetwork size={17} /></span><span className="x"><b>Partager le besoin</b><small>à un pro pas encore inscrit, sans les coordonnées de l’hôte</small></span></button>
            {partager && (
              <div style={{ paddingBottom: 10 }}>
                <p className="ac-n" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', background: 'var(--tile-bg)', borderRadius: 14, padding: '12px 14px', marginBottom: 10 }}>{partage}</p>
                <div className="ac-w">
                  <button type="button" className="ac-b p" onClick={() => navigator.clipboard?.writeText(partage).then(() => { setCopie(true); setTimeout(() => setCopie(false), 2000) }).catch(() => toast.error('Copie impossible : sélectionne le texte.'))}>{copie ? <><Check size={15} weight="bold" /> Copié</> : <><Copy size={15} /> Copier</>}</button>
                  <a className="ac-b" href={`https://wa.me/?text=${encodeURIComponent(partage)}`} target="_blank" rel="noopener noreferrer"><WhatsappLogo size={16} /> WhatsApp</a>
                  <a className="ac-b" href={`mailto:?subject=${encodeURIComponent(`Un hôte cherche un pro à ${d.ville}`)}&body=${encodeURIComponent(partage)}`}><EnvelopeSimple size={16} /> E-mail</a>
                </div>
              </div>
            )}
            {suiteOk && d.suite.zone === 'toi' && d.suite.peutAttendre && <button type="button" className="ac-r" onClick={onAttendre}><span className="ac-ic"><Hourglass size={17} /></span><span className="x"><b>Attendre un nouveau pro</b><small>elle part toute seule au premier qui s’inscrit</small></span></button>}
          </>
        )}

        <h3>Où ça en est</h3>
        <div className="ac-tl">{d.parcours.map((p, i) => <div key={i} className={p.attente ? 'w' : undefined}>{p.texte}{p.quand && <small>{p.quand}</small>}</div>)}</div>
        {!finie && !montrePros && <button type="button" className="ac-b" style={{ marginTop: 6 }} onClick={() => setOuvrirPros(true)}>Envoyer à un autre pro</button>}

        <h3>Ma note</h3>
        <textarea className="ac-post" value={note} onChange={e => setNote(e.target.value)} onBlur={garderNote} placeholder="Pour toi seul, enregistrée toute seule" aria-label="Ma note" />

        <p style={{ marginTop: 20 }}>
          {finie
            ? (d.suite.issue === 'reglee' || d.suite.issue === 'sans_nouvelles' || d.suite.issue === 'aucun_pro') && suiteOk && <button type="button" className="ac-b" onClick={() => { garderNote(); onRouvrir() }}><ArrowCounterClockwise size={16} /> Rouvrir</button>
            : <button type="button" className="ac-b" onClick={() => { garderNote(); onRegler() }}><Check size={16} weight="bold" /> C’est réglé</button>}
        </p>
      </div>
      {dialog}
    </div>,
    document.body,
  )
}
