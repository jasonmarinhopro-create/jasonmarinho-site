'use client'

// Carte d'un hôte (27/12/2026) : sans photo ni bandeau (Jason : « on garde
// pour les pros »), initiales en petit, étapes, compteurs, dernière visite.
import Link from 'next/link'
import { UserCircle } from '@phosphor-icons/react/dist/ssr'
import RelativeTime from '@/components/ui/RelativeTime'
import { activityLevel } from '@/lib/admin/activity'
import { Avatar, CopieMail, NIVEAU, pl } from '../_people/ui'
import type { HostView } from './types'

const NEXT: Record<string, string> = {
  logement: 'ajouter un logement', calendrier: 'relier un calendrier', reservations: 'avoir des réservations',
  voyageurs: 'créer des fiches voyageurs', contrats: 'faire signer un contrat', paiements: 'activer les paiements en ligne',
  finances: 'suivre ses finances',
}
export const nomHote = (m: Pick<HostView, 'full_name' | 'email'>) => m.full_name?.trim() || m.email.split('@')[0]
export const formule = (m: Pick<HostView, 'role' | 'plan'>) => m.role === 'admin' ? 'Admin' : m.plan === 'driing' ? 'Driing' : m.plan === 'standard' ? 'Standard' : 'Découverte'
export const niveauHote = (m: HostView, nowMs: number) => activityLevel(m.last_seen_at ?? null, new Date(nowMs))

export function etiquettesHote(m: HostView): string[] {
  return [
    m.is_investor ? 'Investisseur' : null,
    m.is_photographer ? 'Aussi pro · Photo' : null,
    m.is_cleaner ? 'Aussi pro · Ménage' : null,
    m.is_depannage ? 'Aussi pro · Dépannage' : null,
    m.is_contributor ? 'Contributeur' : null,
  ].filter((x): x is string => !!x)
}

export function HostCard({ m, nowMs, ouvert, ouvrir }: { m: HostView; nowMs: number; ouvert: boolean; ouvrir: () => void }) {
  const j = m.journey
  const suite = j?.steps.find(s => s.state === 'probleme') ?? j?.steps.find(s => s.state !== 'fait')
  const niv = NIVEAU[niveauHote(m, nowMs)]
  const formations = m.user_formations?.length ?? 0
  const nombres: Array<[number, string]> = [
    ...(m.counts ? [[m.counts.logements, 'logement'], [m.counts.sejours, 'séjour'], [m.counts.contrats, 'contrat']] as Array<[number, string]> : []),
    [formations, 'formation'],
  ]
  const montres = nombres.filter(([n]) => n > 0)
  const plus = etiquettesHote(m)
  return (
    <article className={`pe-k${ouvert ? ' on' : ''}`}>
      <button type="button" className="pe-km" onClick={ouvrir} aria-label={`Ouvrir ${nomHote(m)}`}>
        <span className="pe-kb">
          <span className="pe-id"><Avatar nom={m.full_name || m.email} /><span><b className="pe-nm">{nomHote(m)}</b><span className="pe-s d pe-el pe-mail">{m.email}</span></span></span>
          <span className="pe-bs">
            <span className={`pe-tag ${niv.ton}`} title={niv.label}><i />{niv.label.replace('depuis ', '').replace('Plus vu 30 j', 'Plus vu')}</span>
            <span className={`pe-tag ${m.plan === 'driing' || m.role === 'admin' ? 'am' : m.plan === 'standard' ? '' : 'gr'}`}>{formule(m)}</span>
            {plus.map(t => <span key={t} className="pe-tag">{t}</span>)}
          </span>
          {j && <>
            <span className="pe-bar" role="img" aria-label={`${j.done} étapes sur ${j.steps.length}`}>{j.steps.map(s => <i key={s.key} className={s.state} title={`${s.title} : ${s.detail}`} />)}</span>
            <span className="pe-s">{j.done ? `${pl(j.done, 'étape')} sur ${j.steps.length}` : 'Pas commencé'}{suite ? suite.state === 'probleme' ? ` · à régler : ${suite.title.toLowerCase()}` : ` · ensuite : ${NEXT[suite.key] ?? suite.title.toLowerCase()}` : ' · tout est en place'}</span>
          </>}
          <span className="pe-nb">{montres.length ? montres.map(([n, l]) => <span key={l}><b>{n}</b> {l}{n > 1 ? 's' : ''}</span>) : <span>Pas de logement</span>}</span>
          <span className="pe-s d">{m.last_seen_at ? <>Vu <RelativeTime iso={m.last_seen_at} /></> : 'Jamais connecté'}{m.last_action ? <span className="pe-lg"> · {m.last_action.label.toLowerCase()}</span> : null}</span>
        </span>
      </button>
      <div className="pe-act">
        <Link prefetch={false} href={`/dashboard/admin/membres/${m.id}`}><UserCircle size={16} />Fiche<span className="pe-lg" style={{ marginLeft: -2 }}>complète</span></Link>
        <CopieMail email={m.email} />
      </div>
    </article>
  )
}
