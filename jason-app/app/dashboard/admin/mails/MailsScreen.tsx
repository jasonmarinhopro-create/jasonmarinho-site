'use client'

// Onglet « Mails » de l'admin (22/12/2026, maquette validée par Jason) : les
// boîtes contact@guidhote.fr (OVH) et jasonmarinho.com (Hostinger) au même
// endroit, lues et envoyées depuis les vrais serveurs.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowBendUpLeft, ArrowBendUpRight, ArrowLeft, Archive, EnvelopeSimple, MagnifyingGlass, Paperclip, PencilSimple, Star, Trash, X, FilePdf, File as FileIcon, Broom, ArrowClockwise } from '@phosphor-icons/react/dist/ssr'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import InlineStyle from '@/components/ui/InlineStyle'
import Link from 'next/link'
import { cardTitle } from '@/lib/ui/surface'
import { humanSize, lignesTri, quoteText, replySubject, defaultFrom, type MailAccountId } from '@/lib/mail/pure'
import type { FolderKey, MailRow, Quota, TriBoite } from '@/lib/mail/imap'
import type { WhoTag } from '@/lib/mail/contacts'
import { applyTri, flagMails, listMails, loadQuotas, loadTri, moveMails, openMail, type Opened } from './actions'

export interface SlotView { id: MailAccountId; email: string; label: string; color: string; secret: string; connected: boolean; signature: string }
type Modele = { id: string; titre: string; texte: string }

const FOLDERS: Array<{ key: FolderKey; label: string }> = [
  { key: 'inbox', label: 'Reçus' },
  { key: 'traiter', label: 'Non lus à traiter' },
  { key: 'starred', label: 'Suivis' },
  { key: 'sent', label: 'Envoyés' },
  { key: 'pj', label: 'Pièces jointes' },
  { key: 'auto', label: 'Automatiques' },
  { key: 'junk', label: 'Indésirables' },
  { key: 'trash', label: 'Corbeille' },
]
const STAGE: Record<string, string> = { a_repondu: 'A répondu', interesse: 'Intéressé', contacte: 'Contacté', a_contacter: 'À contacter', inscrit: 'Inscrit', client: 'Client', pas_interesse: 'Pas intéressé', desinscrit: 'Désinscrit' }

function quand(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const tz = { timeZone: 'Europe/Paris' } as const
  const jour = (x: Date) => x.toLocaleDateString('fr-FR', tz)
  const now = new Date()
  if (jour(d) === jour(now)) return d.toLocaleTimeString('fr-FR', { ...tz, hour: '2-digit', minute: '2-digit' })
  if (jour(d) === jour(new Date(now.getTime() - 86400_000))) return 'Hier'
  if (now.getTime() - d.getTime() < 6 * 86400_000) return d.toLocaleDateString('fr-FR', { ...tz, weekday: 'short' })
  return d.toLocaleDateString('fr-FR', { ...tz, day: 'numeric', month: 'short', ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) })
}
const initiales = (n: string | null, a: string | null) => ((n || a || '?').replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('') || '?').toUpperCase()
const pieceUrl = (acc: string, path: string, uid: number, i: number, voir: boolean) => `/api/admin/mails/piece?acc=${acc}&path=${encodeURIComponent(path)}&uid=${uid}&i=${i}${voir ? '&voir=1' : ''}`

interface Draft {
  from: MailAccountId | ''
  to: string; cc: string; showCc: boolean
  subject: string; text: string
  inReplyTo: string | null; references: string[]
  forward: string | null
  files: File[]
  suggested: boolean
}

