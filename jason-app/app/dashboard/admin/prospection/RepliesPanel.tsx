'use client'

// Réponses à traiter (22/12/2026, Jason : « les photographes qui m'ont répondu,
// c'est toujours délicat : savoir quel a été le message et ce que tu me proposes
// comme relance »). Une carte par pro qui a répondu sans aller plus loin
// (A répondu, Intéressé) : ce qu'il a reçu, sa réponse, une relance proposée
// (lib/outreach/relance.ts) à relire puis envoyer depuis Gmail, et la suite en
// un clic. Rien ne part tout seul d'ici.

import { useEffect, useMemo, useState } from 'react'
import { CaretDown, CaretRight, Copy, EnvelopeSimple, MagnifyingGlass, Phone, Globe, Check } from '@phosphor-icons/react/dist/ssr'
import { CalendarInput } from '@/components/ui/CalendarInput'
import RelativeTime from '@/components/ui/RelativeTime'
import { proposerRelance, lienGmail, rechercheGmail, SENS_LABEL } from '@/lib/outreach/relance'
import type { Audience, Stage } from '@/lib/outreach/engine'
import { changeStage, contactHistory, sentEmailPreview, updateContactMeta } from './actions'
import { displayName, type ContactRow } from './shared'

const AMB = '#8A5A12'
const days = (iso: string | null) => iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000) : null

export default function RepliesPanel({ audience, contacts, openFirst }: { audience: Audience; contacts: ContactRow[]; openFirst?: boolean }) {
  const list = useMemo(() => contacts
    .filter(c => c.audience === audience && (c.stage === 'a_repondu' || c.stage === 'interesse'))
    .sort((a, b) => (b.replied_at ?? '').localeCompare(a.replied_at ?? '')), [contacts, audience])
  const [open, setOpen] = useState<string | null>(null)
  const [done, setDone] = useState<Set<string>>(new Set())
  useEffect(() => { if (openFirst && list[0]) setOpen(list[0].id) }, [openFirst, list])

  if (!list.length) return null
  const shown = list.filter(c => !done.has(c.id))
  return (
    <section className="jm-block" id="reponses" style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text)', fontFamily: 'inherit' }}>Réponses à traiter · {shown.length}</h2>
        <span style={{ fontSize: 12, color: 'var(--text-3)' }}>de la plus récente à la plus ancienne · rien ne part sans toi</span>
      </div>
      {!shown.length && <p style={{ margin: 0, fontSize: 13, color: 'var(--text-3)' }}>Tout est traité pour ce métier.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {shown.map(c => <ReplyCard key={c.id} c={c} open={open === c.id} onToggle={() => setOpen(open === c.id ? null : c.id)} onDone={() => { setDone(d => new Set(d).add(c.id)); setOpen(null) }} />)}
      </div>
    </section>
  )
}

