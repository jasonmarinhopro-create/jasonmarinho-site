'use client'

// « Mes clients » des pros (refait le 23/12/2026, maquettes validées par Jason) :
// qui recontacter, la liste, le client ouvert à côté avec son histoire (devis,
// demandes, avis). Téléphone : le client s'ouvre sur son propre écran, le bouton
// retour ramène à la liste. Calculs dans lib/pros/carnet.ts (testés).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { PencilSimple, PaperPlaneTilt, ArrowLeft, Bell, CaretRight, Check, EnvelopeSimple, House, Hourglass, MagnifyingGlass, AddressBook, Phone, Plus, Receipt, Star, UserPlus, X } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useOpenFromUrl } from '@/lib/nav/use-open-from-url'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { PP_CSS } from '@/components/pros/pages-css'
import { FEUILLE_CSS } from '@/components/pros/feuille-css'
import { CC_CSS } from './clients/clients-css'
import { CollerFeuille, EcrireFeuille, FicheFeuille, STATUTS } from './clients/ClientsFenetres'
import { aRecontacter, messageClient, suivreClients, type CarnetAvis, type CarnetDemande, type CarnetDoc, type ClientSuivi, type Evenement, type Raison } from '@/lib/pros/carnet'
import { sansAccent } from '@/lib/pros/groupes-liste'

export interface ProClient {
  id: string
  nom: string
  email: string | null
  telephone: string | null
  ville: string | null
  logement: string | null
  statut: 'prospect' | 'client' | 'fidele' | string
  notes: string | null
  created_at: string
  source_contact_id?: string | null
  recontacte_at?: string | null
}

export interface ProClientInput {
  nom: string
  email?: string
  telephone?: string
  ville?: string
  logement?: string
  statut?: string
  notes?: string
}

export interface ClientsActions {
  onCreate: (data: ProClientInput) => Promise<{ id?: string; error?: string }>
  onUpdate: (clientId: string, data: ProClientInput) => Promise<{ error?: string }>
  onDelete: (clientId: string) => Promise<{ error?: string }>
  onImport: (texte: string) => Promise<{ clients?: ProClient[]; error?: string }>
  onRecontacte: (clientId: string) => Promise<{ error?: string }>
}

interface Props extends ClientsActions {
  clients: ProClient[]; docs: CarnetDoc[]; demandes: CarnetDemande[]; avis: CarnetAvis[]
  today: string
  metier: 'photographe' | 'menage' | 'depannage'
  /** Espace du pro : /dashboard/ma-fiche-… */
  espace: string
  /** Nom au bas des messages */
  signature: string
}

type Fenetre = { k: 'nouveau' } | { k: 'modifier' } | { k: 'coller'; depart?: string } | { k: 'ecrire'; id: string; raison: Raison | null; doc?: string }

