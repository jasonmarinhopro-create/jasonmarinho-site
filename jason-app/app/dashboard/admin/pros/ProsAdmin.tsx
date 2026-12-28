'use client'

// Page Pros de l'admin, refaite le 27/12/2026 (maquette validée par Jason) :
// même haut que Hôtes, cartes à grandes photos gardées, panneau d'une personne.
import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import {
  Briefcase, Camera, Broom, Wrench, Star, EyeSlash, Eye, Trash, Warning, ArrowSquareOut, UserCircle, PresentationChart, PaperPlaneTilt, EnvelopeSimple,
} from '@phosphor-icons/react/dist/ssr'
import SectionTabs from '@/components/layout/SectionTabs'
import RelativeTime from '@/components/ui/RelativeTime'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { filterPros, sortPros, prosKpis, isCounted, formulePro, type AdminPro, type ProEtat, type ProFiltre, type ProTri } from '@/lib/pros/admin-list'
import { OBJET_GUIDHOTE, aVoirPro, trierAVoir, type AVoir } from '@/lib/admin/a-voir'
import { parisDay } from '@/lib/visibility/rules'
import { Avatar, Barre, Conseil, CopieMail, dateFr, Haut, Lignes, PageGens, Panneau, pl, Segments, Titre, Tuiles, useSuite, type Lettre, type MenuItem } from '../_people/ui'
import { setProHidden, deleteUnpaidPro, inviterPro, relancerPro } from './actions'

const PLACES = 20
const SITE = 'https://guidhote.fr'
const KIND_UI: Record<ProKind, { label: string; Icon: typeof Camera }> = {
  photographer: { label: 'Photo et vidéo', Icon: Camera },
  cleaner: { label: 'Ménage', Icon: Broom },
  depannage: { label: 'Dépannage', Icon: Wrench },
}
const ETAT: Record<ProEtat, { label: string; ton: string }> = {
  active: { label: 'En ligne', ton: '' },
  incomplete: { label: 'Incomplète', ton: 'am' },
  pending_payment: { label: 'À finaliser', ton: 'am' },
  hidden: { label: 'Masquée', ton: 'gr' },
  cancelled: { label: 'Résiliée', ton: 'ro' },
}
const STATUT: Record<string, string> = { active: 'Actif', trialing: 'Essai', past_due: 'Paiement refusé', canceled: 'Résilié', unpaid: 'Impayé', incomplete: 'Jamais payé', incomplete_expired: 'Jamais payé' }
const euros = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
const cle = (p: Pick<AdminPro, 'kind' | 'id'>) => `${p.kind}:${p.id}`

