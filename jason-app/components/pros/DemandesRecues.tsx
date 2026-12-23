'use client'

// Page « Demandes reçues » des pros, refaite le 23/12/2026 (maquette validée par
// Jason) : une boîte de réception. La liste à gauche, la demande ouverte à
// droite ; sur téléphone, elle s'ouvre sous la ligne touchée (même élément,
// placé par la grille). Compte neuf : ce qui va se passer, et où aller chercher
// la première demande.

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { AddressBook, Archive, ChatCircleText, Check, Copy, DotsThree, EnvelopeOpen, FacebookLogo, Images, LockSimple, LockSimpleOpen, NotePencil, PaperPlaneTilt, Phone, Receipt, Star, Trash, WhatsappLogo } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { FEUILLE_CSS } from './feuille-css'
import { Feuille } from './Feuille'
import { EcrireFeuille } from './clients/ClientsFenetres'
import { messageReponse } from '@/lib/pros/carnet'
import { PP_CSS } from './pages-css'

export interface ProContact {
  id: string
  contact_name: string | null
  /** Vide pour une demande verrouillée (pro gratuit, 06/12/2026) */
  contact_email: string | null
  /** Facultatif, depuis le 26/10/2026 (migration 164) */
  contact_phone?: string | null
  message: string | null
  status: 'nouvelle' | 'repondue' | 'devis_envoye' | 'gagnee' | 'perdue' | string
  pro_notes: string | null
  created_at: string
  /** Aperçu sans coordonnées, à débloquer avec l'abonnement (offre des pros) */
  verrouillee?: boolean
  apercu?: { ville: string; besoin: string; type: string | null; logement: string | null; quand: string | null } | null
  /** Encore déblocable : moins de 30 jours, demande pas fermée par l'hôte */
  deblocable?: boolean
}

const STATUTS: Record<string, string> = { nouvelle: 'Nouvelle', repondue: 'Répondue', devis_envoye: 'Devis envoyé', gagnee: 'Gagnée', perdue: 'Perdue' }
const ETAPES = ['nouvelle', 'repondue', 'devis_envoye', 'gagnee']
const pl = (n: number) => (n > 1 ? 's' : '')
const jour = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })
const PAR_PAGE = 7

type Filtre = 'toutes' | 'traiter' | 'cours' | 'gagnees' | 'perdues' | 'verrou'
const FILTRES: Array<[Filtre, string, (c: ProContact) => boolean]> = [
  ['toutes', 'Toutes', () => true],
  ['traiter', 'À traiter', c => !c.verrouillee && c.status === 'nouvelle'],
  ['cours', 'En cours', c => !c.verrouillee && (c.status === 'repondue' || c.status === 'devis_envoye')],
  ['gagnees', 'Gagnées', c => !c.verrouillee && c.status === 'gagnee'],
  ['perdues', 'Perdues', c => !c.verrouillee && c.status === 'perdue'],
  ['verrou', 'Verrouillées', c => !!c.verrouillee],
]

interface Props {
  contacts: ProContact[]
  /** Server actions injectées par l'espace (photographe ou ménage) */
  onUpdateStatus: (contactId: string, status: string) => Promise<{ error?: string }>
  onUpdateNotes: (contactId: string, notes: string) => Promise<{ error?: string }>
  onDelete: (contactId: string) => Promise<{ error?: string }>
  onAddToClients: (contactId: string) => Promise<{ id?: string; already?: boolean; error?: string }>
  /** Espace du pro (/dashboard/ma-fiche-…), pour les liens du compte neuf */
  espace: string
  /** Nom au bas de la réponse préparée */
  signature?: string
  /** Fiche visible en ligne : on peut proposer d'envoyer son lien */
  enLigne?: boolean
  /** Base des devis du pro (bouton « Faire un devis ») */
  quoteBase?: string
  /** Fiche en formule gratuite (aperçus verrouillés possibles) */
  gratuit?: boolean
  /** Ouvre le paiement de l'abonnement Standard (79,98 € TTC par an) */
  onDebloquer?: () => Promise<{ checkoutUrl?: string; info?: string; error?: string }>
  /** Retour du paiement : les demandes se débloquent à l'arrivée du webhook */
  debloque?: boolean
}