export default function MailsScreen({ slots, modeles }: { slots: SlotView[]; modeles: Modele[] }) {
  const connected = useMemo(() => slots.filter(s => s.connected), [slots])
  const slotOf = useCallback((id: MailAccountId) => slots.find(s => s.id === id), [slots])
  const { confirm, dialog } = useConfirm()

  const [scope, setScope] = useState<'all' | MailAccountId>('all')
  const [folder, setFolder] = useState<FolderKey>('inbox')
  const [q, setQ] = useState('')
  const [qInput, setQInput] = useState('')
  const [unread, setUnread] = useState(false)
  const [onlyAtt, setOnlyAtt] = useState(false)
  const [onlyPros, setOnlyPros] = useState(false)
  const [page, setPage] = useState(0)
  const [rows, setRows] = useState<MailRow[]>([])
  const [who, setWho] = useState<Record<string, WhoTag>>({})
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [boxErrors, setBoxErrors] = useState<Array<{ acc: MailAccountId; message: string }>>([])
  const [sel, setSel] = useState<{ acc: MailAccountId; path: string; uid: number } | null>(null)
  const [opened, setOpened] = useState<Opened | null>(null)
  const [openErr, setOpenErr] = useState<string | null>(null)
  const [opening, setOpening] = useState(false)
  const [images, setImages] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [sending, setSending] = useState(false)
  const [sendMsg, setSendMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [quotas, setQuotas] = useState<Quota[] | null>(null)
  const [tri, setTri] = useState<TriBoite[] | null>(null)
  const [triBusy, setTriBusy] = useState(false)
  const [triMsg, setTriMsg] = useState<string | null>(null)
  const reqId = useRef(0)

  const accounts = useMemo(() => (scope === 'all' ? connected.map(s => s.id) : [scope]), [scope, connected])

  const load = useCallback(async (p: number) => {
    if (!accounts.length) return
    const id = ++reqId.current
    setLoading(true); setErr(null)
    const r = await listMails({ accounts, folder, q, unread, page: p })
    if (id !== reqId.current) return
    setLoading(false)
    if (!r.ok) { setErr(r.error); return }
    setRows(prev => (p === 0 ? r.data.rows : [...prev, ...r.data.rows]))
    setWho(prev => (p === 0 ? r.data.who : { ...prev, ...r.data.who }))
    setMore(r.data.more); setBoxErrors(r.data.errors); setPage(p)
  }, [accounts, folder, q, unread])

  useEffect(() => { load(0) }, [load])
  useEffect(() => { if (connected.length) loadQuotas().then(r => r.ok && setQuotas(r.data)) }, [connected.length])

  async function open(r: MailRow) {
    setSel({ acc: r.acc, path: r.path, uid: r.uid }); setOpened(null); setOpenErr(null); setDraft(null); setSendMsg(null); setImages(false); setOpening(true)
    if (!r.seen) setRows(prev => prev.map(x => (x === r ? { ...x, seen: true } : x)))
    const res = await openMail(r.acc, r.path, r.uid)
    setOpening(false)
    if (!res.ok) { setOpenErr(res.error); return }
    setOpened(res.data)
  }

  function closeReader() { setSel(null); setOpened(null); setDraft(null) }

  function signature(acc: MailAccountId | '') { const s = acc ? slotOf(acc)?.signature : ''; return s ? `\n\n${s}` : '' }

  function startReply(mode: 'reply' | 'forward') {
    if (!opened) return
    const m = opened.message
    const fromAcc = defaultFrom(m.acc, connected.map(s => s.id)) ?? ''
    const mine = new Set(connected.map(s => s.email.toLowerCase()))
    const replyTo = m.replyTo || (m.from.address && !mine.has(m.from.address) ? m.from.address : m.to.find(t => !mine.has(t)) ?? '')
    const prop = mode === 'reply' ? opened.proposition : null
    const quote = quoteText(m.text, m.from.name || m.from.address || 'Votre correspondant', m.date)
    setDraft({
      from: fromAcc,
      to: mode === 'reply' ? replyTo : '', cc: '', showCc: false,
      subject: prop?.objet && mode === 'reply' ? prop.objet : replySubject(m.subject, mode),
      text: `${prop ? prop.texte : ''}${signature(fromAcc)}\n\n${quote}`,
      inReplyTo: mode === 'reply' ? m.messageId : null,
      references: mode === 'reply' ? m.references : [],
      forward: mode === 'forward' && m.attachments.some(a => !a.inline) ? `${m.acc}|${m.uid}|${m.path}` : null,
      files: [], suggested: !!prop,
    })
    setSendMsg(null)
  }

  function startNew() {
    const fromAcc = (scope !== 'all' && slotOf(scope)?.connected ? scope : connected[0]?.id) ?? ''
    setSel(null); setOpened(null); setSendMsg(null)
    setDraft({ from: fromAcc, to: '', cc: '', showCc: false, subject: '', text: signature(fromAcc), inReplyTo: null, references: [], forward: null, files: [], suggested: false })
  }

  function changeFrom(next: MailAccountId) {
    setDraft(d => {
      if (!d) return d
      const oldSig = d.from ? slotOf(d.from)?.signature : ''
      const newSig = slotOf(next)?.signature ?? ''
      const text = oldSig && newSig && d.text.includes(oldSig) ? d.text.replace(oldSig, newSig) : d.text
      return { ...d, from: next, text }
    })
  }

  async function send() {
    if (!draft || sending) return
    if (!draft.from) { setSendMsg({ ok: false, text: 'Choisis l\'adresse d\'envoi.' }); return }
    setSending(true); setSendMsg(null)
    const fd = new FormData()
    fd.set('from', draft.from); fd.set('to', draft.to); fd.set('cc', draft.cc); fd.set('subject', draft.subject); fd.set('text', draft.text)
    if (draft.inReplyTo) fd.set('inReplyTo', draft.inReplyTo)
    if (draft.references.length) fd.set('references', draft.references.join(' '))
    if (draft.forward) fd.set('forward', draft.forward)
    for (const f of draft.files) fd.append('files', f)
    try {
      const res = await fetch('/api/admin/mails/envoyer', { method: 'POST', body: fd, cache: 'no-store' })
      const j = await res.json().catch(() => ({ ok: false, error: 'Réponse illisible du serveur.' }))
      if (!j.ok) { setSendMsg({ ok: false, text: j.error || 'Envoi impossible.' }); return }
      setSendMsg({ ok: true, text: `Envoyé depuis ${slotOf(draft.from)?.email}. Une copie est rangée dans « Envoyés ».` })
      setDraft(null)
    } catch {
      setSendMsg({ ok: false, text: 'Connexion perdue : rien n\'est parti, réessaie.' })
    } finally { setSending(false) }
  }

  async function act(kind: 'trash' | 'archive' | 'star' | 'unread') {
    if (!opened) return
    const m = opened.message
    if (kind === 'trash' && !(await confirm({ title: 'Mettre à la corbeille ?', message: 'Le message part dans la corbeille de la boîte, d\'où tu peux encore le récupérer.', confirmLabel: 'Corbeille', danger: true }))) return
    const match = (x: MailRow) => x.acc === m.acc && x.uid === m.uid && x.path === m.path
    if (kind === 'star') {
      const on = !m.flagged
      setOpened({ ...opened, message: { ...m, flagged: on } })
      setRows(prev => prev.map(x => (match(x) ? { ...x, flagged: on } : x)))
      const r = await flagMails(m.acc, m.path, [m.uid], 'flagged', on)
      if (!r.ok) { setOpened(o => (o ? { ...o, message: { ...o.message, flagged: !on } } : o)); setErr(r.error) }
      return
    }
    if (kind === 'unread') {
      setRows(prev => prev.map(x => (match(x) ? { ...x, seen: false } : x)))
      closeReader()
      const r = await flagMails(m.acc, m.path, [m.uid], 'seen', false)
      if (!r.ok) setErr(r.error)
      return
    }
    const before = rows
    setRows(prev => prev.filter(x => !match(x)))
    closeReader()
    const r = await moveMails(m.acc, m.path, [m.uid], kind)
    if (!r.ok) { setRows(before); setErr(r.error) }
  }

  async function analyse() {
    setTriBusy(true); setTriMsg(null)
    const r = await loadTri()
    setTriBusy(false)
    if (!r.ok) { setTriMsg(r.error); return }
    setTri(r.data)
  }
  async function viderTri(acc: MailAccountId, kind: 'automatiques' | 'rebonds', n: number) {
    const label = kind === 'automatiques' ? `${n} e-mails automatiques de plus de 3 mois` : `${n} rebonds de la prospection`
    if (!(await confirm({ title: 'Mettre à la corbeille ?', message: `${label} de ${slotOf(acc)?.email} partent dans sa corbeille. Les messages suivis (étoile) sont toujours gardés.`, confirmLabel: 'Corbeille', danger: true }))) return
    setTriBusy(true)
    const r = await applyTri(acc, kind)
    setTriBusy(false)
    if (!r.ok) { setTriMsg(r.error); return }
    setTriMsg(`${r.data} e-mails mis à la corbeille.`)
    analyse(); loadQuotas().then(x => x.ok && setQuotas(x.data))
  }

  const shown = rows.filter(r => (!onlyAtt || r.hasAtt) && (!onlyPros || ['pro', 'inscrit', 'lien'].includes((who[(folder === 'sent' ? r.to[0] : r.fromAddr) ?? '']?.kind) ?? '')))
  const unreadCount = rows.filter(r => !r.seen).length
  const readerOpen = !!(sel || draft)

  if (!connected.length) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <section className="jm-block">
          <h1 style={s.h1}>Mails</h1>
          <p style={s.sub}>Aucune boîte n&apos;est encore branchée.</p>
          <Branchement slots={slots} />
        </section>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {dialog}
      <InlineStyle css={CSS} />
      <section className="jm-block">
        <div style={s.top}>
          <div style={{ minWidth: 0, flex: '1 1 280px' }}>
            <h1 style={s.h1}>Mails</h1>
            <p style={s.sub}>Tes {connected.length} {connected.length > 1 ? 'adresses' : 'adresse'} au même endroit, lues et envoyées depuis les vraies boîtes.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a href="#tri" style={s.btn}><Broom size={16} weight="bold" />Trier la boîte</a>
            <button type="button" onClick={startNew} style={s.btnP}><PencilSimple size={16} weight="bold" />Écrire</button>
          </div>
        </div>
        <form onSubmit={e => { e.preventDefault(); setQ(qInput) }} style={s.searchRow}>
          <label style={s.search}>
            <MagnifyingGlass size={16} color="var(--text-3)" />
            <input value={qInput} onChange={e => setQInput(e.target.value)} placeholder="Chercher un nom, une adresse, un mot de l'objet ou du texte" style={s.searchIn} />
            {qInput && <button type="button" aria-label="Effacer" onClick={() => { setQInput(''); setQ('') }} style={s.iconBtn}><X size={14} /></button>}
          </label>
          <span style={s.filters}>
          <span style={s.filtersL}>Filtrer</span>
          <button type="button" onClick={() => setUnread(v => !v)} style={unread ? s.chipOn : s.chip}>Non lus{unreadCount && !unread ? ` ${unreadCount}` : ''}</button>
          <button type="button" onClick={() => setOnlyAtt(v => !v)} style={onlyAtt ? s.chipOn : s.chip}>Avec pièce jointe</button>
          <button type="button" onClick={() => setOnlyPros(v => !v)} style={onlyPros ? s.chipOn : s.chip}>Pros</button>
          </span>
        </form>
        {slots.some(x => !x.connected) && <Branchement slots={slots} compact />}
      </section>

      <section className="jm-block mails-grid" data-reader={readerOpen ? '1' : '0'} style={{ padding: 0, overflow: 'hidden' }}>
        <nav className="mails-col mails-boxes" aria-label="Boîtes et dossiers">
          <div style={s.ttl} className="mails-ttl">Boîtes</div>
          <button type="button" onClick={() => setScope('all')} style={scope === 'all' ? s.fOn : s.f}><span style={s.fl}>Toutes les boîtes</span></button>
          {slots.map(b => (
            <button key={b.id} type="button" disabled={!b.connected} title={b.connected ? b.email : 'Pas encore branchée'} onClick={() => setScope(b.id)} style={{ ...(scope === b.id ? s.fOn : s.f), opacity: b.connected ? 1 : 0.45 }}>
              <span style={s.fl}><i style={{ ...s.dot, background: b.color }} />{b.email}</span>
            </button>
          ))}
          <div className="mails-ttl" style={s.sep} />
          <div style={s.ttl} className="mails-ttl">Dossiers</div>
          {FOLDERS.map(f => (
            <button key={f.key} type="button" onClick={() => { setFolder(f.key); closeReader() }} style={folder === f.key ? s.fOn : s.f} className={['traiter', 'inbox'].includes(f.key) ? '' : 'mails-hide-m'}>
              <span style={s.fl}>{f.label}</span>
            </button>
          ))}
          <div className="mails-show-m">
            <select aria-label="Dossier" value={folder} onChange={e => { setFolder(e.target.value as FolderKey); closeReader() }} style={s.select}>
              {FOLDERS.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
          </div>
        </nav>

        <div className="mails-col mails-list">
          <div style={s.listHead}>
            <span style={{ minWidth: 0 }}>
              <b style={{ fontSize: 14, color: 'var(--text)' }}>{FOLDERS.find(f => f.key === folder)?.label}</b>
              <span style={{ display: 'block', fontSize: 12, color: 'var(--text-3)', marginTop: 1, ...s.ell }}>
                {scope === 'all' ? 'Toutes les boîtes' : slotOf(scope)?.email}{!loading ? ` · ${shown.length}${more ? '+' : ''} e-mail${shown.length > 1 ? 's' : ''}` : ''}{q ? ` · « ${q} »` : ''}
              </span>
            </span>
            <button type="button" aria-label="Actualiser la liste" title="Actualiser" onClick={() => load(0)} disabled={loading} style={s.iconBtn}><ArrowClockwise size={16} /></button>
          </div>
          {err && <p style={s.errBox}>{err}</p>}
          {boxErrors.map(b => <p key={b.acc} style={s.errBox}>{slotOf(b.acc)?.email} : connexion impossible ({b.message}).</p>)}
          {!loading && !shown.length && !err && (
            <div style={s.emptyBox}>
              <EnvelopeSimple size={26} color="var(--text-3)" />
              <b style={{ color: 'var(--text)', fontSize: 14 }}>{folder === 'traiter' ? 'Rien à traiter' : 'Aucun e-mail ici'}</b>
              <span>{folder === 'traiter' ? 'Tous les e-mails reçus sont déjà lus.' : q || unread || onlyAtt || onlyPros ? 'Essaie sans filtre ou avec une autre recherche.' : 'Choisis un autre dossier ou une autre boîte.'}</span>
              {folder === 'traiter' && <button type="button" onClick={() => setFolder('inbox')} style={s.link}>Voir tous les reçus</button>}
            </div>
          )}
          {loading && page === 0 && Array.from({ length: 6 }, (_, i) => (
            <div key={i} style={s.skel}><span style={{ ...s.skelDot }} /><span style={{ flex: 1 }}><span style={{ ...s.skelBar, width: '55%' }} /><span style={{ ...s.skelBar, width: '85%', marginTop: 8 }} /></span></div>
          ))}
          {!(loading && page === 0) && shown.map(r => {
            const other = folder === 'sent' ? r.to[0] ?? null : r.fromAddr
            const tag = other ? who[other] : undefined
            const on = sel?.acc === r.acc && sel.uid === r.uid && sel.path === r.path
            const slot = slotOf(r.acc)
            return (
              <button key={`${r.acc}-${r.path}-${r.uid}`} type="button" onClick={() => open(r)} style={{ ...s.row, ...(on ? s.rowOn : {}) }}>
                <span style={{ ...s.av, background: tag?.kind === 'membre' ? 'var(--accent-text)' : tag ? '#6E5446' : r.automated ? '#b9c4bd' : '#8a9a8f' }}>{initiales(folder === 'sent' ? null : r.fromName, other)}</span>
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span style={s.r1}>
                    <b style={{ ...s.ell, fontWeight: r.seen ? 600 : 800 }}>{folder === 'sent' ? `À ${other ?? ''}` : (r.fromName || r.fromAddr)}</b>
                    <time style={s.time}>{quand(r.date)}</time>
                  </span>
                  <span style={{ ...s.r2, fontWeight: r.seen ? 600 : 800 }}>{r.flagged && <Star size={13} weight="fill" color="#D9A21B" style={{ marginRight: 4, verticalAlign: -1 }} />}{r.subject}</span>
                  <span style={s.tags}>
                    {scope === 'all' && connected.length > 1 && slot && <span style={s.tg}><i style={{ ...s.dot, background: slot.color, marginRight: 5 }} />{slot.email.split('@')[0]}@{slot.email.split('@')[1].split('.')[0]}</span>}
                    {tag && <span style={s.tgG}>{tag.label}</span>}
                    {tag?.stage && STAGE[tag.stage] && tag.kind !== 'membre' && <span style={['a_repondu', 'interesse'].includes(tag.stage) ? s.tgY : s.tg}>{STAGE[tag.stage]}</span>}
                    {r.hasAtt && <span style={s.tg}><Paperclip size={11} style={{ marginRight: 3, verticalAlign: -1 }} />Pièce jointe</span>}
                    {r.automated && <span style={s.tg}>Automatique</span>}
                  </span>
                </span>
              </button>
            )
          })}
          {loading && page > 0 && <p style={s.empty}>Chargement…</p>}
          {more && !loading && <button type="button" onClick={() => load(page + 1)} style={{ ...s.btn, margin: 14 }}>Charger plus</button>}
        </div>

        <div className="mails-col mails-read">
          {readerOpen && <div className="mails-show-m" style={{ marginBottom: 12 }}><button type="button" onClick={closeReader} style={s.btn}><ArrowLeft size={15} />Retour</button></div>}
          {sendMsg && <p style={sendMsg.ok ? s.okBox : s.errBox}>{sendMsg.text}</p>}
          {!readerOpen && !sendMsg && (
            <div style={{ ...s.emptyBox, marginTop: 40 }}>
              <EnvelopeSimple size={30} color="var(--text-3)" />
              <b style={{ color: 'var(--text)', fontSize: 14 }}>Aucun e-mail ouvert</b>
              <span>Choisis un e-mail dans la liste, ou écris-en un nouveau.</span>
              <button type="button" onClick={startNew} style={{ ...s.btn, marginTop: 6 }}><PencilSimple size={15} weight="bold" />Écrire</button>
            </div>
          )}
          {sel && opening && <p style={s.empty}>Ouverture du message…</p>}
          {sel && openErr && <p style={s.errBox}>{openErr}</p>}
          {opened && <Reader o={opened} slots={slots} images={images} setImages={setImages} act={act} onReply={() => startReply('reply')} onForward={() => startReply('forward')} openRow={open} hasDraft={!!draft} />}
          {draft && (
            <Composer d={draft} setD={setDraft} slots={connected} modeles={modeles} sending={sending} onSend={send} onFrom={changeFrom} onCancel={() => setDraft(null)} />
          )}
        </div>
      </section>

      <div className="jm-cols2" style={s.cols2}>
        <section className="jm-block">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <h2 style={cardTitle}>Place dans les boîtes</h2>
            <button type="button" aria-label="Actualiser" onClick={() => { setQuotas(null); loadQuotas().then(r => r.ok && setQuotas(r.data)) }} style={s.iconBtn}><ArrowClockwise size={15} /></button>
          </div>
          <p style={s.cs}>Lue directement sur chaque serveur.</p>
          {!quotas && <p style={s.small}>Lecture…</p>}
          {quotas?.map(qq => {
            const b = slotOf(qq.acc)
            const pct = qq.usage != null && qq.limit ? Math.min(100, (qq.usage / qq.limit) * 100) : null
            return (
              <div key={qq.acc} style={{ marginBottom: 14 }}>
                <div style={s.ql}><b style={s.ell}>{b?.email}</b><span style={{ color: 'var(--text-3)', whiteSpace: 'nowrap' }}>{qq.usage == null ? 'non communiquée' : qq.limit ? `${humanSize(qq.usage)} sur ${humanSize(qq.limit)}` : `${humanSize(qq.usage)} utilisés`}</span></div>
                <div style={s.bar}><i style={{ display: 'block', height: '100%', width: `${pct ?? 0}%`, background: b?.color, borderRadius: 999 }} /></div>
              </div>
            )
          })}
        </section>
        <section className="jm-block" id="tri">
          <h2 style={cardTitle}>Mon tri du mois</h2>
          <p style={s.cs}>Je propose, tu valides d&apos;un clic. Rien n&apos;est supprimé sans toi, tout passe par la corbeille de la boîte, et les e-mails suivis (étoile) sont toujours gardés.</p>
          {!tri && <button type="button" onClick={analyse} disabled={triBusy} style={s.btn}><Broom size={16} />{triBusy ? 'Analyse des boîtes…' : 'Analyser mes boîtes'}</button>}
          {triMsg && <p style={s.small}>{triMsg}</p>}
          {tri?.map(t => {
            const lignes = lignesTri(t)
            const b = slotOf(t.acc)
            return (
              <div key={t.acc} style={{ marginTop: 10 }}>
                <div style={{ ...s.small, fontWeight: 700, color: 'var(--text)' }}><i style={{ ...s.dot, background: b?.color, marginRight: 6 }} />{b?.email}</div>
                {!lignes.length && <p style={s.small}>Rien à trier.</p>}
                {lignes.map(l => (
                  <div key={l.cle} style={s.tri}>
                    <div style={{ minWidth: 0, flex: 1, fontSize: 13.5 }}>
                      {l.cle === 'automatiques' ? `${l.nombre} ${l.nombre > 1 ? 'e-mails automatiques' : 'e-mail automatique'} de plus de 3 mois` : l.cle === 'rebonds' ? `${l.nombre} ${l.nombre > 1 ? 'rebonds' : 'rebond'} de la prospection` : `${l.nombre} ${l.nombre > 1 ? 'e-mails' : 'e-mail'} de plus de 10 Mo`}
                      <span style={{ display: 'block', fontSize: 12.5, color: 'var(--text-3)', marginTop: 2 }}>
                        {l.cle === 'automatiques' ? 'Alertes, notifications, lettres d\'info' : l.cle === 'rebonds' ? 'Déjà enregistrés dans l\'app' : 'À ouvrir un par un : garde ce qui compte'} · {humanSize(l.octets)}
                      </span>
                    </div>
                    {l.action === 'supprimer'
                      ? <button type="button" disabled={triBusy} onClick={() => viderTri(t.acc, l.cle as 'automatiques' | 'rebonds', l.nombre)} style={s.btn}>Corbeille</button>
                      : <span />}
                  </div>
                ))}
                {t.gros.exemples.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {t.gros.exemples.map(r => (
                      <button key={r.uid} type="button" onClick={() => { open(r); window.scrollTo({ top: 0, behavior: 'smooth' }) }} style={s.bigRow}>
                        <span style={s.ell}>{r.subject}</span><span style={{ color: 'var(--text-3)', whiteSpace: 'nowrap' }}>{humanSize(r.size)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          <p style={{ ...s.keep, marginTop: 14 }}>Toujours gardés : les échanges avec les pros et les membres, les contrats, les factures et tout ce que tu suis d&apos;une étoile.</p>
        </section>
      </div>
    </div>
  )
}

function Branchement({ slots, compact }: { slots: SlotView[]; compact?: boolean }) {
  const manque = slots.filter(x => !x.connected)
  if (!manque.length) return null
  return (
    <div style={{ ...s.keep, marginTop: compact ? 14 : 16 }}>
      {manque.map(m => <span key={m.id} style={{ display: 'block' }}><b>{m.email}</b> n&apos;est pas encore branchée : son mot de passe est à ranger dans le secret GitHub <code>{m.secret}</code> (environnement « guidhote »), puis l&apos;app se remet en ligne.</span>)}
    </div>
  )
}

function Reader({ o, slots, images, setImages, act, onReply, onForward, openRow, hasDraft }: {
  o: Opened; slots: SlotView[]; images: boolean; setImages: (v: boolean) => void
  act: (k: 'trash' | 'archive' | 'star' | 'unread') => void; onReply: () => void; onForward: () => void; openRow: (r: MailRow) => void; hasDraft: boolean
}) {
  const m = o.message
  const slot = slots.find(x => x.id === m.acc)
  const pieces = m.attachments.filter(a => !a.inline)
  const others = o.thread.filter(t => !(t.uid === m.uid && t.path === m.path))
  return (
    <article>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0, flex: '1 1 260px' }}>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, overflowWrap: 'anywhere' }}>{m.subject}</h2>
          <div style={s.meta}>De {m.from.name ? `${m.from.name} ` : ''}&lt;{m.from.address}&gt; · reçu sur {slot?.email} · {m.date ? new Date(m.date).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'medium', timeStyle: 'short' }) : ''}</div>
          {m.cc.length > 0 && <div style={s.meta}>Copie : {m.cc.join(', ')}</div>}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => act('star')} style={m.flagged ? s.chipOn : s.chip} title="Suivre (toujours gardé au tri)"><Star size={14} weight={m.flagged ? 'fill' : 'regular'} /> {m.flagged ? 'Suivi' : 'Suivre'}</button>
          <button type="button" onClick={() => act('archive')} style={s.chip}><Archive size={14} /> Archiver</button>
          <button type="button" onClick={() => act('unread')} style={s.chip}>Non lu</button>
          <button type="button" onClick={() => act('trash')} style={s.chip}><Trash size={14} /> Supprimer</button>
        </div>
      </div>

      {o.who && (
        <div style={s.card}>
          <b style={{ color: 'var(--text)' }}>{o.who.prenom ? `${o.who.prenom}, ` : ''}{o.who.label}</b>
          {o.who.stage && STAGE[o.who.stage] && o.who.kind !== 'membre' && <span>Prospection : {STAGE[o.who.stage].toLowerCase()}</span>}
          {o.who.lastContactedAt && <span>Dernier e-mail le {new Date(o.who.lastContactedAt).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })}</span>}
          {o.who.contactId && <Link href="/dashboard/admin/prospection" style={{ color: 'var(--accent-text)', fontWeight: 700 }}>Voir dans Prospection</Link>}
        </div>
      )}

      {others.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={s.ttl}>Échanges avec cette adresse</div>
          {others.map(t => (
            <button key={`${t.path}-${t.uid}`} type="button" onClick={() => openRow(t)} style={s.threadRow}>
              <b style={{ whiteSpace: 'nowrap' }}>{/sent|envoy/i.test(t.path) ? 'Toi' : (t.fromName || t.fromAddr)}</b>
              <span style={s.ell}>{t.subject}</span>
              <time style={s.time}>{quand(t.date)}</time>
            </button>
          ))}
        </div>
      )}

      <div style={s.msg}>
        {m.html ? (
          <>
            {!images && /<img[^>]+src=["']?https?:/i.test(m.html) && (
              <p style={{ ...s.small, margin: '0 0 10px' }}>Images extérieures masquées (elles préviennent l&apos;expéditeur de ta lecture). <button type="button" onClick={() => setImages(true)} style={s.link}>Afficher les images</button></p>
            )}
            <MailHtml html={m.html} images={images} />
          </>
        ) : (
          <div style={{ whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.6, color: 'var(--text-2)', overflowWrap: 'anywhere' }}>{m.text || '(message vide)'}</div>
        )}
        {pieces.length > 0 && (
          <div style={s.att}>
            {pieces.map(a => {
              const img = /^image\/(png|jpe?g|gif|webp)$/i.test(a.mimeType)
              const pdf = /pdf$/i.test(a.mimeType)
              return (
                <div key={a.index} style={s.file}>
                  <a href={pieceUrl(m.acc, m.path, m.uid, a.index, img || pdf)} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'inherit', textDecoration: 'none', minWidth: 0 }}>
                    {img
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={pieceUrl(m.acc, m.path, m.uid, a.index, true)} alt="" loading="lazy" style={{ width: 54, height: 40, objectFit: 'cover', borderRadius: 8, flexShrink: 0, background: 'var(--surface-2, #F5F8F6)' }} />
                      : <span style={s.fileIcon}>{pdf ? <FilePdf size={20} color="#B3412E" /> : <FileIcon size={20} />}</span>}
                    <span style={{ minWidth: 0 }}><span style={{ ...s.ell, display: 'block', fontSize: 12.5, fontWeight: 700 }}>{a.filename}</span><span style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{humanSize(a.size)}</span></span>
                  </a>
                  <a href={pieceUrl(m.acc, m.path, m.uid, a.index, false)} style={{ ...s.link, fontSize: 12 }}>Télécharger</a>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {!hasDraft && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
          <button type="button" onClick={onReply} style={s.btnP}><ArrowBendUpLeft size={16} weight="bold" />Répondre{o.proposition ? ' (réponse proposée)' : ''}</button>
          <button type="button" onClick={onForward} style={s.btn}><ArrowBendUpRight size={16} weight="bold" />Transférer</button>
        </div>
      )}
    </article>
  )
}

/** Corps HTML d'un e-mail, isolé dans un cadre sans script ni formulaire. */
function MailHtml({ html, images }: { html: string; images: boolean }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [h, setH] = useState(300)
  const doc = useMemo(() => {
    const csp = `default-src 'none'; style-src 'unsafe-inline' https: http:; font-src https: data:; img-src data: ${images ? 'https: http:' : ''}`
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank"><style>body{margin:0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1a1a1a;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{max-width:100%}</style></head><body>${html}</body></html>`
  }, [html, images])
  const fit = () => { const d = ref.current?.contentDocument; if (d?.body) setH(Math.min(6000, Math.max(120, d.documentElement.scrollHeight + 8))) }
  return <iframe ref={ref} title="Contenu de l'e-mail" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" srcDoc={doc} onLoad={fit} style={{ width: '100%', height: h, border: 'none', display: 'block', background: '#fff' }} />
}

function Composer({ d, setD, slots, modeles, sending, onSend, onFrom, onCancel }: {
  d: Draft; setD: (f: (d: Draft | null) => Draft | null) => void; slots: SlotView[]; modeles: Modele[]
  sending: boolean; onSend: () => void; onFrom: (a: MailAccountId) => void; onCancel: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<Draft>) => setD(x => (x ? { ...x, ...patch } : x))
  const total = d.files.reduce((n, f) => n + f.size, 0)
  return (
    <div style={s.comp}>
      <div style={s.from}>
        <span>De</span>
        <select value={d.from} onChange={e => onFrom(e.target.value as MailAccountId)} style={s.sel} aria-label="Adresse d'envoi">
          {slots.map(x => <option key={x.id} value={x.id}>{x.email}</option>)}
        </select>
        <button type="button" aria-label="Fermer" onClick={onCancel} style={{ ...s.iconBtn, marginLeft: 'auto' }}><X size={15} /></button>
      </div>
      <label style={s.field}><span style={s.fieldL}>À</span><input value={d.to} onChange={e => set({ to: e.target.value })} placeholder="adresse@exemple.fr" style={s.fieldIn} />{!d.showCc && <button type="button" onClick={() => set({ showCc: true })} style={s.link}>Cc</button>}</label>
      {d.showCc && <label style={s.field}><span style={s.fieldL}>Cc</span><input value={d.cc} onChange={e => set({ cc: e.target.value })} style={s.fieldIn} /></label>}
      <label style={s.field}><span style={s.fieldL}>Objet</span><input value={d.subject} onChange={e => set({ subject: e.target.value })} style={s.fieldIn} /></label>
      {d.suggested && <div style={s.sugg}>Réponse proposée d&apos;après son message, à relire avant d&apos;envoyer.</div>}
      <textarea value={d.text} onChange={e => set({ text: e.target.value, suggested: false })} rows={12} style={s.ta} aria-label="Message" />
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
          <select value="" onChange={e => { const m = modeles.find(x => x.id === e.target.value); if (m) set({ text: `${m.texte}${d.text.startsWith('\n') ? '' : '\n'}${d.text}`, suggested: false }) }} style={s.chipSel} aria-label="Modèles">
            <option value="">Modèles</option>
            {modeles.map(m => <option key={m.id} value={m.id}>{m.titre}</option>)}
          </select>
          {total > 20 * 1024 * 1024 && <span style={{ fontSize: 12, color: '#B3412E' }}>20 Mo au plus</span>}
        </div>
        <button type="button" onClick={onSend} disabled={sending} style={s.btnP}>{sending ? 'Envoi…' : 'Envoyer'}</button>
      </div>
    </div>
  )
}

const CSS = `
.mails-grid{display:grid;grid-template-columns:250px minmax(0,370px) minmax(0,1fr)}
.mails-col{min-width:0;border-right:1px solid var(--line-soft)}
.mails-col:last-child{border-right:none}
.mails-boxes{padding:16px 12px;display:flex;flex-direction:column;gap:2px}
.mails-list{max-height:900px;overflow-y:auto}
.mails-read{padding:20px 22px}
.mails-show-m{display:none}
@media (max-width:1180px){.mails-grid{grid-template-columns:220px minmax(0,1fr)}.mails-read{grid-column:1/-1;border-top:1px solid var(--line-soft)}}
@media (max-width:768px){
.mails-grid{grid-template-columns:minmax(0,1fr)}
.mails-col{border-right:none;border-bottom:1px solid var(--line-soft)}
.mails-boxes{flex-direction:row;flex-wrap:wrap;gap:6px;padding:12px}
.mails-ttl{display:none}
.mails-hide-m{display:none}
.mails-show-m{display:inline-flex}
.mails-list{max-height:none}
.mails-read{padding:16px}
.mails-grid[data-reader="1"] .mails-boxes,.mails-grid[data-reader="1"] .mails-list{display:none}
.mails-grid[data-reader="0"] .mails-read{display:none}
}
`

const chipBase: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 999, fontSize: 12.5, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }
const fBase: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 36, padding: '7px 10px', borderRadius: 10, border: '1px solid transparent', background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--text-2)', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', width: '100%', minWidth: 0 }
const tagBase: CSSProperties = { display: 'inline-flex', alignItems: 'center', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'var(--bg)', color: 'var(--text-2)', border: '1px solid var(--line-soft)', whiteSpace: 'nowrap' }
const btnBase: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 15px', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', whiteSpace: 'nowrap' }