export default function ProsAdmin({ pros: initial, errors, initialKind, regles, nowMs }: {
  pros: AdminPro[]; errors: string[]; initialKind: ProKind | 'tous'; regles: Record<string, string>; nowMs: number
}) {
  // Copie locale : les actions s'appliquent tout de suite, la page se revalide ensuite
  const [pros, setPros] = useState(initial)
  useEffect(() => setPros(initial), [initial])
  const [kind, setKind] = useState<ProKind | 'tous'>(initialKind)
  const [filtre, setFiltre] = useState<ProFiltre>('tous')
  const [tri, setTri] = useState<ProTri>('recent')
  const [q, setQ] = useState('')
  const [ouvert, setOuvert] = useState<{ id: string; file: string[] } | null>(null)
  const [regle, setRegle] = useState(regles)
  const now = useMemo(() => new Date(nowMs), [nowMs])

  const choisirMetier = (k: ProKind | 'tous') => {
    setKind(k)
    const url = new URL(window.location.href)
    if (k === 'tous') url.searchParams.delete('metier')
    else url.searchParams.set('metier', METIERS[k].slug)
    window.history.replaceState(null, '', url.toString())
  }

  const kpis = useMemo(() => prosKpis(pros, kind), [pros, kind])
  const liste = useMemo(() => sortPros(filterPros(pros, { kind, filtre, q }), tri), [pros, kind, filtre, q, tri])
  const parCle = useMemo(() => new Map(pros.map(p => [cle(p), p])), [pros])
  const avoir = useMemo(() => trierAVoir(pros.map(p => {
    const a = aVoirPro({
      id: p.id, kind: p.kind, nom: p.name, prenomNom: p.fullName, etat: p.etat, creeLe: p.createdAt, vuLe: p.lastSeenAt, paye: p.paid, statutStripe: p.subStatus,
      finLe: p.finLe, manques: p.manques, enAttente: p.demandes?.enAttente ?? 0, derniereDemande: p.demandes?.derniere ?? null,
      demandes: p.demandes ? p.demandes.fiche + p.demandes.trouver : null,
    }, now)
    return a && { ...a, id: cle(p) }
  }), regle, now), [pros, regle, now])
  const { n: limite, suite } = useSuite(`${kind}|${filtre}|${q}|${tri}`)

  const compte = (k: ProKind | 'tous') => pros.filter(p => isCounted(p) && (k === 'tous' || p.kind === k)).length
  const segments = ([
    { key: 'tous', n: kpis.total, label: 'Tous' },
    { key: 'active', n: kpis.enLigne, label: 'En ligne' },
    { key: 'incomplete', n: kpis.incompletes, label: 'Incomplètes' },
    { key: 'fondateur', n: kpis.fondateurs, label: 'Fondateur' },
    { key: 'pending_payment', n: kpis.aFinaliser, label: 'À finaliser' },
    { key: 'hidden', n: kpis.masquees, label: 'Masquées' },
    { key: 'cancelled', n: kpis.resiliees, label: 'Résiliées' },
  ] as Array<{ key: ProFiltre; n: number; label: string }>).filter(s => s.key === 'tous' || s.n > 0 || s.key === filtre)

  const tousKpis = useMemo(() => prosKpis(pros, 'tous'), [pros])
  const mois = parisDay(now.toISOString()).slice(0, 7)
  const payants = pros.filter(p => p.paid).length
  const p = ouvert ? parCle.get(ouvert.id) ?? null : null
  const fermer = useCallback(() => setOuvert(null), [])

  return (
    <PageGens>
      <Haut em="pros" pluriel={['pro', 'pros']} carre liste={avoir} nomDe={id => parCle.get(id)?.name ?? ''} photoDe={id => parCle.get(id)?.photo ?? null}
        ouvrir={id => setOuvert({ id, file: avoir.map(a => a.id) })}
        stats={[
          [tousKpis.enLigne, tousKpis.enLigne > 1 ? 'fiches en ligne' : 'fiche en ligne'],
          [pros.filter(x => isCounted(x) && parisDay(x.createdAt).slice(0, 7) === mois).length, 'nouveaux ce mois', 'nouveau ce mois'],
          [payants, `abonné${payants > 1 ? 's' : ''}${tousKpis.annual > 0 ? `, ${euros(tousKpis.annual)} par an` : ''}`],
        ]} />
      {errors.length > 0 && <div role="alert" className="hh-c" style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14, color: 'var(--danger)' }}><Warning size={17} weight="fill" />Lecture impossible pour : {errors.join(', ')}. Recharge la page dans un instant.</div>}
      <section className="hh-c" style={{ overflow: 'visible', ['--i' as string]: 2 }}>
        <SectionTabs label="Métiers de l’annuaire" value={kind} onChange={choisirMetier} tabs={(['tous', 'photographer', 'cleaner', 'depannage'] as const).map(k => ({
          key: k, label: k === 'tous' ? 'Tous' : KIND_UI[k].label, court: k === 'photographer' ? 'Photo' : undefined, Icon: k === 'tous' ? Briefcase : KIND_UI[k].Icon, n: compte(k),
        }))} />
        <Segments items={segments} valeur={filtre} choisir={setFiltre} />
        <Barre q={q} setQ={setQ} placeholder="Nom, e-mail ou ville">
          <select className="pe-sel" aria-label="Trier" value={tri} onChange={e => setTri(e.target.value as ProTri)}><option value="recent">Plus récents</option><option value="vues">Plus vus</option><option value="contacts">Plus de demandes</option><option value="nom">Par nom</option></select>
        </Barre>
        <div className="hh-lab" style={{ marginTop: 14, marginBottom: -8 }}>Places Fondateur</div>
        <div className="pe-pf">{(Object.keys(KIND_UI) as ProKind[]).map(k => <div key={k}>{KIND_UI[k].label.split(' ')[0]} <b style={{ whiteSpace: 'nowrap' }}>{kpis.placesFondateur[k]} sur {PLACES}</b><i><u style={{ width: `${Math.min(100, kpis.placesFondateur[k] / PLACES * 100)}%` }} /></i></div>)}</div>
        {kpis.placesEnAttente > 0 && <p className="pe-no">Dont {pl(kpis.placesEnAttente, 'inscription non payée', 'inscriptions non payées')}, place gardée 7 jours.</p>}
        {filtre === 'pending_payment' && <p className="pe-no">Inscriptions jamais payées, hors de tes chiffres. Tu peux supprimer celles qui ne reviendront pas.</p>}
      </section>
      {liste.length === 0 ? <div className="hh-c pe-vide">{errors.length === 0 && pros.length === 0 ? 'Aucune inscription pour l’instant.' : 'Aucune fiche ne correspond.'}</div> : (
        <div className="pe-grid">{liste.slice(0, limite).map(x => <Carte key={cle(x)} p={x} metier={kind === 'tous'} ouvert={ouvert?.id === cle(x)} ouvrir={() => setOuvert({ id: cle(x), file: [] })} />)}</div>
      )}
      {suite(liste.length)}
      {p && ouvert && (
        <Fiche p={p} avoir={avoir.find(a => a.id === cle(p)) ?? null} file={ouvert.file} aller={id => setOuvert({ ...ouvert, id })} fermer={fermer}
          onFait={ref => setRegle(r => ({ ...r, [ref]: new Date().toISOString() }))}
          changer={patch => setPros(l => l.map(x => (cle(x) === cle(p) ? { ...x, ...patch } : x)))}
          retirer={() => { setPros(l => l.filter(x => cle(x) !== cle(p))); fermer() }} />
      )}
    </PageGens>
  )
}

