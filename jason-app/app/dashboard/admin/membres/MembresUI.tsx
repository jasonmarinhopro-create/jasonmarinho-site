'use client'

// Page Hôtes de l'admin, refaite le 27/12/2026 (maquette validée par Jason) :
// qui voir en premier, où les autres se sont arrêtés, puis les cartes.
import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, DownloadSimple, Robot, UserPlus, X } from '@phosphor-icons/react/dist/ssr'
import { adminCreateAccount, changeUserPlan, deleteUser, deleteAllBots, toggleContributor, toggleInvestor, updateMemberName } from '../actions'
import { mettreAPart } from '../_people/actions'
import { Barre, Haut, PageGens, Segments, useSuite, type MenuItem } from '../_people/ui'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { aVoirHote, GROUPES_HOTE, groupeHote, messageGroupe, trierAVoir, type GroupeHote, type HoteFaits } from '@/lib/admin/a-voir'
import { parisDay } from '@/lib/visibility/rules'
import { formule, HostCard, niveauHote, nomHote } from './HostCard'
import HostPanel from './HostPanel'
import type { HostView } from './types'

type Segment = 'tous' | GroupeHote | 'a_part'
type Filtre = 'tous' | 'decouverte' | 'standard' | 'driing' | 'sans-logement' | 'actif' | 'tiede' | 'investor' | 'pro' | 'contrib'
type Tri = 'visite' | 'inscription' | 'avancement'
const FILTRES: Array<[Filtre, string]> = [
  ['tous', 'Tous les hôtes'], ['decouverte', 'Découverte'], ['standard', 'Standard'], ['driing', 'Driing'], ['actif', 'Vus cette semaine'], ['tiede', 'À relancer'],
  ['sans-logement', 'Sans logement'], ['investor', 'Investisseurs'], ['pro', 'Aussi pros'], ['contrib', 'Contributeurs'],
]

function robot(nom: string | null, email: string): boolean {
  if (nom && nom.length > 8 && !nom.includes(' ') && /[A-Z]/.test(nom) && /[a-z]/.test(nom)) return true
  const parts = email.split('@')[0].split('.')
  return parts.length >= 4 && parts.every(p => p.length <= 3)
}
const faits = (m: HostView): HoteFaits => ({
  id: m.id, nom: m.full_name, creeLe: m.created_at, vuLe: m.last_seen_at ?? null, logement: m.has_logement,
  standard: m.plan === 'standard', statutStripe: m.stripe_subscription_status ?? null, finLe: m.finLe, blocage: m.journey?.blocage ?? null,
})