const PAGE = 8
const pl = (n: number) => (n > 1 ? 's' : '')
const euros = (n: number) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: 0 }).replace(/[\u202f\u00a0]/g, ' ')} €`
const date = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })
const initiale = (nom: string) => (nom.match(/\p{L}|\d/u)?.[0] ?? '?').toUpperCase()
const lieu = (c: ProClient) => [c.logement, c.ville].filter(Boolean).join(', ')
const lienTel = (t: string) => `tel:${t.replace(/\(0\)/g, '').replace(/[^\d+]/g, '')}`
const vide = (x?: string) => x?.trim() || null
const versFiche = (c: ProClient): ProClientInput => ({ nom: c.nom, email: c.email ?? '', telephone: c.telephone ?? '', ville: c.ville ?? '', logement: c.logement ?? '', statut: c.statut, notes: c.notes ?? '' })
const appliquer = (c: ProClient, f: ProClientInput): ProClient => ({ ...c, nom: f.nom, email: vide(f.email), telephone: vide(f.telephone), ville: vide(f.ville), logement: vide(f.logement), statut: f.statut ?? c.statut, notes: vide(f.notes) })

export default function ClientsCrm({ clients: initial, docs, demandes, avis, today, metier, espace, signature, onCreate, onUpdate, onDelete, onImport, onRecontacte }: Props) {
  const [clients, setClients] = useState(initial)
  const [sel, setSel] = useState<string | null>(null)
  const [ouvert, setOuvert] = useState(false)
  const [filtre, setFiltre] = useState('tous')
  const [q, setQ] = useState('')
  const [tout, setTout] = useState(false)
  const [toutRec, setToutRec] = useState(false)
  const [fen, setFen] = useState<Fenetre | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const { confirm, dialog } = useConfirm()
  // « Ajouter un client » du bouton + de la barre du bas (?new=1)
  useOpenFromUrl('1', () => setFen({ k: 'nouveau' }))

  // Téléphone : un client ouvert ajoute une étape à l'historique
  const pousse = useRef(false)
  const defil = useRef(0)
  const revenir = useCallback(() => { setOuvert(false); requestAnimationFrame(() => window.scrollTo({ top: defil.current })) }, [])
  useEffect(() => {
    const onPop = () => { if (pousse.current) { pousse.current = false; revenir() } }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [revenir])
  const fermer = () => { if (pousse.current) window.history.back(); else revenir() }
  function ouvrir(id: string) {
    setSel(id)
    if (!window.matchMedia('(max-width:860px)').matches) return
    defil.current = window.scrollY
    if (!pousse.current) { pousse.current = true; window.history.pushState(window.history.state, '') }
    setOuvert(true)
    requestAnimationFrame(() => window.scrollTo({ top: 0 }))
  }

  const suivis = useMemo(() => suivreClients(clients, docs, demandes, avis, today), [clients, docs, demandes, avis, today])
  const rec = useMemo(() => aRecontacter(suivis, today), [suivis, today])
  const parId = useMemo(() => new Map(suivis.map(c => [c.id, c])), [suivis])
  const n = (s: string) => clients.filter(c => c.statut === s).length
  const liste = useMemo(() => {
    const cherche = sansAccent(q)
    return suivis.filter(c => (filtre === 'tous' || c.statut === filtre) && (!cherche || [c.nom, c.email, c.telephone, c.ville, c.logement].some(v => v && sansAccent(v).includes(cherche))))
  }, [suivis, filtre, q])
  const actuel = (sel && parId.get(sel)) || liste[0] || suivis[0]
  const montre = tout || q ? liste : liste.slice(0, PAGE)

  async function modifier(id: string, f: ProClientInput): Promise<string | null> {
    const avant = clients.find(c => c.id === id)
    if (!avant) return null
    setErr(null)
    setClients(cs => cs.map(c => (c.id === id ? appliquer(c, f) : c)))
    const res = await onUpdate(id, f).catch(() => ({ error: 'Pas de connexion. Réessaie dans un instant.' }))
    if (!res?.error) return null
    setClients(cs => cs.map(c => (c.id === id ? avant : c)))
    return res.error
  }
  const statut = async (c: ProClient, s: string) => { if (c.statut !== s) setErr(await modifier(c.id, { ...versFiche(c), statut: s })) }

  async function supprimer(c: ProClient) {
    if (!(await confirm({ message: `Supprimer ${c.nom} de ton carnet ? Ses demandes et ses devis ne sont pas touchés.`, confirmLabel: 'Supprimer', danger: true }))) return
    const res = await onDelete(c.id).catch(() => ({ error: 'Pas de connexion. Réessaie dans un instant.' }))
    if (res?.error) return setErr(res.error)
    setClients(cs => cs.filter(x => x.id !== c.id))
    setSel(null)
    if (ouvert) fermer()
  }

  function recontacte(id: string) {
    setClients(cs => cs.map(c => (c.id === id ? { ...c, recontacte_at: new Date().toISOString() } : c)))
    onRecontacte(id).catch(() => undefined)
  }

  const cible = fen?.k === 'ecrire' ? parId.get(fen.id) : undefined
  const devisCible = fen?.k === 'ecrire' && fen.doc ? docs.find(d => d.id === fen.doc) : undefined
  const fenetres = (
    <>
      {dialog}
      {fen?.k === 'nouveau' && <FicheFeuille client={null} onClose={() => setFen(null)} onColler={() => setFen({ k: 'coller' })} onSave={async f => {
        const res = await onCreate(f)
        if (res?.error || !res?.id) return res?.error ?? 'Enregistrement impossible. Réessaie.'
        const id = res.id
        setClients(cs => [appliquer({ id, nom: '', email: null, telephone: null, ville: null, logement: null, statut: 'client', notes: null, created_at: new Date().toISOString() }, f), ...cs])
        setFiltre('tous'); setQ(''); setFen(null); setSel(id)
        return null
      }} />}
      {fen?.k === 'modifier' && actuel && <FicheFeuille client={actuel} onClose={() => setFen(null)} onSave={async f => {
        const e = await modifier(actuel.id, f)
        if (!e) setFen(null)
        return e
      }} />}
      {fen?.k === 'coller' && <CollerFeuille clients={clients} depart={fen.depart} onClose={() => setFen(null)} onImport={async t => {
        const res = await onImport(t)
        if (res?.error || !res?.clients) return res?.error ?? 'Enregistrement impossible. Réessaie.'
        const nouveaux = res.clients
        setClients(cs => [...nouveaux, ...cs]); setFen(null)
        return null
      }} />}
      {fen?.k === 'ecrire' && cible && <EcrireFeuille client={cible} sujet={fen.raison === 'devis' ? 'Votre devis' : `Message de ${signature}`}
        depart={messageClient(fen.raison, cible, metier, signature, devisCible && { lien: devisCible.public_token ? `https://app.guidhote.fr/doc/${devisCible.public_token}` : undefined, montant: devisCible.total_ttc, envoye: devisCible.sent_at ?? devisCible.issue_date })}
        onEnvoi={() => recontacte(cible.id)} onClose={() => setFen(null)} />}
    </>
  )
  const css = <><InlineStyle css={HH_CSS} /><InlineStyle css={PP_CSS} /><InlineStyle css={FEUILLE_CSS} /><InlineStyle css={CC_CSS} /></>

  if (!actuel) return <div className="pp cc">{css}{fenetres}<Neuf espace={espace} onAjouter={() => setFen({ k: 'nouveau' })} onColler={depart => setFen({ k: 'coller', depart })} /></div>

  const total = suivis.reduce((s, c) => s + c.montant, 0)
  const nbClients = clients.length - n('prospect')
  const chiffres = [
    nbClients > 0 && [`Client${pl(nbClients)}`, String(nbClients)],
    n('prospect') > 0 && [`Prospect${pl(n('prospect'))}`, String(n('prospect'))],
    n('fidele') > 0 && total === 0 && [`Fidèle${pl(n('fidele'))}`, String(n('fidele'))],
    total > 0 && ['Devis acceptés', euros(total)],
  ].filter(Boolean) as string[][]
  const recs = toutRec ? rec : rec.slice(0, 3)

  return (
    <div className={`pp cc${ouvert ? ' ouvert' : ''}`}>
      {css}{fenetres}
      <section className="hh-c hh-hero pp-hero cc-hero plein">
        <div>
          <h1 className="hh-h1">Mes <em>clients</em></h1>
          <p className="ordi">Tes hôtes, leurs logements et tout ce que vous avez fait ensemble.</p>
          <p className="tel">{[nbClients > 0 && `${nbClients} client${pl(nbClients)}`, n('prospect') > 0 && `${n('prospect')} prospect${pl(n('prospect'))}`].filter(Boolean).join(', ')}</p>
          <button type="button" className="mn-b y ordi" onClick={() => setFen({ k: 'nouveau' })}><Plus size={17} weight="bold" /> Ajouter un client</button>
        </div>
        <div className={`pp-gl pp-stats${chiffres.length === 1 ? ' seul' : ''}`}>{chiffres.map(([l, v]) => <div key={l}><small>{l}</small><div className="pp-n">{v}</div></div>)}</div>
        <span className="tel"><button type="button" className="mn-b y" onClick={() => setFen({ k: 'nouveau' })}><Plus size={17} weight="bold" /> Ajouter</button></span>
      </section>

      {err && <p className="mn-err" role="alert">{err}</p>}

      {rec.length > 0 && (
        <section className="hh-c cc-card">
          <div className="hh-ct" style={{ marginTop: 0 }}>À recontacter</div>
          <div className={`cc-rec${rec.length === 1 ? ' un' : rec.length === 2 ? ' deux' : ''}`}>
            {recs.map(r => {
              const c = parId.get(r.id)!
              return (
                <button type="button" key={r.id} onClick={() => setFen({ k: 'ecrire', id: r.id, raison: r.raison, doc: r.doc })}>
                  <span className="cc-av" style={{ background: '#FFD56B', color: '#2E2300' }} aria-hidden="true">{initiale(c.nom)}</span>
                  <span className="o"><b>{c.nom}</b><small>{r.texte}</small></span>
                  <span className="mn-r" title={r.raison === 'devis' ? 'Relancer' : 'Écrire'}><PaperPlaneTilt size={19} weight="bold" aria-label={r.raison === 'devis' ? 'Relancer' : 'Écrire'} /></span>
                </button>
              )
            })}
          </div>
          {rec.length > 3 && <button type="button" data-apercu-ok className="pp-more" style={{ marginTop: 10 }} onClick={() => setToutRec(x => !x)}>{toutRec ? 'Voir moins' : `Voir les ${rec.length}`}</button>}
        </section>
      )}

      <div className="cc-two">
        <section className="hh-c cc-liste">
          {clients.length > 4 && (
            <>
              <label className="cc-find"><MagnifyingGlass size={18} /><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Nom, ville, logement" aria-label="Chercher un client" /></label>
              <div className="hh-tabs cc-tabs" role="group" aria-label="Filtrer">
                {[['tous', 'Tous', clients.length] as const, ...([['prospect', 'Prospects'], ['fidele', 'Fidèles']] as const).map(([k, l]) => [k, l, n(k)] as const)].filter(([k, , x]) => k === 'tous' || x > 0).map(([k, l, x]) => (
                  <button key={k} type="button" data-apercu-ok aria-pressed={filtre === k} className={filtre === k ? 'on' : undefined} onClick={() => { setFiltre(k); setSel(null) }}>{l}<span>{x}</span></button>
                ))}
              </div>
            </>
          )}
          {liste.length === 0 ? <p className="cc-rien">Personne ne correspond à ta recherche.</p> : (
            <ul className="cc-li" style={clients.length > 4 ? undefined : { marginTop: 0 }}>
              {montre.map(c => (
                <li key={c.id}>
                  <button type="button" data-apercu-ok className={c.id === actuel.id ? 'on' : undefined} onClick={() => ouvrir(c.id)}>
                    <span className="cc-av" aria-hidden="true">{initiale(c.nom)}</span>
                    <span className="x"><b><span>{c.nom}</span>{c.statut === 'fidele' && <Star size={15} weight="fill" aria-label="Fidèle" />}</b>
                      <small>{[c.statut === 'prospect' && 'Prospect', lieu(c) || c.telephone || c.email].filter(Boolean).join(', ') || 'Fiche à compléter'}</small></span>
                    {c.montant > 0 && <em>{euros(c.montant)}</em>}
                    <CaretRight className="fl" size={16} weight="bold" aria-hidden />
                  </button>
                  {/* Téléphone : appeler sans ouvrir la fiche */}
                  {c.telephone && <a className="mn-r" href={lienTel(c.telephone)} aria-label={`Appeler ${c.nom}`} title="Appeler"><Phone size={20} weight="bold" /></a>}
                </li>
              ))}
            </ul>
          )}
          {liste.length > montre.length && <button type="button" data-apercu-ok className="pp-more" style={{ padding: '10px 12px' }} onClick={() => setTout(true)}>Voir les {liste.length - montre.length} autres</button>}
          <button type="button" className={`cc-plus${clients.length < 5 ? ' grand' : ''}`} onClick={() => setFen({ k: 'coller' })}>
            {clients.length < 5 ? <><span className="hh-ic y"><AddressBook size={18} weight="bold" /></span><span>Coller une liste de clients<small>Un nom et un numéro par ligne, le reste se range tout seul</small></span></> : <><Plus size={17} weight="bold" /> Coller une liste de clients</>}
          </button>
        </section>
        <Detail key={actuel.id} c={actuel} espace={espace} onRetour={fermer} onStatut={s => statut(actuel, s)} onModifier={() => setFen({ k: 'modifier' })}
          onEcrire={() => { const r = rec.find(x => x.id === actuel.id); setFen({ k: 'ecrire', id: actuel.id, raison: r?.raison ?? null, doc: r?.doc }) }}
          onNote={notes => modifier(actuel.id, { ...versFiche(actuel), notes })} onSupprimer={() => supprimer(actuel)} />
      </div>
    </div>
  )
}

