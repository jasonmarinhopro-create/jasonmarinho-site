'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, PencilSimple, PushPinSlash, Trash, UserCircle, EnvelopeSimple } from '@phosphor-icons/react/dist/ssr'
import RelativeTime from '@/components/ui/RelativeTime'
import { OBJET_GUIDHOTE, type AVoir } from '@/lib/admin/a-voir'
import { Conseil, CopieMail, dateFr, Lignes, Panneau, Titre, Tuiles, NIVEAU, type Lettre } from '../_people/ui'
import { etiquettesHote, formule, niveauHote, nomHote } from './HostCard'
import type { HostView } from './types'

const PLANS = [['decouverte', 'Découverte'], ['standard', 'Standard'], ['driing', 'Driing']] as const
const COURT: Record<string, string> = { logement: 'Logement', calendrier: 'Calendrier', reservations: 'Séjours', voyageurs: 'Voyageurs', contrats: 'Contrat', paiements: 'Paiement', finances: 'Finances' }
const STATUT: Record<string, string> = { active: 'Actif', trialing: 'Essai', past_due: 'Paiement refusé', unpaid: 'Impayé', canceled: 'Résilié', incomplete: 'Jamais payé', incomplete_expired: 'Jamais payé' }

export default function HostPanel({ m, nowMs, avoir, lettreGroupe, file, occupe, retour, aller, fermer, onFait, onPlan, onInvest, onContrib, onNom, onSupprimer, onAPart }: {
  m: HostView; nowMs: number
  avoir: AVoir | null
  lettreGroupe: { objet: string; message: string } | null
  file: string[]; occupe: boolean; retour: { type: 'ok' | 'err'; msg: string } | null
  aller: (id: string) => void; fermer: () => void; onFait: (ref: string) => void
  onPlan: (p: string) => void; onInvest: () => void; onContrib: () => void; onNom: (n: string) => void; onSupprimer: () => void; onAPart: () => void
}) {
  const [nom, setNom] = useState<string | null>(null)
  const [ecrire, setEcrire] = useState(false)
  // Raison gardée affichée après l'envoi, même si la personne a quitté la liste
  const [conseil, setConseil] = useState<{ id: string; lettre: Lettre } | null>(null)
  useEffect(() => { setNom(null); setEcrire(false) }, [m.id])
  const admin = m.role === 'admin'
  const actuelle = useMemo<Lettre | null>(() => {
    if (admin || m.a_part) return null
    const ref = `hote:${m.id}`
    if (lettreGroupe) return { cle: `${m.id}:groupe`, titre: 'Lui demander pourquoi', ref, ...lettreGroupe }
    return avoir ? { cle: `${m.id}:avoir`, titre: avoir.texte, ref, objet: avoir.objet, message: avoir.message } : null
  }, [admin, m.a_part, m.id, lettreGroupe, avoir])
  useEffect(() => { if (actuelle) setConseil({ id: m.id, lettre: actuelle }) }, [actuelle, m.id])
  const lettre = actuelle ?? (conseil?.id === m.id && !m.a_part ? conseil.lettre : null)
  const j = m.journey
  const valider = () => { const v = nom?.trim(); setNom(null); if (v && v !== (m.full_name ?? '')) onNom(v) }

  return (
    <Panneau nom={nomHote(m)} sous={[formule(m), NIVEAU[niveauHote(m, nowMs)].label, ...etiquettesHote(m)].join(' · ')} file={file} id={m.id} aller={aller} fermer={fermer}
      entete={nom !== null ? <input autoFocus className="pe-nom" aria-label="Nom" value={nom} onChange={e => setNom(e.target.value)} onBlur={valider} onKeyDown={e => { if (e.key === 'Enter') valider(); if (e.key === 'Escape') setNom(null) }} /> : undefined}
      menu={admin ? undefined : [
        { label: 'Modifier le nom', Icon: PencilSimple, onClick: () => setNom(m.full_name ?? '') },
        { label: m.a_part ? 'Remettre dans la liste' : 'Mettre à part', Icon: PushPinSlash, onClick: onAPart },
        { label: 'Supprimer le compte', Icon: Trash, onClick: onSupprimer, danger: true },
      ]}>
      {m.a_part && <section className="pe-co"><h3>Mis à part</h3><p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.5 }}>Hors de tes chiffres et de tes relances. Les nouveautés de l’app et la lettre du mois ne lui sont plus annoncées. Son accès ne change pas.</p></section>}
      {lettre ? <Conseil lettre={lettre} email={m.email} nom={nomHote(m)} regler onFait={onFait} />
        : ecrire && <Conseil lettre={{ cle: `${m.id}:libre`, titre: 'Lui écrire', objet: OBJET_GUIDHOTE, message: '', ref: `hote:${m.id}` }} email={m.email} nom={nomHote(m)} regler={false} onFait={onFait} />}
      {retour && <p role="status" style={{ margin: 0, fontSize: 14, color: retour.type === 'ok' ? 'var(--accent-text)' : 'var(--danger)' }}>{retour.msg}</p>}
      {m.counts && (m.counts.logements + m.counts.sejours + m.counts.contrats > 0) && <Tuiles items={[[m.counts.logements, m.counts.logements > 1 ? 'logements' : 'logement'], [m.counts.sejours, m.counts.sejours > 1 ? 'séjours' : 'séjour'], [m.counts.contrats, m.counts.contrats > 1 ? 'contrats' : 'contrat']]} />}
      {j && <section>
        <Titre>Son démarrage, {j.done} sur {j.steps.length} · {j.niveau.toLowerCase()}</Titre>
        <div className="pe-pas">{j.steps.map(s => <div key={s.key} className={s.state} title={`${s.title} : ${s.detail}`}><i>{s.state === 'fait' && <Check size={14} weight="bold" />}</i>{COURT[s.key] ?? s.title}</div>)}</div>
        {j.blocage && <p className="pe-no" style={{ color: 'var(--text-2)', fontSize: 13.5 }}>{j.blocage.message}</p>}
        <div style={{ marginTop: 12 }}>{j.steps.filter(s => s.state !== 'a_faire').map(s => <div key={s.key} className="pe-li"><span>{s.title}</span><span>{s.detail}</span></div>)}</div>
      </section>}
      <Lignes titre="Son activité" items={[
        m.last_seen_at ? ['Dernière visite', <RelativeTime key="v" iso={m.last_seen_at} />] : ['Dernière visite', 'Jamais connecté'],
        ...(m.feed ?? []).map((e): [React.ReactNode, React.ReactNode] => [e.label, <RelativeTime key={e.label} iso={e.at} />]),
      ]} />
      <Lignes titre="Ses informations" items={[
        ['E-mail', m.email],
        ['Inscription', dateFr(m.created_at)],
        m.provenance ? ['Provenance', m.provenance] : null,
        m.stripe_subscription_status ? ['Abonnement Stripe', STATUT[m.stripe_subscription_status] ?? m.stripe_subscription_status] : null,
        m.finLe ? ['S’arrête le', dateFr(m.finLe)] : m.renouvelleLe ? ['Renouvellement', dateFr(m.renouvelleLe)] : null,
      ]} />
      {!admin && <section>
        <Titre>Formule et accès</Titre>
        <div className="pe-bs">
          {PLANS.map(([v, l]) => { const on = (m.plan || 'decouverte') === v; return <button key={v} type="button" disabled={occupe} aria-pressed={on} className={`pe-b${on ? ' on' : ''}`} onClick={() => { if (!on) onPlan(v) }}>{l}</button> })}
        </div>
        <div className="pe-bs" style={{ marginTop: 8 }}>
          <button type="button" disabled={occupe} aria-pressed={!!m.is_investor} className={`pe-b${m.is_investor ? ' on' : ''}`} onClick={onInvest}>Investisseur</button>
          <button type="button" disabled={occupe} aria-pressed={m.is_contributor} className={`pe-b${m.is_contributor ? ' on' : ''}`} onClick={onContrib}>Contributeur</button>
        </div>
      </section>}
      <div className="pe-bs">
        <Link prefetch={false} className="pe-b" href={`/dashboard/admin/membres/${m.id}`}><UserCircle size={17} />Fiche complète</Link>
        <CopieMail email={m.email} rond />
        {!lettre && !ecrire && !admin && <button type="button" className="pe-b" onClick={() => setEcrire(true)}><EnvelopeSimple size={17} />Lui écrire</button>}
      </div>
    </Panneau>
  )
}
