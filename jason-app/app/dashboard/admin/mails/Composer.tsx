'use client'

// Écriture d'un e-mail (nouveau, réponse, transfert) et affichage isolé du HTML reçu.
import { useTheme } from '@/components/ThemeProvider'
import { emailSimple } from '@/lib/mail/pure'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Lightning, Paperclip, PaperPlaneTilt, X } from '@phosphor-icons/react/dist/ssr'
import { humanSize, type MailAccountId } from '@/lib/mail/pure'
import { signatureHtml } from '@/lib/mail/signature'
import { s } from './mails-ui'

export interface SlotView { id: MailAccountId; email: string; label: string; color: string; secret: string; connected: boolean }
export type Modele = { id: string; titre: string; texte: string }

export interface Draft {
  mode: 'new' | 'reply' | 'forward'
  from: MailAccountId | ''
  to: string; cc: string; showCc: boolean
  subject: string; text: string
  /** Message précédent, ajouté sous le texte à l'envoi (jamais dans la zone de saisie) */
  quote: string | null; withQuote: boolean
  /** Signature ajoutée à l'envoi, montrée en aperçu sous le texte */
  withSig: boolean
  inReplyTo: string | null; references: string[]
  forward: string | null
  files: File[]
  suggested: boolean
  touched?: boolean
}

/** Corps HTML d'un e-mail, isolé dans un cadre sans script ni formulaire. */
export function MailHtml({ html, images }: { html: string; images: boolean }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [h, setH] = useState(80)
  // Mode sombre : un e-mail simple prend les couleurs de l'app, un e-mail mis en
  // page (fonds, tableaux) garde sa feuille blanche, sinon il devient illisible
  const { theme } = useTheme()
  const sombre = theme !== 'light', enSombre = sombre && emailSimple(html)
  const doc = useMemo(() => {
    const csp = `default-src 'none'; style-src 'unsafe-inline' https: http:; font-src https: data:; img-src data: ${images ? 'https: http:' : ''}`
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank"><style>body{margin:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#1a1a1a;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{max-width:100%}${enSombre ? 'body,body *{color:#DDE6E1!important}body a{color:#F5CB62!important}' : ''}</style></head><body>${html}</body></html>`
  }, [html, images, enSombre])
  const fit = () => { const d = ref.current?.contentDocument; if (d?.body) setH(Math.min(6000, Math.max(24, d.documentElement.scrollHeight + 8))) }
  return <iframe ref={ref} title="Contenu de l'e-mail" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" srcDoc={doc} onLoad={fit} style={{ width: '100%', height: h, border: 'none', display: 'block', background: enSombre ? 'transparent' : '#fff', ...(sombre && !enSombre ? { padding: 12, borderRadius: 12, boxSizing: 'content-box', width: 'calc(100% - 24px)' } : null) }} />
}

