'use client'

// Parties vivantes de l'Accueil des pros : vues jour par jour avec infobulle,
// et lien de la fiche à copier ou envoyer.
import { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { Copy, Check, WhatsappLogo, EnvelopeSimple, QrCode, Code, ArrowsClockwise, ArrowUpRight, Plus, PencilSimple } from '@phosphor-icons/react/dist/ssr'

import type { BadgeMetier } from '@/lib/pros/badge'

const BadgeDialog = dynamic(() => import('./BadgeDialog'), { ssr: false })
const QrDialog = dynamic(() => import('./QrDialog'), { ssr: false })
const WhatsappDialog = dynamic(() => import('./MessageDialog').then(m => m.WhatsappDialog), { ssr: false })
const EmailDialog = dynamic(() => import('./MessageDialog').then(m => m.EmailDialog), { ssr: false })

/** Ce qu'il faut pour présenter la fiche dans les fenêtres de partage */
export interface PartagePro { metier: BadgeMetier; url: string; nom: string; ville: string | null; photo: string | null }
type Fenetre = 'whatsapp' | 'email' | 'qr' | 'badge'
const FENETRES: Fenetre[] = ['whatsapp', 'email', 'qr', 'badge']

export function ViewsColumns({ days }: { days: Array<{ day: string; views: number }> }) {
  const [on, setOn] = useState<number | null>(null)
  const max = Math.max(1, ...days.map(d => d.views))
  const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' })
  return (
    <div className="hh-cols" onMouseLeave={() => setOn(null)}>
      {days.map((d, i) => (
        <button key={d.day} type="button" className={`hh-col${on === i ? ' on' : ''}`}
          onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(c => (c === i ? null : c))} onClick={() => setOn(i)}
          aria-label={`${fmt(d.day, { weekday: 'long', day: 'numeric', month: 'long' })} : ${d.views} vue${d.views > 1 ? 's' : ''}`}>
          <b className={i === days.length - 1 ? 'cur' : undefined} style={{ height: `${Math.max(d.views ? 6 : 2, (d.views / max) * 100)}%`, animationDelay: `${0.4 + i * 0.03}s` }} />
          <span>{fmt(d.day, { weekday: 'narrow' })}</span>
          {on === i && (
            <span className={`hh-ctip${i >= days.length / 2 ? ' r' : ''}`} role="status">
              <strong>{fmt(d.day, { weekday: 'long', day: 'numeric', month: 'short' })}</strong>
              <span>{d.views} vue{d.views > 1 ? 's' : ''}</span>
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true } catch { return false }
}

/** Lien de la fiche publique dans le bandeau de l'accueil (déplacé de Ma fiche) */
export function FicheLink({ pro, badge }: { pro: PartagePro; badge: { site: string | null } | null }) {
  const { url } = pro
  const [copied, setCopied] = useState(false)
  const [ouverte, setOuverte] = useState<Fenetre | null>(null)
  // Les cartes de l'accueil ouvrent une fenêtre par l'adresse : #whatsapp, #badge…
  useEffect(() => {
    const lire = () => {
      const h = window.location.hash.slice(1) as Fenetre
      if (FENETRES.includes(h)) setOuverte(h)
    }
    lire()
    window.addEventListener('hashchange', lire)
    return () => window.removeEventListener('hashchange', lire)
  }, [])
  const fermer = useCallback(() => {
    setOuverte(null)
    if (FENETRES.includes(window.location.hash.slice(1) as Fenetre)) history.replaceState(history.state, '', window.location.pathname + window.location.search)
  }, [])
  return (
    <div className="pa-link" id="partager">
      <div className="pa-link-top"><span>Ta fiche publique</span><a href={url} target="_blank" rel="noopener noreferrer">Voir <ArrowUpRight size={12} weight="bold" /></a></div>
      <div className="pa-url">
        <span>{url.replace(/^https:\/\//, '')}</span>
        <button type="button" onClick={async () => { if (await copyText(url)) { setCopied(true); setTimeout(() => setCopied(false), 2500) } }}>
          {copied ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />}{copied ? 'Copié' : 'Copier'}
        </button>
      </div>
      <div className="pa-minis">
        <button type="button" onClick={() => setOuverte('whatsapp')}><WhatsappLogo size={18} weight="bold" /> WhatsApp</button>
        <button type="button" onClick={() => setOuverte('email')}><EnvelopeSimple size={18} weight="bold" /> E-mail</button>
        <button type="button" onClick={() => setOuverte('qr')}><QrCode size={18} weight="bold" /> QR code</button>
        {badge && <button type="button" onClick={() => setOuverte('badge')}><Code size={18} weight="bold" /> Badge pour ton site</button>}
      </div>
      {ouverte === 'whatsapp' && <WhatsappDialog pro={pro} onClose={fermer} />}
      {ouverte === 'email' && <EmailDialog pro={pro} onClose={fermer} />}
      {ouverte === 'qr' && <QrDialog pro={pro} onClose={fermer} />}
      {ouverte === 'badge' && badge && <BadgeDialog metier={pro.metier} ficheUrl={url} nom={pro.nom} site={badge.site} onClose={fermer} />}
    </div>
  )
}

/** Message prêt à publier dans les groupes, présenté comme une publication */
export function ClientComposer({ templates, author, ficheUrl, ficheTitle, photo, groups, startEmpty }: {
  templates: Array<{ key: string; title: string; text: string }>
  author: string; ficheUrl: string | null; ficheTitle: string; photo: string | null
  groups: Array<{ name: string; url: string }>; startEmpty: boolean
}) {
  const [started, setStarted] = useState(!startEmpty)
  const [sel, setSel] = useState(0)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [editing, setEditing] = useState(false)
  const [copied, setCopied] = useState(false)
  const t = templates[sel]
  const text = drafts[t.key] ?? t.text
  return (
    <>
      {!started ? (
        <>
          <div className="hh-compose" aria-hidden><div className="hh-who"><span className="hh-av">{author.charAt(0).toUpperCase()}</span><div><b>{author}</b><small>Ta future publication</small></div></div><div className="hh-fb ghost"><i /><i /><i /></div></div>
          <div className="hh-actions"><button type="button" className="hh-cta g" onClick={() => setStarted(true)}><Plus size={14} weight="bold" /> Créer mon message Facebook</button></div>
        </>
      ) : (
        <>
          <div className="hh-compose">
            <div className="hh-who"><span className="hh-av">{author.charAt(0).toUpperCase()}</span><div style={{ flex: 1, minWidth: 0 }}><b>{t.title}</b><small>Message {sel + 1} sur {templates.length}</small></div>
              {templates.length > 1 && <button type="button" data-apercu-ok className="hh-autre" onClick={() => { setSel((sel + 1) % templates.length); setEditing(false) }}><ArrowsClockwise size={15} weight="bold" /> Un autre</button>}</div>
            {editing
              ? <textarea className="hh-area" style={{ marginTop: 10 }} rows={9} autoFocus value={text} onChange={e => setDrafts(d => ({ ...d, [t.key]: e.target.value }))} aria-label="Ton message" />
              : <button type="button" data-apercu-ok className="hh-fb" onClick={() => setEditing(true)} aria-label="Modifier le message"><span>{text}</span></button>}
            {ficheUrl && (
              <a className="hh-preview" href={ficheUrl} target="_blank" rel="noopener noreferrer">
                <i>{photo && <img src={photo} alt="" onError={e => { e.currentTarget.style.display = 'none' }} />}</i>
                <span><b>{ficheTitle}</b>guidhote.fr</span>
              </a>
            )}
          </div>
          {text.includes('[') && <p className="hh-small">Remplace les passages entre crochets avant de publier.</p>}
          <div className="hh-actions">
            <button type="button" data-apercu-ok className="hh-cta g" onClick={async () => { if (await copyText(text)) { setCopied(true); setTimeout(() => setCopied(false), 2500) } }}>
              {copied ? <Check size={14} weight="bold" /> : <Copy size={14} weight="bold" />}{copied ? 'Copié' : 'Copier le message'}
            </button>
            <button type="button" data-apercu-ok className="hh-crayon" onClick={() => setEditing(v => !v)} aria-label={editing ? 'Terminer' : 'Modifier le message'} title={editing ? 'Terminer' : 'Modifier'}>{editing ? <Check size={18} weight="bold" /> : <PencilSimple size={18} weight="bold" />}</button>
          </div>
        </>
      )}
      {groups.length > 0 && (
        <div className="hh-groups">
          <span>Puis colle-le dans :</span>
          {groups.map(g => <a key={g.url} href={g.url} target="_blank" rel="noopener noreferrer">{g.name} <ArrowUpRight size={12} weight="bold" /></a>)}
        </div>
      )}
    </>
  )
}