export default function MembresUI({ members, monthlyRevenue, nowMs, regles, initialFilter = 'tous' }: { members: HostView[]; monthlyRevenue: number; nowMs: number; regles: Record<string, string>; initialFilter?: Filtre }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [segment, setSegment] = useState<Segment>('tous')
  const [filtre, setFiltre] = useState<Filtre>(initialFilter)
  const [tri, setTri] = useState<Tri>('visite')
  const [ouvert, setOuvert] = useState<{ id: string; file: string[]; groupe: GroupeHote | null } | null>(null)
  const [regle, setRegle] = useState<Record<string, string>>(regles)
  const [retour, setRetour] = useState<{ id: string; type: 'ok' | 'err'; msg: string } | null>(null)
  const [creation, setCreation] = useState(false)
  const [info, setInfo] = useState<string | null>(null)
  const [occupe, lancer] = useTransition()
  const { confirm, dialog } = useConfirm()
  const now = useMemo(() => new Date(nowMs), [nowMs])

  // Hors chiffres : comptes admin et comptes mis à part
  const comptes = useMemo(() => members.filter(m => m.role !== 'admin' && !m.a_part), [members])
  const aPart = useMemo(() => members.filter(m => m.a_part), [members])
  const groupes = useMemo(() => new Map(comptes.map(m => [m.id, groupeHote(faits(m), now)])), [comptes, now])
  const avoir = useMemo(() => trierAVoir(comptes.map(m => aVoirHote(faits(m), now)), regle, now), [comptes, regle, now])
  const parId = useMemo(() => new Map(members.map(m => [m.id, m])), [members])
  const nomDe = (id: string) => { const m = parId.get(id); return m ? nomHote(m) : '' }

  const liste = useMemo(() => {
    const n = q.trim().toLowerCase()
    const base = segment === 'a_part' ? aPart : segment === 'tous' ? members.filter(m => !m.a_part || !!n) : comptes.filter(m => groupes.get(m.id) === segment)
    const out = base.filter(m => (!n || m.email.toLowerCase().includes(n) || (m.full_name ?? '').toLowerCase().includes(n)) && (
      filtre === 'tous' || (filtre === 'decouverte' ? m.role !== 'admin' && m.plan !== 'standard' && m.plan !== 'driing'
        : filtre === 'standard' || filtre === 'driing' ? m.plan === filtre
        : filtre === 'actif' || filtre === 'tiede' ? m.role !== 'admin' && niveauHote(m, nowMs) === filtre
        : filtre === 'sans-logement' ? m.role !== 'admin' && m.has_logement === false
        : filtre === 'investor' ? !!m.is_investor : filtre === 'contrib' ? m.is_contributor
        : !!(m.is_photographer || m.is_cleaner || m.is_depannage))))
    const t = (iso: string | null | undefined) => (iso ? Date.parse(iso) : 0)
    return [...out].sort((a, b) => tri === 'avancement' ? (b.journey?.done ?? -1) - (a.journey?.done ?? -1) : tri === 'inscription' ? t(b.created_at) - t(a.created_at) : t(b.last_seen_at) - t(a.last_seen_at))
  }, [members, comptes, aPart, groupes, segment, filtre, q, tri, nowMs])
  const { n: limite, suite } = useSuite(`${segment}|${filtre}|${q}|${tri}`)

  const compte = (g: GroupeHote) => [...groupes.values()].filter(x => x === g).length
  const segments: Array<{ key: Segment; n: number; label: string }> = [
    { key: 'tous' as Segment, n: comptes.length, label: 'Tous' },
    ...GROUPES_HOTE.map(g => ({ key: g.key as Segment, n: compte(g.key), label: g.label })),
    { key: 'a_part' as Segment, n: aPart.length, label: 'À part' },
  ].filter(s => s.key === 'tous' || s.n > 0)

  const groupe = segment !== 'tous' && segment !== 'a_part' ? segment : null
  const conseilGroupe = groupe ? messageGroupe(groupe, null) : null
  const fileGroupe = groupe ? comptes.filter(m => groupes.get(m.id) === groupe && !regle[`hote:${m.id}`] && !robot(m.full_name, m.email))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).map(m => m.id) : []

  const mois = parisDay(now.toISOString()).slice(0, 7)
  const abonnes = comptes.filter(m => m.plan === 'standard').length
  const robots = members.filter(m => m.role !== 'admin' && robot(m.full_name, m.email)).length

  function agir(id: string, fn: () => Promise<{ error?: string | null }>, msg: string) {
    lancer(async () => {
      const r = await fn().catch(() => ({ error: 'Pas enregistré, réessaie dans un instant.' }))
      setRetour({ id, type: r?.error ? 'err' : 'ok', msg: r?.error ? String(r.error) : msg })
      if (!r?.error) router.refresh()
    })
  }
  const ouvrir = (id: string, file: string[] = [], g: GroupeHote | null = null) => { setRetour(null); setOuvert({ id, file, groupe: g }) }

  function exporter() {
    const esc = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`
    const lignes = liste.map(m => [m.full_name || '', m.email, formule(m), m.is_investor ? 'Oui' : 'Non', m.is_contributor ? 'Oui' : 'Non', String(m.user_formations?.length ?? 0),
      m.created_at.slice(0, 10), m.last_seen_at?.slice(0, 10) ?? '', m.last_action ? `${m.last_action.label} (${m.last_action.at.slice(0, 10)})` : ''].map(esc).join(','))
    const url = URL.createObjectURL(new Blob(['\ufeff' + ['Nom,Email,Formule,Investisseur,Contributeur,Formations,Inscrit le,Dernière visite,Dernière action', ...lignes].join('\n')], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url; a.download = `hotes-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
    URL.revokeObjectURL(url)
  }
  async function supprimerRobots() {
    if (!(await confirm({ message: `Supprimer définitivement ${robots} compte${robots > 1 ? 's' : ''} qui ressemble${robots > 1 ? 'nt' : ''} à des robots ?`, confirmLabel: 'Supprimer', danger: true }))) return
    lancer(async () => {
      const r = await deleteAllBots()
      setInfo(r?.error ? String(r.error) : 'Comptes robots supprimés.')
      router.refresh()
    })
  }
  const menu: MenuItem[] = [
    { label: 'Exporter la liste', Icon: DownloadSimple, onClick: exporter },
    { label: 'Créer un compte', Icon: UserPlus, onClick: () => setCreation(true) },
    ...(robots > 0 ? [{ label: `Supprimer ${robots} robot${robots > 1 ? 's' : ''}`, Icon: Robot, onClick: () => void supprimerRobots(), danger: true }] : []),
  ]

  const m = ouvert ? parId.get(ouvert.id) ?? null : null
  const messageOuvert = useMemo(() => (ouvert?.groupe && m ? messageGroupe(ouvert.groupe, m.full_name) : null), [ouvert?.groupe, m])

  return (
    <PageGens>
      {dialog}
      <Haut em="hôtes" pluriel={['hôte', 'hôtes']} liste={avoir} nomDe={nomDe} ouvrir={id => ouvrir(id, avoir.map(a => a.id))}
        stats={[
          [comptes.filter(x => parisDay(x.created_at).slice(0, 7) === mois).length, 'nouveaux ce mois', 'nouveau ce mois'],
          [comptes.filter(x => niveauHote(x, nowMs) === 'actif').length, 'vus cette semaine', 'vu cette semaine'],
          [abonnes, `abonné${abonnes > 1 ? 's' : ''}${monthlyRevenue > 0 ? `, ${monthlyRevenue.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} € par mois` : ''}`],
        ]} />
      <section className="hh-c" style={{ overflow: 'visible', zIndex: 5, ['--i' as string]: 2 }}>
        <div className="hh-lab">Qui utilise l’app, et où les autres se sont arrêtés</div>
        <Segments items={segments} valeur={segment} choisir={s => { setSegment(s); setFiltre('tous') }} />
        {conseilGroupe && fileGroupe.length > 0 && (
          <div className="pe-ask">
            <span>{conseilGroupe.phrase}</span>
            <button type="button" className="pe-b y" onClick={() => ouvrir(fileGroupe[0], fileGroupe, groupe)}>Leur écrire, un par un<ArrowRight size={16} weight="bold" /></button>
          </div>
        )}
        <Barre q={q} setQ={setQ} placeholder="Nom ou e-mail" menu={menu}>
          <select className="pe-sel" aria-label="Filtrer par formule ou activité" value={filtre} onChange={e => setFiltre(e.target.value as Filtre)}>{FILTRES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <select className="pe-sel" aria-label="Trier" value={tri} onChange={e => setTri(e.target.value as Tri)}><option value="visite">Dernière visite</option><option value="inscription">Inscription</option><option value="avancement">Avancement</option></select>
        </Barre>
        {info && <p role="status" className="pe-no">{info}</p>}
      </section>
      {liste.length === 0 ? <div className="hh-c pe-vide">Aucun hôte ne correspond.</div> : (
        <div className="pe-grid">{liste.slice(0, limite).map(x => <HostCard key={x.id} m={x} nowMs={nowMs} ouvert={ouvert?.id === x.id} ouvrir={() => ouvrir(x.id)} />)}</div>
      )}
      {suite(liste.length)}
      {m && ouvert && (
        <HostPanel m={m} nowMs={nowMs} file={ouvert.file} occupe={occupe} retour={retour?.id === m.id ? retour : null}
          avoir={avoir.find(a => a.id === m.id) ?? null} lettreGroupe={messageOuvert}
          aller={id => ouvrir(id, ouvert.file, ouvert.groupe)} fermer={() => setOuvert(null)}
          onFait={ref => setRegle(r => ({ ...r, [ref]: new Date().toISOString() }))}
          onPlan={p => agir(m.id, () => changeUserPlan(m.id, p), 'Formule mise à jour')}
          onInvest={() => agir(m.id, () => toggleInvestor(m.id, !m.is_investor), m.is_investor ? 'Investisseur retiré' : 'Investisseur activé')}
          onContrib={() => agir(m.id, () => toggleContributor(m.id, !m.is_contributor), m.is_contributor ? 'Contributeur retiré' : 'Contributeur activé')}
          onNom={n => agir(m.id, () => updateMemberName(m.id, n), 'Nom mis à jour')}
          onAPart={() => agir(m.id, () => mettreAPart(m.id, !m.a_part), m.a_part ? 'Remis dans la liste' : 'Mis à part')}
          onSupprimer={async () => {
            if (!(await confirm({ message: `Supprimer définitivement le compte de ${nomHote(m)} ? Action irréversible.`, confirmLabel: 'Supprimer', danger: true }))) return
            agir(m.id, async () => { const r = await deleteUser(m.id); if (!r?.error) setOuvert(null); return r }, 'Supprimé')
          }} />
      )}
      {creation && <Creation fermer={() => setCreation(false)} />}
    </PageGens>
  )
}