const provenanceDemandes = (p: AdminPro) => p.demandes ? `${p.demandes.fiche} depuis sa fiche, ${p.demandes.trouver} par Trouver un pro` : undefined

function Carte({ p, metier, ouvert, ouvrir }: { p: AdminPro; metier: boolean; ouvert: boolean; ouvrir: () => void }) {
  const ui = KIND_UI[p.kind]
  const M = METIERS[p.kind]
  const nombres = ([[p.views, 'vue'], [p.contacts, 'demande'], [p.clicks, 'clic']] as Array<[number, string]>).filter(([n]) => n > 0)
  return (
    <article className={`pe-k${ouvert ? ' on' : ''}`}>
      <button type="button" className="pe-km" onClick={ouvrir} aria-label={`Ouvrir la fiche de ${p.name}`}>
        <span className="pe-cv" style={p.photo ? { backgroundImage: `url(${JSON.stringify(p.photo)})` } : undefined}>
          {!p.photo && <><Avatar nom={p.name} carre /><ui.Icon size={56} weight="light" aria-hidden /></>}
          <span className={`pe-tag ${ETAT[p.etat].ton}`}><i />{ETAT[p.etat].label}</span>
          {p.tier === 'fondateur' && <span className="pe-tag fo" title="Fondateur"><Star size={12} weight="fill" /><span className="pe-lg">Fondateur</span></span>}
        </span>
        <span className="pe-kb">
          {metier && <span className="pe-met"><ui.Icon size={14} weight="fill" />{ui.label}</span>}
          <b className="pe-nm">{p.name}</b>
          <span className="pe-s pe-el">{p.ville || 'Ville non renseignée'}{p.villes > 1 ? ` · ${p.villes} villes` : ''}</span>
          {p.detail && <span className="pe-s d pe-el">{p.detail}</span>}
          <span className="pe-nb" title={provenanceDemandes(p)}>{nombres.length ? nombres.map(([n, l]) => <span key={l}><b>{n.toLocaleString('fr-FR')}</b> {l}{n > 1 ? 's' : ''}</span>) : <span>Pas encore de vue</span>}</span>
          <span className="pe-s d">{p.lastSeenAt ? <>Vu <RelativeTime iso={p.lastSeenAt} /></> : 'Jamais revenu'}</span>
        </span>
      </button>
      <div className="pe-act">
        {p.slug && p.etat === 'active'
          ? <a href={`${SITE}${M.fiche(p.slug)}`} target="_blank" rel="noopener noreferrer" aria-label={`Voir la fiche de ${p.name}`}><ArrowSquareOut size={15} />Voir<span className="pe-lg" style={{ marginLeft: -2 }}>la fiche</span></a>
          : <span title="La fiche n’est pas en ligne">Hors ligne</span>}
        <Link prefetch={false} href={`${M.espace}/accueil?id=${p.id}`} aria-label={`Espace de ${p.name}`}><UserCircle size={15} />Son espace</Link>
      </div>
    </article>
  )
}

