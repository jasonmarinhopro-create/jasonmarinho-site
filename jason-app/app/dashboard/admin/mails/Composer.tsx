'use client'

// Écriture d'un e-mail (nouveau, réponse, transfert) et affichage isolé du HTML reçu.
import { useTheme } from '@/components/ThemeProvider'
import { emailSimple } from '@/lib/mail/pure'
import { useMemo, useRef, useState } from 'react'
import { Paperclip, PaperPlaneTilt, X } from '@phosphor-icons/react/dist/ssr'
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
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank"><style>body{margin:0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1a1a1a;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{max-width:100%}${enSombre ? 'body,body *{color:#DDE6E1!important}body a{color:#F5CB62!important}' : ''}</style></head><body>${html}</body></html>`
  }, [html, images, enSombre])
  const fit = () => { const d = ref.current?.contentDocument; if (d?.body) setH(Math.min(6000, Math.max(24, d.documentElement.scrollHeight + 8))) }
  return <iframe ref={ref} title="Contenu de l'e-mail" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" srcDoc={doc} onLoad={fit} style={{ width: '100%', height: h, border: 'none', display: 'block', background: enSombre ? 'transparent' : '#fff', ...(sombre && !enSombre ? { padding: 12, borderRadius: 12, boxSizing: 'content-box', width: 'calc(100% - 24px)' } : null) }} />
}

export function Composer({ d, setD, slots, modeles, sending, onSend, onFrom, onCancel }: {
  d: Draft; setD: (f: (d: Draft | null) => Draft | null) => void; slots: SlotView[]; modeles: Modele[]
  sending: boolean; onSend: () => void; onFrom: (a: MailAccountId) => void; onCancel: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<Draft>) => setD(x => (x ? { ...x, ...patch } : x))
  const total = d.files.reduce((n, f) => n + f.size, 0)
  return (
    <div>
      <div style={s.from}>
        <span>De</span>
        <select value={d.from} onChange={e => onFrom(e.target.value as MailAccountId)} style={s.sel} aria-label="Adresse d'envoi">
          {slots.map(x => <option key={x.id} value={x.id}>{x.email}</option>)}
        </select>
        <button type="button" aria-label="Fermer" onClick={onCancel} style={{ ...s.iconBtn, marginLeft: 'auto' }}><X size={15} /></button>
      </div>
      <label style={s.field}><span style={s.fieldL}>À</span><input value={d.to} onChange={e => set({ to: e.target.value })} placeholder="adresse@exemple.fr" style={s.fieldIn} />{!d.showCc && <button type="button" onClick={() => set({ showCc: true })} style={s.link}>{d.mode === 'reply' ? 'Cc, objet' : 'Cc'}</button>}</label>
      {d.showCc && <label style={s.field}><span style={s.fieldL}>Cc</span><input value={d.cc} onChange={e => set({ cc: e.target.value })} style={s.fieldIn} /></label>}
      {(d.mode !== 'reply' || d.showCc) && <label style={s.field}><span style={s.fieldL}>Objet</span><input value={d.subject} onChange={e => set({ subject: e.target.value })} style={s.fieldIn} /></label>}
      {d.suggested && <div style={s.sugg}>Texte proposé, à relire avant d&apos;envoyer.</div>}
      <textarea value={d.text} onChange={e => set({ text: e.target.value, suggested: false })} rows={d.quote ? 7 : 12} autoFocus={!!d.to} style={{ ...s.ta, resize: 'none', maxHeight: '34vh' }} aria-label="Message"
        onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onSend() } }}
        onFocus={e => { if (!d.touched) { e.target.setSelectionRange(d.suggested ? e.target.value.length : 0, d.suggested ? e.target.value.length : 0); e.target.scrollTop = 0; set({ touched: true }) } }} />
      {d.withSig && d.from && (
        <div style={s.sig}>
          <MailHtml html={signatureHtml(d.from, slots.find(x => x.id === d.from)?.email ?? '')} images />
        </div>
      )}
      {d.quote && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px 10px', fontSize: 12.5, color: 'var(--text-3)', cursor: 'pointer' }}>
          <input type="checkbox" checked={d.withQuote} onChange={e => set({ withQuote: e.target.checked })} />{d.mode === 'forward' ? 'Joindre le message transféré' : 'Joindre le message précédent sous ma réponse'}
        </label>
      )}
      {(d.files.length > 0 || d.forward) && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '0 14px 10px' }}>
          {d.forward && <span style={s.tg}>Pièces jointes du message transféré</span>}
          {d.files.map((f, i) => (
            <span key={`${f.name}-${i}`} style={s.tg}>{f.name} · {humanSize(f.size)}<button type="button" aria-label={`Retirer ${f.name}`} onClick={() => set({ files: d.files.filter((_, j) => j !== i) })} style={{ ...s.iconBtn, padding: 0, marginLeft: 4 }}><X size={11} /></button></span>
          ))}
        </div>
      )}
      <div style={s.cb}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input ref={fileRef} type="file" multiple hidden onChange={e => { const fs = Array.from(e.target.files ?? []); set({ files: [...d.files, ...fs] }); e.target.value = '' }} />
          <button type="button" onClick={() => fileRef.current?.click()} style={s.chip}><Paperclip size={14} /> Joindre un fichier</button>
          <select value="" onChange={e => { const m = modeles.find(x => x.id === e.target.value); if (m) set({ text: `${m.texte}${d.text.trim() ? `\n\n${d.text}` : ''}`, suggested: false }) }} style={s.chipSel} aria-label="Modèles">
            <option value="">Modèles</option>
            {modeles.map(m => <option key={m.id} value={m.id}>{m.titre}</option>)}
          </select>
          <button type="button" aria-pressed={d.withSig} onClick={() => set({ withSig: !d.withSig })} style={d.withSig ? s.chipOn : s.chip}>Signature</button>
          {total > 20 * 1024 * 1024 && <span style={{ fontSize: 12, color: 'var(--ton-rouge)' }}>20 Mo au plus</span>}
        </div>
        <button type="button" onClick={onSend} disabled={sending} title="Ctrl + Entrée" style={{ ...s.btnP, opacity: sending ? 0.6 : 1 }}>{sending ? 'Envoi…' : <><PaperPlaneTilt size={16} weight="bold" />Envoyer</>}</button>
      </div>
    </div>
  )
}