function ReplyCard({ c, open, onToggle, onDone }: { c: ContactRow; open: boolean; onToggle: () => void; onDone: () => void }) {
  const [hist, setHist] = useState<{ id: string; subject: string; sent_at: string } | null | undefined>(undefined)
  const [mail, setMail] = useState<string | null>(null)
  const [draft, setDraft] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [rappel, setRappel] = useState('')
  const [note, setNote] = useState(c.next_action ?? '')
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok?: string; err?: string } | null>(null)

  useEffect(() => {
    if (!open || hist !== undefined) return
    contactHistory(c.id).then(r => {
      const sends = r.ok ? (r.data?.sends ?? []).filter(s => s.status === 'envoye') : []
      const before = sends.find(s => !c.replied_at || s.sent_at <= c.replied_at) ?? sends[0] ?? null
      setHist(before ? { id: before.id, subject: before.subject, sent_at: before.sent_at } : null)
    })
  }, [open, hist, c.id, c.replied_at])

  const reco = proposerRelance({ prenom: c.prenom, audience: c.audience, ville: c.ville, texteReponse: c.reply_excerpt ?? null, objet: c.reply_subject ?? hist?.subject ?? null, joursDepuisReponse: days(c.replied_at) })
  const texte = draft ?? reco.texte
  const wait = days(c.replied_at)

  async function showMail() {
    if (!hist || mail) { setMail(null); return }
    const r = await sentEmailPreview(hist.id)
    setMail(r.ok ? r.data!.text : `Aperçu indisponible : ${r.error}`)
  }
  async function move(stage: Stage, label: string) {
    setBusy(stage); setMsg(null)
    const r = await changeStage([c.id], stage)
    setBusy(null)
    if (!r.ok) return setMsg({ err: r.error })
    const started = r.data?.started ?? []
    setMsg({ ok: `Passé en « ${label} »${started.length ? `, séquence ${started.map(x => `« ${x} »`).join(', ')} lancée` : ''}.` })
    setTimeout(onDone, 1800)
  }
  async function saveRappel() {
    if (!rappel) return setMsg({ err: 'Choisis une date de rappel.' })
    setBusy('rappel'); setMsg(null)
    const r = await updateContactMeta(c.id, { tags: c.tags ?? [], next_action: note.trim() || 'Relancer', next_action_on: rappel })
    setBusy(null)
    setMsg(r.ok ? { ok: 'Rappel enregistré : il apparaîtra dans Contacts à la date choisie.' } : { err: r.error })
  }

  return (
    <div style={{ borderRadius: 14, background: 'var(--tile-bg)', minWidth: 0, overflow: 'hidden' }}>
      <button type="button" onClick={onToggle} aria-expanded={open} style={s.head}>
        {open ? <CaretDown size={14} weight="bold" /> : <CaretRight size={14} weight="bold" />}
        <span style={{ flex: '1 1 auto', minWidth: 0, textAlign: 'left' }}>
          <strong style={{ fontSize: 14, color: 'var(--text)' }}>{displayName(c)}</strong>
          <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>{c.ville ? ` · ${c.ville}` : ''}{c.stage === 'interesse' ? ' · Intéressé' : ''}</span>
          <span style={s.snippet}>{c.reply_excerpt ? c.reply_excerpt.replace(/\s+/g, ' ').slice(0, 140) : 'Texte de la réponse pas encore relu'}</span>
        </span>
        <span style={{ ...s.pill, ...(reco.sens === 'non' ? {} : reco.sens === 'inconnu' ? {} : { color: 'var(--accent-text)', background: 'var(--accent-bg)' }) }}>{SENS_LABEL[reco.sens]}</span>
        <span style={{ fontSize: 12, color: wait !== null && wait > 3 ? AMB : 'var(--text-3)', whiteSpace: 'nowrap', fontWeight: wait !== null && wait > 3 ? 700 : 400 }}>
          {c.replied_at ? <RelativeTime iso={c.replied_at} /> : ''}
        </span>
      </button>

      {open && (
        <div className="rp-body">
          <div style={s.col}>
            <div>
              <div style={s.k}>Ce qu&apos;il a reçu</div>
              {hist === undefined ? <p style={s.p}>Chargement…</p> : !hist ? <p style={s.p}>Aucun e-mail retrouvé.</p> : (
                <p style={s.p}><strong style={{ color: 'var(--text)' }}>{hist.subject}</strong><br />
                  envoyé le {new Date(hist.sent_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })} ·{' '}
                  <button type="button" onClick={showMail} style={s.link}>{mail ? 'Masquer' : 'Voir l’e-mail'}</button></p>
              )}
              {mail && <pre style={s.mail}>{mail}</pre>}
            </div>
            <div>
              <div style={s.k}>Sa réponse</div>
              {c.reply_excerpt ? <pre style={{ ...s.mail, background: 'var(--panel-bg)' }}>{c.reply_excerpt}</pre>
                : <p style={s.p}>Le texte n&apos;a pas encore été relu par l&apos;app (il le sera au prochain passage de la boîte). Ouvre l&apos;échange dans Gmail.</p>}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {c.email && <a href={rechercheGmail(c.email)} target="_blank" rel="noopener noreferrer" style={s.ghost}><MagnifyingGlass size={13} weight="bold" /> Ouvrir dans Gmail</a>}
                {c.telephone && <a href={`tel:${c.telephone.replace(/\s+/g, '')}`} style={s.ghost}><Phone size={13} weight="bold" /> {c.telephone}</a>}
                {c.site_web && <a href={c.site_web.startsWith('http') ? c.site_web : `https://${c.site_web}`} target="_blank" rel="noopener noreferrer" style={s.ghost}><Globe size={13} weight="bold" /> Son site</a>}
              </div>
            </div>
          </div>

          <div style={s.col}>
            <div>
              <div style={s.k}>Relance proposée</div>
              <p style={{ ...s.p, color: AMB, marginBottom: 6 }}>{reco.conseil}</p>
              <p style={{ ...s.p, marginBottom: 6 }}>Objet : <strong style={{ color: 'var(--text)' }}>{reco.objet}</strong></p>
              <textarea value={texte} onChange={e => setDraft(e.target.value)} rows={11} aria-label="Texte de la relance" style={s.area} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {c.email && <a href={lienGmail(c.email, reco.objet, texte)} target="_blank" rel="noopener noreferrer" style={s.btn}><EnvelopeSimple size={14} weight="fill" /> Écrire dans Gmail</a>}
                <button type="button" onClick={() => { navigator.clipboard?.writeText(texte).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800) }) }} style={s.ghost}>{copied ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />} {copied ? 'Copié' : 'Copier'}</button>
              </div>
            </div>
            <div>
              <div style={s.k}>Après ton échange</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {c.stage !== 'interesse' && <button type="button" disabled={!!busy} onClick={() => move('interesse', 'Intéressé')} style={s.ghost}>Intéressé</button>}
                <button type="button" disabled={!!busy} onClick={() => move('inscrit', 'Inscrit')} style={s.ghost}>Fiche créée</button>
                <button type="button" disabled={!!busy} onClick={() => move('pas_interesse', 'Pas intéressé')} style={s.ghost}>Pas intéressé</button>
                <button type="button" disabled={!!busy} onClick={() => move('desinscrit', 'Désinscrit')} style={s.ghost}>Ne plus écrire</button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, alignItems: 'center' }}>
                <input value={note} onChange={e => setNote(e.target.value)} placeholder="Note du rappel (ex. rappeler après les fêtes)" aria-label="Note du rappel" style={{ ...s.input, flex: '1 1 200px' }} />
                <div style={{ flex: '0 0 170px' }}><CalendarInput value={rappel} onChange={setRappel} placeholder="Date du rappel" ariaLabel="Date du rappel" /></div>
                <button type="button" disabled={!!busy} onClick={saveRappel} style={s.ghost}>Noter le rappel</button>
              </div>
              {msg && <p style={{ ...s.p, marginTop: 8, color: msg.err ? 'var(--danger)' : 'var(--accent-text)' }}>{msg.err ?? msg.ok}</p>}
            </div>
          </div>
        </div>
      )}
      <style>{'.rp-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:16px;padding:4px 16px 16px}@media (max-width:900px){.rp-body{grid-template-columns:minmax(0,1fr)}}'}</style>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  head: { display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '12px 16px', border: 0, background: 'transparent', cursor: 'pointer', font: 'inherit', color: 'var(--text-2)', textAlign: 'left' },
  snippet: { display: 'block', fontSize: 12.5, color: 'var(--text-2)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  pill: { fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'var(--panel-bg)', color: 'var(--text-2)', whiteSpace: 'nowrap' },
  col: { display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 },
  k: { fontSize: 11.5, fontWeight: 800, letterSpacing: 0.5, textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 6 },
  p: { margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--text-2)' },
  mail: { margin: '8px 0 0', padding: '10px 12px', borderRadius: 10, background: 'var(--panel-bg)', fontFamily: 'inherit', fontSize: 12.5, lineHeight: 1.5, color: 'var(--text)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 260, overflowY: 'auto' },
  area: { font: 'inherit', width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontSize: 13, lineHeight: 1.55, resize: 'vertical' },
  input: { font: 'inherit', padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontSize: 13, minWidth: 0 },
  btn: { font: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 999, border: 0, background: 'var(--accent-text)', color: 'var(--bg)', fontSize: 13, fontWeight: 700, textDecoration: 'none', cursor: 'pointer' },
  ghost: { font: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontSize: 12.5, fontWeight: 600, textDecoration: 'none', cursor: 'pointer' },
  link: { font: 'inherit', padding: 0, border: 0, background: 'none', color: 'var(--accent-text)', fontWeight: 700, cursor: 'pointer', fontSize: 13 },
}
