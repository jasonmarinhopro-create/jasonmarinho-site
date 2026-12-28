'use client'

// Panneau de la cloche (28/12/2026, maquette v2 validée par Jason) : d'abord
// ce qu'il y a à faire, avec le bouton qui le fait, puis ce qui s'est passé.
// État partagé avec la page et l'accueil : components/notifications/cloche.ts.
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { X, ArrowRight, BellRinging } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import FeedRow from '@/components/notifications/FeedRow'
import { Ligne, RienAFaire } from '@/components/notifications/AFaire'
import { NP_CSS, NT_CSS } from '@/components/notifications/notif-css'
import { charger, lus, nombre, restants, useCloche } from '@/components/notifications/cloche'
import { markAllNotificationsRead } from '@/lib/notifications/actions'
import { pushDeviceState, isIos, type PushDeviceState } from '@/lib/notifications/push-client'

// Les règles (arrivée demain, contrat à signer…) coûtent plusieurs requêtes :
// au plus une fois toutes les 15 min par onglet, en tâche de fond.
const RULES_THROTTLE_MS = 15 * 60 * 1000
const RULES_THROTTLE_KEY = 'notif-rules-last-run'
const PUSH_HIDE_KEY = 'notif-push-banner-hidden'
const MAX_TODOS = 6
const MAX_FEED = 3

export default function NotificationPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null)
  const c = useCloche()
  const [push, setPush] = useState<PushDeviceState | null>(null)
  const [pushHidden, setPushHidden] = useState(true)
  const close = useCallback(() => onClose(), [onClose])

  useEffect(() => {
    if (!open) return
    void charger()
    try { setPushHidden(localStorage.getItem(PUSH_HIDE_KEY) === '1') } catch { setPushHidden(false) }
    pushDeviceState().then(setPush).catch(() => {})
    let lastRun = 0
    try { lastRun = Number(sessionStorage.getItem(RULES_THROTTLE_KEY) ?? 0) } catch { /* navigation privée */ }
    if (Date.now() - lastRun < RULES_THROTTLE_MS) return
    try { sessionStorage.setItem(RULES_THROTTLE_KEY, String(Date.now())) } catch { /* navigation privée */ }
    fetch('/api/notifications/run-rules', { method: 'POST' })
      .then(r => r.ok ? r.json() : null)
      .then(res => { if (res?.total > 0) void charger(true) })
      .catch(() => null)
  }, [open])

  // À la fermeture, ce qui était affiché n'est plus « nouveau »
  const feedRef = useRef(c.feed)
  feedRef.current = c.feed
  useEffect(() => {
    if (!open) return
    return () => {
      const nouveaux = feedRef.current.filter(i => !i.read)
      if (!nouveaux.length) return
      lus(new Set(nouveaux.map(i => i.key)))
      markAllNotificationsRead().catch(() => undefined)
    }
  }, [open])

  // Fermeture : clic extérieur, Échap
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      // Un bouton qui vient de disparaître (« Annuler ») n'est plus dans la page
      if (t.isConnected && panelRef.current && !panelRef.current.contains(t) && !t.closest?.('[data-notif-bell]')) close()
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open, close])

  if (!open) return null

  const todos = c.todos ? restants(c, c.todos) : null
  const n = nombre(c)
  const multi = new Set((todos ?? []).map(t => t.lieu).filter(Boolean)).size > 1
  const showPush = !pushHidden && (push === 'off' || push === 'ios-install')
  const phone = typeof navigator !== 'undefined' && (isIos() || /Android/i.test(navigator.userAgent))

  return (
    <div ref={panelRef} role="dialog" aria-label="Notifications" className="np">
      <InlineStyle css={NT_CSS + NP_CSS} />
      <div className="np-h">
        <b>{!todos ? 'Notifications' : n > 0 ? `${n} chose${n > 1 ? 's' : ''} à faire` : todos.length ? 'C’est parti' : 'Tout est à jour'}</b>
        <button type="button" onClick={close} className="np-x" aria-label="Fermer"><X size={15} weight="bold" /></button>
      </div>
      <div className="np-b">
        {!todos ? <div aria-label="Chargement">{[0, 1, 2].map(i => <div key={i} className="np-sk" />)}</div>
          : todos.length === 0 ? <RienAFaire texte={c.calme || 'Je te préviens dès qu’il y a quelque chose.'} />
          : (
            <div className="nt-l">
              {todos.slice(0, MAX_TODOS).map(t => <Ligne key={t.key} t={t} multi={multi} onQuitter={close} />)}
              {todos.length > MAX_TODOS && <div className="nt-w"><Link href="/dashboard/notifications" className="nt-r" onClick={close}><span className="nt-tx">Et {todos.length - MAX_TODOS} autre{todos.length - MAX_TODOS > 1 ? 's' : ''} chose{todos.length - MAX_TODOS > 1 ? 's' : ''} à faire</span><ArrowRight size={14} weight="bold" /></Link></div>}
            </div>
          )}
        {showPush && (
          <div className="np-p">
            <BellRinging size={18} weight="bold" color="var(--accent-text)" style={{ flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0 }}>{push === 'ios-install' ? 'Installe l’app pour être prévenu sur ton iPhone.' : `Sois prévenu sur ${phone ? 'ton téléphone' : 'cet appareil'}, même app fermée.`} <Link href="/dashboard/notifications#telephone" onClick={close}>{push === 'ios-install' ? 'Voir comment' : 'Activer'}</Link></span>
            <button type="button" className="np-x" style={{ width: 28, height: 28, background: 'transparent' }} aria-label="Masquer" onClick={() => { setPushHidden(true); try { localStorage.setItem(PUSH_HIDE_KEY, '1') } catch { /* navigation privée */ } }}><X size={12} weight="bold" /></button>
          </div>
        )}
        {c.feed.length > 0 && (
          <div className="np-q">
            <div className="np-lab">Ce qui s’est passé</div>
            <div className="nt-l">{c.feed.slice(0, MAX_FEED).map(i => <FeedRow key={i.key} item={i} onOpen={close} />)}</div>
          </div>
        )}
      </div>
      <div className="np-f">
        <Link href="/dashboard/notifications" onClick={close}>Tout voir <ArrowRight size={13} weight="bold" /></Link>
        <Link href="/dashboard/notifications#telephone" onClick={close} style={{ color: 'var(--text-2)' }}>Réglages</Link>
      </div>
    </div>
  )
}
