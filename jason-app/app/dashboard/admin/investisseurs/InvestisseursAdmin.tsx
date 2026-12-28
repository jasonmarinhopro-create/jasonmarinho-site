'use client'

// Page Investisseurs de l'admin, refaite le 27/12/2026 comme Hôtes et Pros :
// cartes sans bandeau, dernier projet d'achat en avant, panneau d'une personne.
import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Briefcase, EnvelopeSimple, UserCircle } from '@phosphor-icons/react/dist/ssr'
import RelativeTime from '@/components/ui/RelativeTime'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { activityLevel } from '@/lib/admin/activity'
import { OBJET_GUIDHOTE, aVoirInvestisseur, trierAVoir, type AVoir } from '@/lib/admin/a-voir'
import { parisDay } from '@/lib/visibility/rules'
import { changeUserPlan, toggleInvestor } from '../actions'
import { Avatar, Barre, Conseil, CopieMail, dateFr, Haut, Lignes, NIVEAU, PageGens, Panneau, pl, Segments, Titre, Tuiles, useSuite, type Lettre } from '../_people/ui'

export interface InvestorProject {
  id: string; user_id: string; nom: string; ville: string | null; pays: string; type_logement: string
  nb_chambres?: number | null; prix_achat: number | null; mensualite: number | null; created_at: string
}
export interface InvestorRow {
  id: string; email: string; full_name: string | null; plan: string; role?: string; created_at: string
  projects: InvestorProject[]; logements: number; last_seen_at: string | null
}