const s: Record<string, CSSProperties> = {
  h1: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 30, lineHeight: 1.15, color: 'var(--text)' },
  sub: { margin: '4px 0 0', fontSize: 14, color: 'var(--text-2)' },
  top: { display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'space-between', alignItems: 'flex-start' },
  btn: { ...btnBase, border: '1px solid var(--accent-border)', background: 'var(--surface)', color: 'var(--accent-text)' },
  btnP: { ...btnBase, border: '1px solid var(--accent-text)', background: 'var(--accent-text)', color: '#fff' },
  filters: { display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', paddingLeft: 12, borderLeft: '1px solid var(--line-soft)' },
  filtersL: { fontSize: 12, fontWeight: 700, color: 'var(--text-3)' },
  sep: { height: 1, background: 'var(--line-soft)', margin: '12px 8px 4px' },
  listHead: { position: 'sticky', top: 0, zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 16px', background: 'var(--panel-bg, #fff)', borderBottom: '1px solid var(--line-soft)' },
  emptyBox: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center', margin: 16, padding: '26px 18px', borderRadius: 14, border: '1px dashed var(--line-soft)', background: 'var(--bg)', fontSize: 13, color: 'var(--text-3)', lineHeight: 1.45 },
  skel: { display: 'flex', gap: 12, padding: '16px', boxShadow: 'inset 0 -1px 0 var(--line-soft)' },
  skelDot: { width: 36, height: 36, borderRadius: '50%', background: 'var(--bg)', flexShrink: 0 },
  skelBar: { display: 'block', height: 10, borderRadius: 6, background: 'var(--bg)' },
  searchRow: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--line-soft)' },
  search: { flex: '1 1 260px', minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, border: '1px solid var(--accent-border)', borderRadius: 12, padding: '8px 12px', background: 'var(--bg)' },
  searchIn: { flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: 14, fontFamily: 'inherit', color: 'var(--text)' },
  chip: { ...chipBase, background: 'var(--bg)', color: 'var(--text-2)', border: '1px solid var(--line-soft)' },
  chipOn: { ...chipBase, background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' },
  chipSel: { ...chipBase, background: 'var(--bg)', color: 'var(--text-2)', border: '1px solid var(--line-soft)', fontSize: 12.5, maxWidth: 200 },
  iconBtn: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'transparent', color: 'var(--text-3)', cursor: 'pointer', padding: 4, borderRadius: 8 },
  ttl: { fontSize: 10.5, fontWeight: 800, letterSpacing: 0.6, textTransform: 'uppercase', color: 'var(--text-3)', margin: '10px 8px 6px' },
  f: fBase,
  fOn: { ...fBase, background: 'var(--accent-bg)', color: 'var(--accent-text)' },
  fl: { display: 'flex', alignItems: 'center', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  dot: { width: 8, height: 8, borderRadius: '50%', display: 'inline-block', marginRight: 8, flexShrink: 0 },
  select: { padding: '7px 10px', borderRadius: 10, border: '1px solid var(--line-soft)', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, background: 'var(--bg)', color: 'var(--text-2)' },
  row: { display: 'flex', gap: 12, padding: '14px 16px', width: '100%', background: 'transparent', border: 'none', boxShadow: 'inset 0 -1px 0 var(--line-soft)', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', color: 'var(--text)' },
  rowOn: { background: 'var(--accent-bg)', boxShadow: 'inset 3px 0 0 var(--accent-text), inset 0 -1px 0 var(--line-soft)' },
  av: { width: 36, height: 36, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 800, fontSize: 13.5 },
  r1: { display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14 },
  r2: { display: 'block', fontSize: 13.5, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  ell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  time: { fontSize: 12, color: 'var(--text-3)', flexShrink: 0 },
  tags: { display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 7 },
  tg: tagBase,
  tgG: { ...tagBase, background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' },
  tgY: { ...tagBase, background: 'rgba(242,190,61,.18)', color: '#7A5A0A', border: '1px solid rgba(242,190,61,.4)' },
  empty: { padding: '28px 16px', textAlign: 'center', fontSize: 13.5, color: 'var(--text-3)', margin: 0 },
  errBox: { margin: 12, padding: '10px 12px', borderRadius: 12, background: 'rgba(179,65,46,.08)', color: '#8E3324', fontSize: 13 },
  okBox: { margin: '0 0 12px', padding: '10px 12px', borderRadius: 12, background: 'var(--accent-bg)', color: 'var(--accent-text)', fontSize: 13, fontWeight: 600 },
  meta: { fontSize: 13, color: 'var(--text-3)', marginTop: 4, overflowWrap: 'anywhere' },
  card: { display: 'flex', gap: '6px 14px', alignItems: 'center', flexWrap: 'wrap', marginTop: 14, padding: '12px 14px', borderRadius: 14, background: 'var(--bg)', border: '1px solid var(--line-soft)', fontSize: 13, color: 'var(--text-2)' },
  threadRow: { display: 'flex', gap: 10, alignItems: 'center', width: '100%', padding: '8px 10px', borderRadius: 10, border: '1px solid var(--line-soft)', background: 'var(--surface)', marginBottom: 6, fontFamily: 'inherit', fontSize: 13, color: 'var(--text-2)', cursor: 'pointer', textAlign: 'left', minWidth: 0 },
  msg: { marginTop: 16, border: '1px solid var(--line-soft)', borderRadius: 14, padding: '14px 16px', background: '#fff' },
  att: { display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 },
  file: { display: 'flex', gap: 10, alignItems: 'center', border: '1px solid var(--line-soft)', borderRadius: 12, padding: '8px 10px', background: '#fff', minWidth: 0, maxWidth: '100%' },
  fileIcon: { width: 40, height: 40, borderRadius: 8, background: 'var(--bg)', display: 'grid', placeItems: 'center', flexShrink: 0 },
  link: { border: 'none', background: 'transparent', color: 'var(--accent-text)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, padding: 0, textDecoration: 'none' },
  comp: { marginTop: 16, border: '1px solid var(--accent-border)', borderRadius: 14, overflow: 'hidden', background: 'var(--surface)' },
  from: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '10px 14px', borderBottom: '1px solid var(--line-soft)', fontSize: 13, color: 'var(--text-3)' },
  sel: { padding: '5px 10px', borderRadius: 10, background: 'var(--accent-bg)', color: 'var(--accent-text)', fontWeight: 700, fontSize: 13, border: '1px solid var(--accent-border)', fontFamily: 'inherit', maxWidth: '100%' },
  field: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderBottom: '1px solid var(--line-soft)' },
  fieldL: { fontSize: 13, color: 'var(--text-3)', width: 44, flexShrink: 0 },
  fieldIn: { flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontSize: 14, fontFamily: 'inherit', color: 'var(--text)' },
  sugg: { padding: '8px 14px 0', fontSize: 12, fontWeight: 700, color: '#7A5A0A' },
  ta: { display: 'block', width: '100%', border: 'none', outline: 'none', resize: 'vertical', padding: '12px 14px', fontSize: 14, lineHeight: 1.55, fontFamily: 'inherit', color: 'var(--text)', background: 'transparent', minHeight: 200 },
  cb: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 14px', borderTop: '1px solid var(--line-soft)', background: 'var(--bg)' },
  cols2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 10 },
  cs: { fontSize: 13, color: 'var(--text-2)', margin: '4px 0 14px', lineHeight: 1.5 },
  small: { fontSize: 13, color: 'var(--text-3)', margin: '6px 0' },
  ql: { display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13, marginBottom: 6 },
  bar: { height: 10, borderRadius: 999, background: 'var(--bg)', overflow: 'hidden', border: '1px solid var(--line-soft)' },
  tri: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '12px 0', borderTop: '1px solid var(--line-soft)' },
  bigRow: { display: 'flex', justifyContent: 'space-between', gap: 10, padding: '6px 0', border: 'none', background: 'transparent', fontFamily: 'inherit', fontSize: 13, color: 'var(--text-2)', cursor: 'pointer', textAlign: 'left', minWidth: 0 },
  keep: { fontSize: 12.5, color: 'var(--text-2)', padding: '10px 12px', borderRadius: 12, background: 'var(--accent-bg)', lineHeight: 1.5 },
}