const ICONES: Record<Evenement['type'], React.ReactNode> = {
  devis: <Check size={14} weight="bold" />, attente: <Hourglass size={14} weight="bold" />, refus: <X size={13} weight="bold" />,
  demande: <EnvelopeSimple size={14} weight="bold" />, avis: <Star size={14} weight="fill" />, ajout: <UserPlus size={14} weight="bold" />,
}

function Detail({ c, espace, onRetour, onStatut, onModifier, onEcrire, onNote, onSupprimer }: {
  c: ClientSuivi; espace: string; onRetour: () => void; onStatut: (s: string) => void; onModifier: () => void
  onEcrire: () => void; onNote: (n: string) => Promise<string | null>; onSupprimer: () => void
}) {
  const [note, setNote] = useState(c.notes ?? '')
  const [etat, setEtat] = useState('')
  const [tout, setTout] = useState(false)
  const l = lieu(c)
  return (
    <section className="hh-c cc-det">
      <button type="button" data-apercu-ok className="cc-back" onClick={onRetour}><ArrowLeft size={18} weight="bold" /> Mes clients</button>
      <div className="cc-top">
        <h2>{c.nom}</h2>
        <div className="hh-tabs" role="group" aria-label="Où en êtes-vous ?">
          {STATUTS.map(([k, t]) => <button key={k} type="button" aria-pressed={c.statut === k} className={c.statut === k ? 'on' : undefined} onClick={() => onStatut(k)}>{t}</button>)}
        </div>
      </div>
      <div className="mn-ronds cc-tri">
        {c.telephone ? <a className="un" href={lienTel(c.telephone)}><i><Phone size={23} weight="bold" /></i>Appeler</a>
          : <button type="button" onClick={onModifier}><i><Phone size={23} weight="bold" /></i>Numéro</button>}
        <button type="button" onClick={onEcrire}><i><EnvelopeSimple size={23} weight="bold" /></i>Écrire</button>
        <Link prefetch={false} href={`${espace}/devis/nouveau?client=${c.id}`}><i><Receipt size={23} weight="bold" /></i>Devis</Link>
      </div>
      <div className="cc-inf"><House size={24} weight="duotone" />
        <div>{l || 'Quel logement ?'}{c.telephone && <small>{c.telephone}</small>}{c.email && <small>{c.email}</small>}{!c.telephone && !c.email && <small>Ajoute son numéro ou son e-mail</small>}</div>
        <button type="button" className="mn-r" onClick={onModifier} aria-label="Modifier la fiche" title="Modifier"><PencilSimple size={19} weight="bold" /></button>
      </div>
      <div className="cc-hist"><div className="hh-ct">Votre histoire</div>{c.montant > 0 && <em>{euros(c.montant)}</em>}</div>
      <ol className="cc-fil">
        {(tout ? c.histoire : c.histoire.slice(0, 5)).map(e => {
          const corps = <><b>{e.titre}</b>{e.detail}<small>{date(e.date)}</small></>
          return <li key={e.cle} className={e.type}><i aria-hidden="true">{ICONES[e.type]}</i><div>{e.doc ? <Link prefetch={false} href={`${espace}/devis/${e.doc}`}>{corps}</Link> : corps}</div></li>
        })}
      </ol>
      {!tout && c.histoire.length > 5 && <button type="button" data-apercu-ok className="pp-more" onClick={() => setTout(true)}>Voir toute l’histoire</button>}
      <label className="cc-note"><span>Ta note, toi seul la vois {etat && <em role="status">{etat}</em>}</span>
        <textarea className="mn-in" value={note} maxLength={3000} onChange={e => { setNote(e.target.value); setEtat('') }} placeholder="Par exemple boîte à clés à gauche de la porte"
          onBlur={async () => {
            if (note.trim() === (c.notes ?? '').trim()) return
            setEtat('Un instant…')
            setEtat((await onNote(note)) ?? 'Enregistré')
          }} />
      </label>
      <button type="button" className="mn-lien cc-sup" onClick={onSupprimer}>Supprimer ce client</button>
    </section>
  )
}