export function Composer({ d, setD, slots, modeles, sending, onSend, onFrom, onCancel, nom, conseil }: {
  d: Draft; setD: (f: (d: Draft | null) => Draft | null) => void; slots: SlotView[]; modeles: Modele[]
  sending: boolean; onSend: () => void; onFrom: (a: MailAccountId) => void; onCancel: () => void
  /** Prénom de la personne et conseil de la proposition (réponse à un pro) */
  nom?: string; conseil?: string | null
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const ta = useRef<HTMLTextAreaElement>(null)
  // Une réponse a déjà son adresse et son objet : une ligne suffit, « Modifier » ouvre le reste
  const [champs, setChamps] = useState(d.mode !== 'reply' || !d.to)
  const [voirSig, setVoirSig] = useState(d.mode === 'new')
  const set = (patch: Partial<Draft>) => setD(x => (x ? { ...x, ...patch } : x))
  const total = d.files.reduce((n, f) => n + f.size, 0)
  const de = slots.find(x => x.id === d.from)?.email ?? ''

  // La zone grandit avec le texte : un seul défilement, celui de la conversation
  useLayoutEffect(() => {
    const el = ta.current
    if (!el) return
    const boite = el.closest<HTMLElement>('[data-defile]'), y = boite?.scrollTop ?? 0
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
    if (boite) boite.scrollTop = y
  }, [d.text])
  useEffect(() => {
    if (!d.to) return
    const el = ta.current
    const n = d.suggested ? d.text.length : 0
    el?.focus({ preventScroll: true })
    if (!d.touched) { el?.setSelectionRange(n, n); set({ touched: true }) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const titre = d.mode === 'reply' ? `Ta réponse à ${nom ?? d.to}` : d.mode === 'forward' ? 'Transférer ce message' : 'Nouvel e-mail'
  return (
    <div style={d.mode === 'new' ? { ...s.reponse, marginTop: 0 } : s.reponse}>
      <div style={s.repTete}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <b style={{ display: 'block', fontSize: 15.5, color: 'var(--text)' }}>{titre}</b>
          {!champs && <span style={{ display: 'block', fontSize: 12.5, color: 'var(--text-3)', marginTop: 2, overflowWrap: 'anywhere' }}>De {de} à {d.to} <button type="button" onClick={() => { setChamps(true); set({ showCc: true }) }} style={{ ...s.link, fontSize: 12.5, marginLeft: 4 }}>Modifier</button></span>}
        </div>
        <button type="button" aria-label="Fermer sans envoyer" title="Fermer sans envoyer" onClick={onCancel} style={{ ...s.iconBtn, padding: 8 }}><X size={17} /></button>
      </div>
      {champs && <div style={{ borderTop: '1px solid var(--line-soft)' }}>
        <label style={s.field}><span style={s.fieldL}>De</span>
          <select value={d.from} onChange={e => onFrom(e.target.value as MailAccountId)} style={s.sel} aria-label="Adresse d'envoi">
            {slots.map(x => <option key={x.id} value={x.id}>{x.email}</option>)}
          </select>
        </label>
        <label style={s.field}><span style={s.fieldL}>À</span><input className="mails-in" value={d.to} onChange={e => set({ to: e.target.value })} placeholder="adresse@exemple.fr" style={s.fieldIn} />{!d.showCc && <button type="button" onClick={() => set({ showCc: true })} style={s.link}>Cc</button>}</label>
        {d.showCc && <label style={s.field}><span style={s.fieldL}>Cc</span><input className="mails-in" value={d.cc} onChange={e => set({ cc: e.target.value })} style={s.fieldIn} /></label>}
        <label style={s.field}><span style={s.fieldL}>Objet</span><input className="mails-in" value={d.subject} onChange={e => set({ subject: e.target.value })} style={s.fieldIn} /></label>
      </div>}
      {d.suggested && (
        <div style={{ display: 'flex', gap: 8, margin: champs ? '12px 16px 0' : '0 16px', padding: '9px 12px', borderRadius: 11, background: 'var(--accent-bg)', fontSize: 13, lineHeight: 1.45, color: 'var(--text-2)' }}>
          <Lightning size={15} weight="fill" color="var(--accent-text)" style={{ flexShrink: 0, marginTop: 2 }} />
          <span><b style={{ color: 'var(--text)' }}>Texte proposé.</b> À relire avant d&apos;envoyer.{conseil ? ` ${conseil.split('. ')[0].replace(/\.$/, '')}.` : ''}</span>
        </div>
      )}
      <textarea ref={ta} value={d.text} onChange={e => set({ text: e.target.value, suggested: false })} rows={d.mode === 'new' ? 9 : 4} placeholder="Écris ton message" style={s.ta} aria-label="Message"
        onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onSend() } }} />
      {d.withSig && voirSig && d.from && <div style={s.sig}><MailHtml html={signatureHtml(d.from, de)} images /></div>}
      {(d.files.length > 0 || d.forward) && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '0 16px 10px' }}>
          {d.forward && <span style={s.tg}>Pièces jointes du message transféré</span>}
          {d.files.map((f, i) => (
            <span key={`${f.name}-${i}`} style={s.tg}>{f.name} · {humanSize(f.size)}<button type="button" aria-label={`Retirer ${f.name}`} onClick={() => set({ files: d.files.filter((_, j) => j !== i) })} style={{ ...s.iconBtn, padding: 0, marginLeft: 4 }}><X size={11} /></button></span>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', padding: '0 16px 12px', fontSize: 12.5, color: 'var(--text-3)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <label style={coche}><input type="checkbox" checked={d.withSig} onChange={e => set({ withSig: e.target.checked })} />Ma signature</label>
          {d.withSig && <button type="button" onClick={() => setVoirSig(v => !v)} style={{ ...s.link, fontSize: 12.5 }}>{voirSig ? 'Cacher' : 'Voir'}</button>}
        </span>
        {d.quote && <label style={coche}><input type="checkbox" checked={d.withQuote} onChange={e => set({ withQuote: e.target.checked })} />{d.mode === 'forward' ? 'Le message transféré' : 'Son message en dessous'}</label>}
      </div>
      <div style={s.cb}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', minWidth: 0 }}>
          <input ref={fileRef} type="file" multiple hidden onChange={e => { const fs = Array.from(e.target.files ?? []); set({ files: [...d.files, ...fs] }); e.target.value = '' }} />
          <button type="button" onClick={() => fileRef.current?.click()} style={s.chip}><Paperclip size={14} /> Joindre</button>
          <select value="" onChange={e => { const m = modeles.find(x => x.id === e.target.value); if (m) set({ text: `${m.texte}${d.text.trim() ? `\n\n${d.text}` : ''}`, suggested: false }) }} style={{ ...s.chipSel, width: 104 }} aria-label="Modèles">
            <option value="">Modèles</option>
            {modeles.map(m => <option key={m.id} value={m.id}>{m.titre}</option>)}
          </select>
          {total > 20 * 1024 * 1024 && <span style={{ fontSize: 12, color: 'var(--ton-rouge)' }}>20 Mo au plus</span>}
        </div>
        <button type="button" onClick={onSend} disabled={sending} title="Ctrl + Entrée" style={{ ...s.btnP, opacity: sending ? 0.6 : 1 }}>{sending ? 'Envoi…' : <><PaperPlaneTilt size={16} weight="bold" />Envoyer</>}</button>
      </div>
    </div>
  )
}
const coche = { display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' } as const
