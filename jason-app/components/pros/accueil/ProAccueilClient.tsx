'use client'

// Parties vivantes de l'Accueil des pros : vues jour par jour avec infobulle,
// et lien de la fiche à copier ou envoyer.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import dynamic from 'next/dynamic'
import { Copy, Check, WhatsappLogo, EnvelopeSimple, QrCode, Code, ArrowUpRight, Plus, PencilSimple } from '@phosphor-icons/react/dist/ssr'

import type { BadgeMetier } from '@/lib/pros/badge'

const BadgeDialog = dynamic(() => import('./BadgeDialog'), { ssr: false })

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
export function FicheLink({ url, badge }: { url: string; badge: { metier: BadgeMetier; nom: string; site: string | null } | null }) {
  const [copied, setCopied] = useState(false)
  const [qr, setQr] = useState(false)
  const [bdg, setBdg] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const code = useRef<{ download: (o: { name: string; extension: 'png' }) => Promise<void> } | null>(null)
  const msg = `Voici ma fiche : ${url}`
  // « Mets le badge sur ton site » (carte des premières demandes) mène à #badge
  useEffect(() => {
    const lire = () => { if (window.location.hash === '#badge') setBdg(true) }
    lire()
    window.addEventListener('hashchange', lire)
    return () => window.removeEventListener('hashchange', lire)
  }, [])
  const fermerBadge = useCallback(() => {
    setBdg(false)
    if (window.location.hash === '#badge') history.replaceState(history.state, '', window.location.pathname + window.location.search)
  }, [])
  useEffect(() => {
    if (!qr) return
    let off = false
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setQr(false) }
    window.addEventListener('keydown', esc)
    import('qr-code-styling').then(({ default: QRCodeStyling }) => {
      if (off || !box.current) return
      const q = new QRCodeStyling({ width: 600, height: 600, data: url, margin: 8, dotsOptions: { color: '#003329', type: 'rounded' }, cornersSquareOptions: { color: '#003329' }, qrOptions: { errorCorrectionLevel: 'M' } })
      box.current.innerHTML = ''
      q.append(box.current)
      code.current = q
    })
    return () => { off = true; window.removeEventListener('keydown', esc) }
  }, [qr, url])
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
        <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer"><WhatsappLogo size={18} weight="bold" /> WhatsApp</a>
        <a href={`mailto:?subject=${encodeURIComponent('Ma fiche')}&body=${encodeURIComponent(msg)}`}><EnvelopeSimple size={18} weight="bold" /> E-mail</a>
        <button type="button" onClick={() => setQr(true)}><QrCode size={18} weight="bold" /> QR code</button>
        {badge && <button type="button" onClick={() => setBdg(true)}><Code size={18} weight="bold" /> Badge pour ton site</button>}
      </div>
      {bdg && badge && <BadgeDialog metier={badge.metier} ficheUrl={url} nom={badge.nom} site={badge.site} onClose={fermerBadge} />}
      {qr && createPortal(
        <div className="hh-modal" onClick={() => setQr(false)}>
          <div className="pa-qrbox" role="dialog" aria-modal="true" aria-label="QR code de ma fiche" onClick={e => e.stopPropagation()}>
            <h3>Mon QR code</h3>
            <div ref={box} className="pa-qrimg" />
            <p className="hh-small">Scanné avec un téléphone, il ouvre ta fiche.</p>
            <div className="hh-actions">
              <button type="button" className="hh-cta g" autoFocus onClick={() => code.current?.download({ name: 'qr-ma-fiche', extension: 'png' })}>Télécharger</button>
              <button type="button" className="hh-cta l" onClick={() => setQr(false)}>Fermer</button>
            </div>
          </div>
        </div>,
        document.body
      )}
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
          <div className="hh-tabs" style={{ marginTop: 12 }}>
            {templates.map((x, i) => <button key={x.key} type="button" aria-pressed={i === sel} className={i === sel ? 'on' : undefined} onClick={() => setSel(i)}>{x.title}</button>)}
          </div>
          <div className="hh-compose">
            <div className="hh-who"><span className="hh-av">{author.charAt(0).toUpperCase()}</span><div><b>{author}</b><small>Ton message, prêt à coller</small></div></div>
            {editing
              ? <textarea className="hh-area" style={{ marginTop: 10 }} rows={9} autoFocus value={text} onChange={e => setDrafts(d => ({ ...d, [t.key]: e.target.value }))} aria-label="Ton message" />
              : <button type="button" className="hh-fb" onClick={() => setEditing(true)} aria-label="Modifier le message"><span>{text}</span></button>}
            {ficheUrl && (
              <a className="hh-preview" href={ficheUrl} target="_blank" rel="noopener noreferrer">
                <i>{photo && <img src={photo} alt="" onError={e => { e.currentTarget.style.display = 'none' }} />}</i>
                <span><b>{ficheTitle}</b>guidhote.fr</span>
              </a>
            )}
          </div>
          {text.includes('[') && <p className="hh-small">Remplace les passages entre crochets avant de publier.</p>}
          <div className="hh-actions">
            <button type="button" className="hh-cta g" onClick={async () => { if (await copyText(text)) { setCopied(true); setTimeout(() => setCopied(false), 2500) } }}>
              {copied ? <Check size={14} weight="bold" /> : <Copy size={14} weight="bold" />}{copied ? 'Copié' : 'Copier le message'}
            </button>
            <button type="button" className="hh-cta l" onClick={() => setEditing(v => !v)}><PencilSimple size={14} weight="bold" /> {editing ? 'Terminer' : 'Modifier'}</button>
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