/** Compte tout neuf : ajouter, coller une liste, ce qui arrive ensuite tout seul */
function Neuf({ espace, onAjouter, onColler }: { espace: string; onAjouter: () => void; onColler: (texte: string) => void }) {
  const [texte, setTexte] = useState('')
  return (
    <>
      <section className="hh-c hh-hero pp-hero cc-hero">
        <div>
          <h1 className="hh-h1">Ton <em>carnet</em></h1>
          <p>Un hôte content revient. Garde son numéro, son logement et ce que tu as fait pour lui.</p>
          <button type="button" className="mn-b y" onClick={onAjouter}><Plus size={17} weight="bold" /> Ajouter un client</button>
        </div>
        <div className="cc-ex" aria-hidden="true">
          <div className="t"><span className="cc-av v">N</span><div><b>Nadège Roux</b><small>T2 à Villeurbanne</small></div><small>Exemple</small></div>
          <div className="p"><span><Star size={14} weight="fill" /> Fidèle</span><span>2 devis acceptés</span><span>Avis 5 sur 5</span></div>
        </div>
      </section>
      <div className="cc-neuf">
        <section className="hh-c">
          <span className="hh-ic y"><AddressBook size={18} weight="bold" /></span>
          <div className="hh-ct">Colle ta liste</div>
          <textarea className="mn-in cc-colle" value={texte} onChange={e => setTexte(e.target.value)} aria-label="Ta liste de clients" placeholder={'Karim Benali, 06 12 34 56 78, Caluire\nAnne Leroy, anne@exemple.fr, Lyon'} />
          <button type="button" className="mn-b g" onClick={() => onColler(texte)}>Coller mes clients</button>
        </section>
        <section className="hh-c">
          <span className="hh-ic"><EnvelopeSimple size={18} weight="bold" /></span>
          <div className="hh-ct">Il se remplit tout seul</div>
          <p className="hh-note">L’hôte entre ici avec ses coordonnées.</p>
          <ul className="cc-mini"><li><Receipt size={18} weight="duotone" /> Quand tu lui envoies un devis</li><li><Check size={18} weight="bold" /> Quand tu gagnes sa demande</li></ul>
          <Link prefetch={false} href={`${espace}/demandes`} className="mn-b l">Voir mes demandes</Link>
        </section>
        <section className="hh-c">
          <span className="hh-ic"><Bell size={18} weight="bold" /></span>
          <div className="hh-ct">Il pense à la suite</div>
          <p className="hh-note">Il te dit qui relancer, avec un message prêt.</p>
          <ul className="cc-mini"><li className="y"><Hourglass size={18} weight="duotone" /> Devis sans réponse depuis 7 jours</li><li className="y"><Bell size={18} weight="duotone" /> Client sans nouvelles depuis 6 mois</li></ul>
          <Link prefetch={false} href={`${espace}/trouver-des-clients`} className="mn-b l">Trouver des clients</Link>
        </section>
      </div>
    </>
  )
}
