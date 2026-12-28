'use client'
// Page Notifications (28/12/2026, maquette v2 validée par Jason) : la première
// chose à faire en grand, la suite, ce qui s'est passé, puis les réglages.
import { useEffect, useState } from 'react'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from '../hub-css'
import { NT_CSS } from '@/components/notifications/notif-css'
import { HeroActions, Ligne } from '@/components/notifications/AFaire'
import FeedRow from '@/components/notifications/FeedRow'
import PushSettings from '@/components/notifications/PushSettings'
import { amorcer, lus, restants, useCloche } from '@/components/notifications/cloche'
import { enregistrerReglage, markAllNotificationsRead, type ReglageCle } from '@/lib/notifications/actions'
import type { Todo } from '@/lib/notifications/afaire'
import type { FeedItem } from '@/lib/notifications/present'

type Reglages = Record<ReglageCle, boolean>
const PAR_PAGE = 8

export default function NotificationsView(p: {
  todos: Todo[]; items: FeedItem[]; today: string; calme: string
  reglages: Reglages; appareils: number; cle: string | null
  /** null : mode admin, pas d'envoi automatique */
  auto: { hote: boolean; pro: boolean } | null
}) {
  const c = useCloche()
  const [pret, setPret] = useState(false)
  const [voir, setVoir] = useState(PAR_PAGE)
  useEffect(() => {
    amorcer({ todos: p.todos, feed: p.items, today: p.today, calme: p.calme })
    setPret(true)
    if (!p.items.some(i => !i.read)) return
    // Vu ici : plus « nouveau » en quittant la page
    return () => { lus(new Set(p.items.map(i => i.key))); markAllNotificationsRead().catch(() => undefined) }
  }, [p.todos, p.items, p.today, p.calme])

  const todos = restants(c, pret && c.todos ? c.todos : p.todos)
  const multi = new Set(todos.map(t => t.lieu).filter(Boolean)).size > 1
  const t = todos[0], suite = todos.slice(1)
  const e = t ? c.etats[t.key] : undefined
  const parti = e && ['parti', 'envoi', 'fait'].includes(e.s)

  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <InlineStyle css={HH_CSS + NT_CSS} />
      <div className="nt-g">
        <section className="hh-c hh-hero nt-hero w" style={{ minHeight: 0 }}>
          <div className="hh-hero-top">
            <div className="hh-date">{!t ? 'Notifications' : [`${todos.length} chose${todos.length > 1 ? 's' : ''} à faire`, multi ? t.lieu : null].filter(Boolean).join(' · ')}</div>
            <h1 className="hh-h1">{!t ? <>Rien à faire, <em>profite</em></> : parti ? <>C’est <em>parti</em></> : <>{t.hero[0]}<em>{t.hero[1]}</em>{t.hero[2]}</>}</h1>
            <p className="hh-lead" role={e?.s === 'erreur' ? 'alert' : undefined}>{!t ? p.calme || c.calme || 'Je te préviens dès qu’il y a quelque chose.' : e && (parti || e.s === 'erreur') ? e.texte : t.phrase}</p>
            {t && <HeroActions t={t} />}
          </div>
        </section>

        {suite.length > 0 && (
          <section className="hh-c">
            <div className="hh-lab"><span>Ensuite</span></div>
            <div className="nt-l" style={{ marginTop: 8 }}>{suite.map(x => <Ligne key={x.key} t={x} multi={multi} />)}</div>
          </section>
        )}
        <section className={`hh-c${suite.length ? '' : ' w'}`}>
          <div className="hh-lab"><span>Ce qui s’est passé</span></div>
          {p.items.length === 0
            ? <p className="hh-note">Les nouvelles réservations, les contrats signés et les paiements reçus s’afficheront ici.</p>
            : <div className="nt-l" style={{ marginTop: 8 }}>{p.items.slice(0, voir).map(i => <FeedRow key={i.key} item={i} />)}</div>}
          {p.items.length > voir && <button type="button" className="nt-b" style={{ marginTop: 10 }} onClick={() => setVoir(v => v + 20)}>Voir plus</button>}
        </section>

        <section className={`hh-c${p.auto ? '' : ' w'}`} id="telephone" style={{ scrollMarginTop: 90 }}>
          <div className="hh-lab"><span>Sur ton téléphone</span></div>
          <PushSettings devices={p.appareils} publicKey={p.cle} />
          <Inter cle="tel_actions" init={p.reglages} titre="Ce qui demande une action" sous="Un message à envoyer, une demande reçue" />
          <Inter cle="tel_nouvelles" init={p.reglages} titre="Les bonnes nouvelles" sous="Réservation, contrat signé, paiement reçu" />
          <Inter cle="tel_resume" init={p.reglages} titre="Le reste, en un résumé le lundi" sous="Dates à retenir, plafonds, idées" />
          <p className="hh-note">Rien entre 21 h et 8 h, sauf une urgence.</p>
        </section>
        {p.auto && (
          <section className="hh-c">
            <div className="hh-lab"><span>Sans que tu aies à y penser</span></div>
            {p.auto.hote && <>
              <Inter cle="auto_arrivee" init={p.reglages} titre="Envoyer le message d’arrivée" sous="La veille à 10 h, si l’e-mail est connu et le message complet" />
              <Inter cle="auto_contrat" init={p.reglages} titre="Relancer un contrat pas signé" sous="Une fois, 3 jours après l’envoi" />
            </>}
            {p.auto.pro && <Inter cle="auto_devis" init={p.reglages} titre="Relancer un devis sans réponse" sous="Une fois, après 5 jours" />}
            <p className="hh-note">Éteint au départ. Une fois allumé, tu vois seulement « Envoyé ».{p.auto.hote ? ' Une caution ne part jamais toute seule.' : ''}</p>
          </section>
        )}
      </div>
    </div>
  )
}

function Inter({ cle, init, titre, sous }: { cle: ReglageCle; init: Reglages; titre: string; sous: string }) {
  const [on, setOn] = useState(init[cle])
  const [err, setErr] = useState(false)
  async function changer() {
    const v = !on
    setOn(v); setErr(false)
    const r = await enregistrerReglage(cle, v).catch(() => ({ ok: false }))
    if (!r.ok) { setOn(!v); setErr(true) }
  }
  return (
    <div className="nt-r">
      <span className="nt-tx" id={`n-${cle}`}>{titre}<small className={err ? 'err' : undefined}>{err ? 'Pas enregistré, réessaie.' : sous}</small></span>
      <button type="button" role="switch" aria-checked={on} aria-labelledby={`n-${cle}`} className="nt-sw" onClick={changer} />
    </div>
  )
}