/** Inscription bloquée ou e-mail jamais reçu : compte créé à la main */
function Creation({ fermer }: { fermer: () => void }) {
  const router = useRouter()
  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [investisseur, setInvestisseur] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [occupe, lancer] = useTransition()
  const creer = () => lancer(async () => {
    if (!nom.trim() || !email.trim()) { setMsg({ ok: false, t: 'Il faut un nom et une adresse e-mail.' }); return }
    const r = await adminCreateAccount({ email, fullName: nom, isInvestor: investisseur })
    if (r?.error) { setMsg({ ok: false, t: String(r.error) }); return }
    setMsg({ ok: true, t: 'Compte créé, e-mail envoyé.' }); setNom(''); setEmail('')
    router.refresh()
  })
  return (
    <>
      <div className="pe-fond" aria-hidden />
      <aside role="dialog" aria-modal="true" aria-label="Créer un compte" className="pe-pan">
        <div className="pe-pb">
          <div className="pe-id"><span className="hh-ct" style={{ margin: 0, flex: 1 }}>Créer un compte</span><button type="button" className="pe-b r" aria-label="Fermer" onClick={fermer}><X size={17} weight="bold" /></button></div>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'var(--text-2)' }}>Pour une personne dont l’inscription a échoué. Elle reçoit un e-mail avec un mot de passe temporaire.</p>
          <label className="pe-find"><input value={nom} onChange={e => setNom(e.target.value)} placeholder="Nom complet" aria-label="Nom complet" /></label>
          <label className="pe-find"><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="E-mail" aria-label="E-mail" /></label>
          <button type="button" aria-pressed={investisseur} className={`pe-b${investisseur ? ' on' : ''}`} style={{ alignSelf: 'flex-start' }} onClick={() => setInvestisseur(v => !v)}>Investisseur</button>
          <button type="button" className="pe-b y" disabled={occupe} onClick={creer}><UserPlus size={17} />Créer et envoyer l’e-mail</button>
          {msg && <p role="status" style={{ margin: 0, fontSize: 14, color: msg.ok ? 'var(--accent-text)' : 'var(--danger)' }}>{msg.t}</p>}
        </div>
      </aside>
    </>
  )
}