export default function DemandesRecues({ contacts: initial, onUpdateStatus, onUpdateNotes, onDelete, onAddToClients, espace, signature = '', enLigne = true, quoteBase, gratuit = false, onDebloquer, debloque = false }: Props) {
  const [contacts, setContacts] = useState(initial)
  const [openId, setOpenId] = useState<string | null>(() => (initial.find(c => c.status === 'nouvelle' && !c.verrouillee) ?? initial[0])?.id ?? null)
  // Téléphone seulement : retoucher la ligne ouverte la referme
  const [replie, setReplie] = useState(false)
  const [filtre, setFiltre] = useState<Filtre>('toutes')
  const [combien, setCombien] = useState(PAR_PAGE)
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({})
  const [notesSaved, setNotesSaved] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<Record<string, 'ok' | 'deja'>>({})
  const { confirm, dialog } = useConfirm()
  const [reponse, setReponse] = useState<ProContact | null>(null)
  const [plus, setPlus] = useState<string | null>(null)
  const [noteOuverte, setNoteOuverte] = useState<string | null>(null)
  const [aConfirmer, setAConfirmer] = useState<string | null>(null)
  const [payMsg, setPayMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [paying, setPaying] = useState(false)

  async function debloquer() {
    if (!onDebloquer || paying) return
    setPaying(true); setPayMsg(null)
    const res = await onDebloquer().catch(() => ({ error: 'Connexion impossible. Réessaie.' } as { error: string; checkoutUrl?: string; info?: string }))
    if (res.checkoutUrl) { window.location.assign(res.checkoutUrl); return }
    setPaying(false)
    setPayMsg(res.info ? { ok: true, text: res.info } : { ok: false, text: res.error ?? 'Paiement indisponible. Réessaie.' })
  }
  const verrouillees = contacts.filter(c => c.verrouillee)
  const aDebloquer = verrouillees.filter(c => c.deblocable).length

  async function removeDemande(id: string) {
    if (!(await confirm({ message: 'Supprimer cette demande ? Elle disparaîtra définitivement de ta liste.', confirmLabel: 'Supprimer', danger: true }))) return
    const prev = contacts
    setContacts(cs => cs.filter(c => c.id !== id))
    setOpenId(null)
    startTransition(async () => {
      const res = await onDelete(id)
      if (res?.error) setContacts(prev)
    })
  }

  function addToClients(id: string) {
    startTransition(async () => {
      const res = await onAddToClients(id)
      if (!res?.error) setAddedIds(a => ({ ...a, [id]: res.already ? 'deja' : 'ok' }))
    })
  }

  const nombre = Object.fromEntries(FILTRES.map(([f, , ok]) => [f, contacts.filter(ok).length])) as Record<Filtre, number>
  const aTraiter = contacts.filter(FILTRES[1][2])

  function changeStatus(id: string, status: string) {
    const prev = contacts
    setContacts(cs => cs.map(c => (c.id === id ? { ...c, status } : c)))
    startTransition(async () => {
      const res = await onUpdateStatus(id, status)
      if (res?.error) setContacts(prev)
    })
  }

  function saveNotes(id: string) {
    const notes = notesDraft[id]
    if (notes === undefined) return
    const prev = contacts
    setContacts(cs => cs.map(c => (c.id === id ? { ...c, pro_notes: notes } : c)))
    startTransition(async () => {
      const res = await onUpdateNotes(id, notes)
      if (res?.error) { setContacts(prev); return }
      setNotesDraft(d => {
        if (d[id] !== notes) return d
        const next = { ...d }; delete next[id]; return next
      })
      setNotesSaved(id)
      setTimeout(() => setNotesSaved(s => (s === id ? null : s)), 2000)
    })
  }

  // Le filtre se vide quand on traite la dernière demande : retour à toutes
  const actif: Filtre = nombre[filtre] ? filtre : 'toutes'
  const tri = contacts.filter(FILTRES.find(f => f[0] === actif)![2])
  const vus = tri.slice(0, combien)
  const ouverte = vus.find(c => c.id === openId) ?? vus[0]
  const stats = ([['traiter', 'À traiter'], ['cours', 'En cours'], ['gagnees', 'Gagnées']] as const).filter(([f]) => nombre[f] > 0)

  const offre = debloque ? (
    <div className="pp-tip">
      <LockSimpleOpen size={20} weight="bold" />
      <div>Paiement reçu, merci. Tes demandes se débloquent dans quelques instants : recharge la page si elles sont encore verrouillées.</div>
    </div>
  ) : gratuit ? (
    <div className="pp-tip wrap">
      <div>
        <b>{aDebloquer ? `${aDebloquer} demande${pl(aDebloquer)} à débloquer` : 'Formule gratuite'}</b><br />
        Ta demande offerte arrive en entier, coordonnées comprises. Ensuite, tu reçois un aperçu des demandes de ta zone. Avec l’abonnement à 79,98&nbsp;€ TTC par an, tu débloques les demandes de moins de 30 jours et tu reçois toutes les suivantes en entier.
        {payMsg && <p role="status" style={{ margin: '6px 0 0', color: payMsg.ok ? 'var(--accent-text)' : 'var(--danger-text)', fontWeight: 600 }}>{payMsg.text}</p>}
      </div>
      {onDebloquer && (
        <button type="button" className="hh-cta g" onClick={debloquer} disabled={paying}>
          <LockSimpleOpen size={14} weight="bold" /> {paying ? 'Ouverture du paiement…' : 'Débloquer pour 79,98 € / an'}
        </button>
      )}
    </div>
  ) : null

  if (contacts.length === 0) {
    const pistes = [
      { ic: <FacebookLogo size={21} weight="fill" />, t: 'Publie dans un groupe', d: enLigne ? 'Ton message est prêt, avec le lien de ta fiche.' : 'Ton message est prêt à copier.', b: 'Voir les groupes', h: `${espace}/trouver-des-clients` },
      ...(enLigne ? [{ ic: <WhatsappLogo size={21} weight="fill" />, t: 'Écris à un hôte que tu connais', d: 'Le message est rédigé, tu choisis à qui l’envoyer.', b: 'Ouvrir WhatsApp', h: `${espace}/accueil#whatsapp` }] : []),
      { ic: <Images size={21} weight="fill" />, t: enLigne ? 'Complète ta fiche' : 'Mets ta fiche en ligne', d: enLigne ? 'Des photos et des tarifs aident l’hôte à se décider.' : 'C’est depuis ta fiche que les hôtes t’écrivent.', b: 'Ouvrir ma fiche', h: espace },
    ]
    return (
      <div className="pp">
        <InlineStyle css={HH_CSS} />
        <InlineStyle css={PP_CSS} />
        <section className="hh-c hh-hero pp-hero">
          <div>
            <h1 className="hh-h1">Ta première <em>demande</em></h1>
            <p>Quand un hôte t’écrit depuis ta fiche, tu reçois un e-mail et son message s’affiche ici.</p>
          </div>
          <div className="pp-gl pp-flow">
            <div><i><EnvelopeOpen size={22} weight="bold" /></i><b>Il t’écrit</b>depuis ta fiche</div>
            <div><i><ChatCircleText size={22} weight="bold" /></i><b>Tu réponds</b>par e-mail</div>
            <div><i><Receipt size={22} weight="bold" /></i><b>Ton devis</b>accepté en ligne</div>
            <div><i><Star size={22} weight="bold" /></i><b>Son avis</b>sur ta fiche</div>
          </div>
        </section>
        {offre}
        <div className="pp-w3">
          {pistes.map((p, i) => (
            <section key={p.h} className="hh-c">
              <span className={`hh-ic${i ? '' : ' y'}`}>{p.ic}</span>
              <div className="hh-ct">{p.t}</div>
              <p className="hh-note">{p.d}</p>
              <Link href={p.h} prefetch={false} className={`hh-cta ${i ? 'l' : 'g'}`}>{p.b}</Link>
            </section>
          ))}
        </div>
      </div>
    )
  }

  const detail = (c: ProContact) => {
    if (c.verrouillee) {
      const a = c.apercu
      return (
        <>
          <div className="pp-head"><h2>{a ? `${a.besoin} à ${a.ville}` : 'Demande verrouillée'}</h2></div>
          <div className="hh-chips" style={{ margin: 0 }}>
            {[a?.type, a?.logement, a?.quand, `Reçue le ${jour(c.created_at)}`].filter(Boolean).map(x => <span key={x} className="hh-chip">{x}</span>)}
          </div>
          <div className="pp-lettre">
            {/* message : vide pour le pro, rempli seulement en vue admin (masque.ts) */}
            {c.message ? c.message : c.deblocable
              ? 'Les coordonnées et le message de l’hôte s’affichent ici dès que tu prends l’abonnement.'
              : 'Cette demande ne peut plus être débloquée : elle a plus de 30 jours, ou l’hôte a trouvé son pro.'}
          </div>
          {c.deblocable && onDebloquer && (
            <div className="hh-actions"><button type="button" className="hh-cta g" onClick={debloquer} disabled={paying}><LockSimpleOpen size={14} weight="bold" /> Débloquer</button></div>
          )}
        </>
      )
    }
    const etape = ETAPES.indexOf(c.status)
    const note = notesDraft[c.id] ?? c.pro_notes ?? ''
    // Une seule grande action, celle du moment ; le reste est dans « Plus »
    const action = c.status === 'perdue' ? <button type="button" className="mn-b l gd" onClick={() => changeStatus(c.id, 'repondue')}>Reprendre cette demande</button>
      : c.status === 'repondue' && quoteBase ? <Link className="mn-b g gd" prefetch={false} href={`${quoteBase}/nouveau?contact=${c.id}`}><Receipt size={19} weight="bold" /> Faire un devis</Link>
      : c.status === 'devis_envoye' ? <button type="button" className="mn-b g gd" onClick={() => changeStatus(c.id, 'gagnee')}><Check size={19} weight="bold" /> C’est gagné</button>
      : c.status === 'gagnee' ? <Link className="mn-b l gd" prefetch={false} href={`${espace}/clients`}><AddressBook size={19} weight="bold" /> Voir dans mes clients</Link>
      : <button type="button" className="mn-b g gd" onClick={() => setReponse(c)}><PaperPlaneTilt size={19} weight="bold" /> Répondre</button>
    return (
      <>
        <div className="pp-head"><h2>{c.contact_name || 'Hôte'}</h2></div>
        {c.message && <div className="pp-lettre">{c.message}</div>}
        {aConfirmer === c.id && c.status === 'nouvelle' ? (
          <div className="pp-conf" role="status">
            <b>As-tu envoyé ta réponse ?</b>
            <div><button type="button" className="mn-b g" onClick={() => { changeStatus(c.id, 'repondue'); setAConfirmer(null) }}>Oui</button><button type="button" className="mn-b" onClick={() => setAConfirmer(null)}>Pas encore</button></div>
          </div>
        ) : (
          <div className="pp-une">
            {action}
            {c.contact_phone && <a className="mn-r" href={`tel:${c.contact_phone.replace(/\(0\)/g, '').replace(/[^\d+]/g, '')}`} aria-label={`Appeler ${c.contact_name || 'cet hôte'}`} title="Appeler" onClick={() => { if (c.status === 'nouvelle') setAConfirmer(c.id) }}><Phone size={21} weight="bold" /></a>}
            <button type="button" data-apercu-ok className="mn-r" onClick={() => setPlus(c.id)} aria-label="Plus d’actions" title="Plus"><DotsThree size={26} weight="bold" /></button>
          </div>
        )}
        {etape >= 0 && (
          <div className="pp-av" role="img" aria-label={`Étape ${etape + 1} sur 4 : ${STATUTS[c.status]}`}>
            <span>{ETAPES.map((e, i) => <i key={e} className={i <= etape ? 'ok' : undefined} />)}</span>{STATUTS[c.status]}
          </div>
        )}
        {note || noteOuverte === c.id ? (
          <label className="pp-post">
            <textarea rows={2} autoFocus={noteOuverte === c.id} value={note} onChange={e => setNotesDraft(d => ({ ...d, [c.id]: e.target.value }))} onBlur={() => { if (notesDraft[c.id] !== undefined && notesDraft[c.id] !== (c.pro_notes ?? '')) saveNotes(c.id); setNoteOuverte(null) }} aria-label="Ta note" placeholder="Rappeler samedi matin…" />
            <small role="status">{notesSaved === c.id ? 'Enregistrée' : 'Toi seul la vois'}</small>
          </label>
        ) : <button type="button" className="pp-post vide" onClick={() => setNoteOuverte(c.id)}><NotePencil size={19} weight="bold" /> Ajouter une note</button>}
      </>
    )
  }

  // Menu « Plus » : tout ce qui n'est pas l'action du moment
  const choisi = plus ? contacts.find(c => c.id === plus) : undefined
  const menu = choisi && (
    <Feuille titre={choisi.contact_name || 'Hôte'} onClose={() => setPlus(null)}>
      <ul className="mn-men">
        {choisi.status !== 'nouvelle' && <li><button type="button" onClick={() => { setPlus(null); setReponse(choisi) }}><PaperPlaneTilt size={20} weight="bold" /> Écrire un message</button></li>}
        {quoteBase && choisi.status !== 'repondue' && <li><Link prefetch={false} href={`${quoteBase}/nouveau?contact=${choisi.id}`}><Receipt size={20} weight="bold" /> Faire un devis</Link></li>}
        {choisi.contact_email && <li><button type="button" onClick={async () => {
          try { await navigator.clipboard.writeText(choisi.contact_email!) } catch { return }
          setCopiedId(choisi.id); setTimeout(() => setCopiedId(null), 2000)
          if (choisi.status === 'nouvelle') setAConfirmer(choisi.id)
        }}>{copiedId === choisi.id ? <Check size={20} weight="bold" /> : <Copy size={20} weight="bold" />}<span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{copiedId === choisi.id ? 'Adresse copiée' : choisi.contact_email}</span></button></li>}
        {choisi.status !== 'gagnee' && <li><button type="button" onClick={() => addToClients(choisi.id)} disabled={!!addedIds[choisi.id]}>{addedIds[choisi.id] ? <Check size={20} weight="bold" /> : <AddressBook size={20} weight="bold" />} {addedIds[choisi.id] === 'deja' ? 'Déjà dans tes clients' : addedIds[choisi.id] ? 'Ajouté à tes clients' : 'Ajouter à mes clients'}</button></li>}
      </ul>
      <p className="mn-lab">Où tu en es</p>
      <div className="mn-choix deux">
        {ETAPES.map(e => <button key={e} type="button" aria-pressed={choisi.status === e} className={choisi.status === e ? 'on' : undefined} onClick={() => { changeStatus(choisi.id, e); setPlus(null) }}>{STATUTS[e]}</button>)}
      </div>
      <ul className="mn-men">
        {choisi.status !== 'perdue' && <li><button type="button" onClick={() => { changeStatus(choisi.id, 'perdue'); setPlus(null) }}><Archive size={20} weight="bold" /> Classer comme perdue</button></li>}
        <li><button type="button" className="x" onClick={() => { setPlus(null); removeDemande(choisi.id) }}><Trash size={20} weight="bold" /> Supprimer</button></li>
      </ul>
    </Feuille>
  )

  return (
    <div className="pp">
      <InlineStyle css={HH_CSS} />
      <InlineStyle css={PP_CSS} />
      <InlineStyle css={FEUILLE_CSS} />
      {dialog}
      {menu}
      {reponse && (
        <EcrireFeuille client={{ nom: reponse.contact_name || 'cet hôte', email: reponse.contact_email, telephone: reponse.contact_phone ?? null }} sujet="Votre demande sur Guidhôte"
          depart={messageReponse(signature)} onEnvoi={() => undefined} onClose={() => { if (reponse.status === 'nouvelle') setAConfirmer(reponse.id); setReponse(null) }} />
      )}
      <section className={`hh-c hh-hero pp-hero${stats.length ? '' : ' seul'}`}>
        <div>
          <h1 className="hh-h1">Demandes <em>reçues</em></h1>
          <p>{aTraiter.length === 1 ? `${aTraiter[0].contact_name || 'Un hôte'} attend ta réponse depuis le ${new Date(aTraiter[0].created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}.`
            : aTraiter.length ? `${aTraiter.length} hôtes attendent ta réponse.` : 'Aucun hôte n’attend ta réponse.'}</p>
        </div>
        {stats.length > 0 && <div className="pp-gl pp-stats">{stats.map(([f, l]) => <div key={f}><small>{l}</small><div className="pp-n">{nombre[f]}</div></div>)}</div>}
      </section>
      {offre}
      <section className="hh-c pp-inb">
        {contacts.length > 4 && <div className="hh-tabs" role="group" aria-label="Quelles demandes afficher">
          {FILTRES.filter(([f]) => f === 'toutes' || nombre[f] > 0).map(([f, l]) => (
            <button key={f} type="button" data-apercu-ok aria-pressed={f === actif} className={f === actif ? 'on' : undefined} onClick={() => { setFiltre(f); setCombien(PAR_PAGE); setReplie(false) }}>{l} <span>{nombre[f]}</span></button>
          ))}
        </div>}
        <ul className="pp-inl" style={{ gridTemplateRows: `repeat(${vus.length + (tri.length > vus.length ? 1 : 0)}, auto) 1fr` }}>
          {vus.map(c => {
            const on = c.id === ouverte?.id
            const titre = c.verrouillee ? (c.apercu ? `${c.apercu.besoin} à ${c.apercu.ville}` : 'Demande verrouillée') : c.contact_name || 'Hôte'
            return [
              <li key={c.id} className={`pp-it${on ? ' on' : ''}`}>
                <button type="button" data-apercu-ok aria-expanded={on} onClick={() => { setReplie(on ? !replie : false); setOpenId(c.id) }}>
                  <span className="pp-fc">{c.verrouillee ? <LockSimple size={16} weight="bold" /> : titre.trim().charAt(0).toUpperCase()}</span>
                  <span className="tx"><b>{titre}</b><small>{c.verrouillee ? 'Verrouillée' : STATUTS[c.status] ?? 'Nouvelle'} · {jour(c.created_at)}</small></span>
                  {c.status === 'nouvelle' && !c.verrouillee && <span className="d" aria-hidden />}
                </button>
              </li>,
              on && <li key={`${c.id}-detail`} className={`pp-dt${replie ? ' replie' : ''}`}><div>{detail(c)}</div></li>,
            ]
          })}
          {tri.length > vus.length && (
            <li className="pp-it" style={{ paddingLeft: 12 }}><button type="button" data-apercu-ok className="pp-more" style={{ width: 'auto', padding: '8px 0' }} onClick={() => setCombien(n => n + 20)}>Voir les demandes plus anciennes</button></li>
          )}
        </ul>
      </section>
    </div>
  )
}