// Mêmes libellés que l'estimateur (app/dashboard/simulateurs/SimulateursUI.tsx)
const TYPES: Record<string, string> = { studio: 'Studio', t1: 'T1 / 1 chambre', t2: 'T2 / 2 pièces', t3: 'T3 / 3 pièces', maison: 'Maison entière' }
const PLANS = [['decouverte', 'Découverte'], ['standard', 'Standard'], ['driing', 'Driing']] as const
const formule = (p: string) => PLANS.find(x => x[0] === p)?.[1] ?? 'Découverte'
const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} €`
const nomDe = (r: InvestorRow) => r.full_name?.trim() || r.email.split('@')[0]
const budget = (r: InvestorRow) => r.projects.reduce((s, p) => s + (p.prix_achat ?? 0), 0)
const lieu = (p: InvestorProject) => [p.ville || p.pays, TYPES[p.type_logement] ?? p.type_logement, p.nb_chambres ? pl(p.nb_chambres, 'chambre') : null].filter(Boolean).join(' · ')
const prix = (p: InvestorProject) => [p.prix_achat ? eur(p.prix_achat) : 'Prix non saisi', p.mensualite ? `${eur(p.mensualite)} par mois` : null].filter(Boolean).join(' · ')

type Segment = 'tous' | 'projet' | 'sans' | 'hote'

export default function InvestisseursAdmin({ investors, regles, nowMs }: { investors: InvestorRow[]; regles: Record<string, string>; nowMs: number }) {
  const [q, setQ] = useState('')
  const [segment, setSegment] = useState<Segment>('tous')
  const [ouvert, setOuvert] = useState<{ id: string; file: string[] } | null>(null)
  const [regle, setRegle] = useState(regles)
  const now = useMemo(() => new Date(nowMs), [nowMs])
  const comptes = useMemo(() => investors.filter(r => r.role !== 'admin'), [investors])
  const avoir = useMemo(() => trierAVoir(comptes.map(r => aVoirInvestisseur({ id: r.id, nom: r.full_name, creeLe: r.created_at, vuLe: r.last_seen_at, projets: r.projects.length, dernierProjet: r.projects[0]?.nom ?? null }, now)), regle, now), [comptes, regle, now])
  const dans = (r: InvestorRow, s: Segment) => s === 'tous' || (s === 'projet' ? r.projects.length > 0 : s === 'sans' ? r.projects.length === 0 : r.logements > 0)
  const n = q.trim().toLowerCase()
  const liste = investors.filter(r => dans(r, segment) && (!n || [r.email, r.full_name ?? '', ...r.projects.flatMap(p => [p.nom, p.ville ?? ''])].some(v => v.toLowerCase().includes(n))))
    .sort((a, b) => (b.last_seen_at ? Date.parse(b.last_seen_at) : 0) - (a.last_seen_at ? Date.parse(a.last_seen_at) : 0))
  const { n: limite, suite } = useSuite(`${segment}|${q}`)
  const mois = parisDay(now.toISOString()).slice(0, 7)
  const segments = (([['tous', 'Tous'], ['projet', 'Avec un projet'], ['sans', 'Sans projet'], ['hote', 'Aussi hôtes']] as Array<[Segment, string]>)
    .map(([key, label]) => ({ key, label, n: investors.filter(r => dans(r, key)).length }))).filter(s => s.key === 'tous' || s.n > 0)
  const projets = investors.reduce((s, r) => s + r.projects.length, 0)
  const r = ouvert ? investors.find(x => x.id === ouvert.id) ?? null : null
  const fermer = useCallback(() => setOuvert(null), [])

  return (
    <PageGens>
      <Haut em="investisseurs" pluriel={['investisseur', 'investisseurs']} liste={avoir} nomDe={id => { const x = investors.find(i => i.id === id); return x ? nomDe(x) : '' }}
        ouvrir={id => setOuvert({ id, file: avoir.map(a => a.id) })}
        stats={[
          [comptes.filter(x => parisDay(x.created_at).slice(0, 7) === mois).length, 'nouveaux ce mois', 'nouveau ce mois'],
          [comptes.filter(x => activityLevel(x.last_seen_at, now) === 'actif').length, 'vus cette semaine', 'vu cette semaine'],
          [projets, projets > 1 ? 'biens estimés' : 'bien estimé'],
        ]} />
      {investors.length > 1 && <section className="hh-c" style={{ ['--i' as string]: 2 }}>
        <div className="hh-lab">Où en est leur projet d’achat</div>
        <Segments items={segments} valeur={segment} choisir={setSegment} />
        <Barre q={q} setQ={setQ} placeholder="Nom, projet ou ville" />
      </section>}
      {liste.length === 0 ? <div className="hh-c pe-vide">{investors.length === 0 ? 'Aucun investisseur pour l’instant.' : 'Aucun investisseur ne correspond.'}</div> : (
        <div className="pe-grid">{liste.slice(0, limite).map(x => <Carte key={x.id} r={x} now={now} ouvert={ouvert?.id === x.id} ouvrir={() => setOuvert({ id: x.id, file: [] })} />)}</div>
      )}
      {suite(liste.length)}
      {r && ouvert && <Fiche r={r} now={now} avoir={avoir.find(a => a.id === r.id) ?? null} file={ouvert.file} aller={id => setOuvert({ ...ouvert, id })} fermer={fermer} onFait={ref => setRegle(x => ({ ...x, [ref]: new Date().toISOString() }))} />}
    </PageGens>
  )
}

function Carte({ r, now, ouvert, ouvrir }: { r: InvestorRow; now: Date; ouvert: boolean; ouvrir: () => void }) {
  const niv = NIVEAU[activityLevel(r.last_seen_at, now)]
  const p = r.projects[0]
  return (
    <article className={`pe-k${ouvert ? ' on' : ''}`}>
      <button type="button" className="pe-km" onClick={ouvrir} aria-label={`Ouvrir ${nomDe(r)}`}>
        <span className="pe-kb">
          <span className="pe-id"><Avatar nom={r.full_name || r.email} /><span><b className="pe-nm">{nomDe(r)}</b><span className="pe-s d pe-el pe-mail">{r.email}</span></span></span>
          <span className="pe-bs"><span className={`pe-tag ${niv.ton}`}><i />{niv.label}</span><span className={`pe-tag ${r.plan === 'driing' ? 'am' : r.plan === 'standard' ? '' : 'gr'}`}>{formule(r.plan)}</span>{r.logements > 0 && <span className="pe-tag">Aussi hôte</span>}</span>
          <span className="pe-prj">{p ? <><b>{p.nom}</b><span>{lieu(p)}</span><span>{prix(p)}</span></> : 'Pas encore de bien estimé'}</span>
          <span className="pe-nb">{r.projects.length > 0 ? <span><b>{r.projects.length}</b> projet{r.projects.length > 1 ? 's' : ''}</span> : <span>Pas de projet</span>}{r.projects.length > 1 && budget(r) > 0 && <span><b>{eur(budget(r))}</b> au total</span>}</span>
          <span className="pe-s d">{r.last_seen_at ? <>Vu <RelativeTime iso={r.last_seen_at} /></> : 'Jamais connecté'}</span>
        </span>
      </button>
      <div className="pe-act">
        <Link prefetch={false} href={`/dashboard/admin/membres/${r.id}`}><UserCircle size={16} />Fiche<span className="pe-lg" style={{ marginLeft: -2 }}>complète</span></Link>
        <CopieMail email={r.email} />
      </div>
    </article>
  )
}

function Fiche({ r, now, avoir, file, aller, fermer, onFait }: { r: InvestorRow; now: Date; avoir: AVoir | null; file: string[]; aller: (id: string) => void; fermer: () => void; onFait: (ref: string) => void }) {
  const router = useRouter()
  const [occupe, lancer] = useTransition()
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [ecrire, setEcrire] = useState(false)
  const [conseil, setConseil] = useState<{ id: string; lettre: Lettre } | null>(null)
  const { confirm, dialog } = useConfirm()
  const admin = r.role === 'admin'
  useEffect(() => { setMsg(null); setEcrire(false) }, [r.id])
  const actuelle = useMemo<Lettre | null>(() => avoir && { cle: r.id, titre: avoir.texte, objet: avoir.objet, message: avoir.message, ref: avoir.ref }, [avoir, r.id])
  useEffect(() => { if (actuelle) setConseil({ id: r.id, lettre: actuelle }) }, [actuelle, r.id])
  const lettre = actuelle ?? (conseil?.id === r.id ? conseil.lettre : null)
  const faire = (fn: () => Promise<{ error?: string | null } | undefined | void>, ok: string, clore = false) => lancer(async () => {
    const res = await fn().catch(() => ({ error: 'Pas enregistré, réessaie dans un instant.' }))
    if (res?.error) { setMsg({ ok: false, t: String(res.error) }); return }
    setMsg({ ok: true, t: ok })
    if (clore) fermer()
    router.refresh()
  })
  return (
    <Panneau nom={nomDe(r)} sous={[formule(r.plan), NIVEAU[activityLevel(r.last_seen_at, now)].label].join(' · ')} file={file} id={r.id} aller={aller} fermer={fermer}
      menu={admin ? undefined : [{ label: 'Retirer « Investisseur »', Icon: Briefcase, onClick: async () => {
        if (!(await confirm({ message: `Retirer « Investisseur » du compte de ${nomDe(r)} ? Il ne sera plus sur cette page, ses projets sont gardés.`, confirmLabel: 'Retirer' }))) return
        faire(() => toggleInvestor(r.id, false), 'Investisseur retiré', true)
      } }]}>
      {dialog}
      {lettre ? <Conseil lettre={lettre} email={r.email} nom={nomDe(r)} regler onFait={onFait} />
        : ecrire && <Conseil lettre={{ cle: `${r.id}:libre`, titre: 'Lui écrire', objet: OBJET_GUIDHOTE, message: '', ref: `inv:${r.id}` }} email={r.email} nom={nomDe(r)} regler={false} onFait={onFait} />}
      {msg && <p role="status" style={{ margin: 0, fontSize: 14, color: msg.ok ? 'var(--accent-text)' : 'var(--danger)' }}>{msg.t}</p>}
      {(r.projects.length > 0 || r.logements > 0) && <Tuiles items={([
        r.projects.length ? [r.projects.length, r.projects.length > 1 ? 'projets' : 'projet'] : null,
        budget(r) ? [budget(r) >= 10_000 ? `${Math.round(budget(r) / 1000).toLocaleString('fr-FR')} k€` : eur(budget(r)), 'd’achat'] : null,
        r.logements ? [r.logements, r.logements > 1 ? 'logements' : 'logement'] : null,
      ] as Array<[React.ReactNode, string] | null>).filter((x): x is [React.ReactNode, string] => !!x)} />}
      <Lignes titre="Ses projets" items={r.projects.map(p => [<>{p.nom}<small>{lieu(p)}</small></>, <>{prix(p)}<small><RelativeTime iso={p.created_at} /></small></>])} />
      <Lignes titre="Ses informations" items={[
        ['Dernière visite', r.last_seen_at ? <RelativeTime key="v" iso={r.last_seen_at} /> : 'Jamais connecté'],
        ['E-mail', r.email],
        ['Inscription', dateFr(r.created_at)],
      ]} />
      {!admin && <section><Titre>Formule</Titre><div className="pe-bs">{PLANS.map(([v, l]) => { const on = (r.plan || 'decouverte') === v; return <button key={v} type="button" disabled={occupe} aria-pressed={on} className={`pe-b${on ? ' on' : ''}`} onClick={() => { if (!on) faire(() => changeUserPlan(r.id, v), 'Formule mise à jour') }}>{l}</button> })}</div></section>}
      <div className="pe-bs">
        <Link prefetch={false} className="pe-b" href={`/dashboard/admin/membres/${r.id}`}><UserCircle size={17} />Fiche complète</Link>
        <CopieMail email={r.email} rond />
        {!lettre && !ecrire && !admin && <button type="button" className="pe-b" onClick={() => setEcrire(true)}><EnvelopeSimple size={17} />Lui écrire</button>}
      </div>
    </Panneau>
  )
}