function Fiche({ p, avoir, file, aller, fermer, onFait, changer, retirer }: {
  p: AdminPro; avoir: AVoir | null; file: string[]; aller: (id: string) => void; fermer: () => void
  onFait: (ref: string) => void; changer: (patch: Partial<AdminPro>) => void; retirer: () => void
}) {
  const M = METIERS[p.kind]
  const id = cle(p)
  const { confirm, dialog } = useConfirm()
  const [occupe, lancer] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [ecrire, setEcrire] = useState(false)
  const [conseil, setConseil] = useState<{ id: string; lettre: Lettre } | null>(null)
  useEffect(() => { setMsg(null); setEcrire(false) }, [id])
  const actuelle = useMemo<Lettre | null>(() => avoir && { cle: id, titre: avoir.texte, objet: avoir.objet, message: avoir.message, ref: avoir.ref }, [avoir, id])
  useEffect(() => { if (actuelle) setConseil({ id, lettre: actuelle }) }, [actuelle, id])
  const lettre = actuelle ?? (conseil?.id === id ? conseil.lettre : null)

  const faire = (fn: () => Promise<{ error?: string }>, apres?: () => void) => {
    setMsg(null)
    lancer(async () => {
      const r = await fn().catch(() => ({ error: 'Pas enregistré, réessaie dans un instant.' }))
      if (r.error) setMsg({ ok: false, t: r.error })
      else apres?.()
    })
  }
  async function masquer(cache: boolean) {
    if (cache && !(await confirm({ message: `Masquer ${p.name} de l’annuaire ? Son abonnement Stripe reste actif.`, confirmLabel: 'Masquer', danger: true }))) return
    const avant = p.etat
    changer({ etat: cache ? 'hidden' : 'active' })
    faire(async () => { const r = await setProHidden(p.kind, p.id, cache); if (r.error) changer({ etat: avant }); return r })
  }
  async function supprimer() {
    if (!(await confirm({ message: `Supprimer définitivement ${p.name} (inscription jamais payée) ? Son compte est aussi supprimé s’il ne sert à rien d’autre (pas de logement ni d’autre fiche).`, confirmLabel: 'Supprimer', danger: true }))) return
    faire(() => deleteUnpaidPro(p.kind, p.id), retirer)
  }
  async function inviter() {
    if (!(await confirm({ message: `Créer le compte de ${p.name} avec l’adresse ${p.email}, lui rattacher la fiche et lui envoyer une invitation pour choisir son mot de passe ? La fiche et son abonnement ne changent pas.`, confirmLabel: 'Créer et inviter' }))) return
    let avertissement: string | undefined
    faire(async () => { const r = await inviterPro(p.kind, p.id); avertissement = r.avertissement; return r }, () => { changer({ userId: 'rattache' }); setMsg({ ok: true, t: avertissement ?? 'Compte créé, fiche rattachée, invitation envoyée.' }) })
  }
  async function relancer() {
    if (!(await confirm({ message: `Envoyer un e-mail à ${p.name}${p.email ? ` (${p.email})` : ''} pour lui rappeler qu’il manque ${p.manques.join(', ')} ?`, confirmLabel: 'Envoyer le rappel' }))) return
    let le: string | undefined
    faire(async () => { const r = await relancerPro(p.kind, p.id); le = r.relanceAt; return r }, () => { changer({ relanceAt: le ?? new Date().toISOString() }); setMsg({ ok: true, t: 'Rappel envoyé.' }) })
  }
  const relanceRecente = !!p.relanceAt && Date.now() - Date.parse(p.relanceAt) < 24 * 3600_000
  const demandes = p.demandes ? p.demandes.fiche + p.demandes.trouver : 0
  const menu: MenuItem[] = [
    ...(p.etat === 'active' ? [{ label: 'Masquer de l’annuaire', Icon: EyeSlash, onClick: () => void masquer(true) }] : []),
    ...(p.unpaid && p.etat !== 'hidden' ? [{ label: 'Supprimer l’inscription', Icon: Trash, onClick: () => void supprimer(), danger: true }] : []),
  ]
  const tuiles = ([[p.views, 'vue'], [p.contacts, 'demande'], [p.clicks, 'clic']] as Array<[number, string]>).filter(([n]) => n > 0)

  return (
    <Panneau nom={p.name} sous={[KIND_UI[p.kind].label, ETAT[p.etat].label, p.tier === 'fondateur' ? 'Fondateur' : ''].filter(Boolean).join(' · ')} photo={p.photo} carre file={file} id={id} aller={aller} fermer={fermer} menu={menu}>
      {dialog}
      {lettre ? <Conseil lettre={lettre} email={p.email} nom={p.name} regler onFait={onFait} />
        : ecrire && <Conseil lettre={{ cle: `${id}:libre`, titre: 'Lui écrire', objet: OBJET_GUIDHOTE, message: '', ref: `pro:${id}` }} email={p.email} nom={p.name} regler={false} onFait={onFait} />}
      {msg && <p role="status" style={{ margin: 0, fontSize: 14, color: msg.ok ? 'var(--accent-text)' : 'var(--danger)' }}>{msg.t}</p>}
      {p.etat === 'hidden' && <div><button type="button" className="pe-b y" disabled={occupe} onClick={() => void masquer(false)}><Eye size={17} />Réafficher dans l’annuaire</button></div>}
      {p.etat === 'incomplete' && <section>
        <Titre>Fiche incomplète</Titre>
        <p style={{ margin: '0 0 10px', fontSize: 14, lineHeight: 1.5, color: 'var(--text-2)' }}>Il manque : {p.manques.join(', ') || 'un élément'}.</p>
        <div className="pe-bs" style={{ alignItems: 'center' }}>
          <button type="button" className="pe-b" disabled={occupe || relanceRecente} onClick={() => void relancer()}><PaperPlaneTilt size={17} />Envoyer le rappel type</button>
          {p.relanceAt && <span className="pe-s">Dernier rappel <RelativeTime iso={p.relanceAt} /></span>}
        </div>
      </section>}
      {!p.userId && !!p.email && <section>
        <Titre>Fiche sans compte</Titre>
        <p style={{ margin: '0 0 10px', fontSize: 14, lineHeight: 1.5, color: 'var(--text-2)' }}>Le pro ne peut pas se connecter : sa fiche n’est rattachée à aucun compte.</p>
        <button type="button" className="pe-b" disabled={occupe} onClick={() => void inviter()}><UserCircle size={17} />Créer le compte et inviter</button>
      </section>}
      {tuiles.length > 0 && <Tuiles items={tuiles.map(([n, l]) => [n.toLocaleString('fr-FR'), `${l}${n > 1 ? 's' : ''}`])} />}
      {p.demandes && demandes > 0 && <section>
        <Titre>D’où viennent ses demandes</Titre>
        <div className="pe-spl" aria-hidden>{p.demandes.fiche > 0 && <i style={{ flex: p.demandes.fiche, background: '#2E7A66' }} />}{p.demandes.trouver > 0 && <i style={{ flex: p.demandes.trouver, background: '#E0A800' }} />}</div>
        <span className="pe-s">{provenanceDemandes(p)}{p.demandes.enAttente > 0 ? `, ${pl(p.demandes.enAttente, 'pas encore ouverte', 'pas encore ouvertes')}` : ''}</span>
      </section>}
      <Lignes titre="Son activité" items={p.activity.map(e => [e.label, <RelativeTime key={e.label} iso={e.at} />])} />
      <Lignes titre="Ses informations" items={[
        p.fullName && p.fullName !== p.name ? ['Nom', p.fullName] : null,
        p.email ? ['E-mail', p.email] : null,
        ['Formule', formulePro(p.tier)],
        p.subStatus ? ['Abonnement Stripe', STATUT[p.subStatus] ?? p.subStatus] : null,
        p.finLe ? ['S’arrête le', dateFr(p.finLe)] : p.renouvelleLe ? ['Renouvellement', dateFr(p.renouvelleLe)] : null,
        p.paid ? ['Rapporte', `${euros(p.annual)} par an`] : null,
        p.ville ? ['Ville', `${p.ville}${p.villes > 1 ? `, ${p.villes} villes couvertes` : ''}`] : null,
        p.detail ? ['Activité', p.detail] : null,
        p.tarif ? ['Tarif affiché', p.tarif] : null,
        ['Inscription', dateFr(p.createdAt)],
      ]} />
      <div className="pe-bs">
        <Link prefetch={false} className="pe-b" href={`${M.espace}/accueil?id=${p.id}`}><UserCircle size={17} />Son espace</Link>
        {p.etat === 'active' && <Link prefetch={false} className="pe-b" href={`${M.espace}/statistiques?id=${p.id}`}><PresentationChart size={17} />Ses chiffres</Link>}
        {p.slug && p.etat === 'active' && <a className="pe-b" href={`${SITE}${M.fiche(p.slug)}`} target="_blank" rel="noopener noreferrer"><ArrowSquareOut size={17} />Sa fiche</a>}
        {p.email && <CopieMail email={p.email} rond />}
        {!lettre && !ecrire && p.email && <button type="button" className="pe-b" onClick={() => setEcrire(true)}><EnvelopeSimple size={17} />Lui écrire</button>}
      </div>
    </Panneau>
  )
}
