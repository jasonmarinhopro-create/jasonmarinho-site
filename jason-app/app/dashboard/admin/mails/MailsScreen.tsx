'use client'

// Onglet « Mails » de l'admin (22/12/2026) : les boîtes contact@guidhote.fr (OVH)
// et jason@jasonmarinho.com (Hostinger) au même endroit, lues et envoyées depuis
// les vrais serveurs. Les e-mails sont montrés en conversations, classées toutes
// seules (à répondre, à relancer, pros, membres, sites partenaires, notifications).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowBendUpLeft, ArrowClockwise, ArrowUUpLeft, Bell, Broom, ClockCountdown, EnvelopeSimple, Handshake, HourglassMedium, House, Lightning, LinkSimple, MagnifyingGlass, Paperclip, PaperPlaneTilt, PencilSimple, Star, Trash, Tray, WarningCircle, X } from '@phosphor-icons/react/dist/ssr'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import Link from 'next/link'
import RelativeTime from '@/components/ui/RelativeTime'
import InlineStyle from '@/components/ui/InlineStyle'
import { cardTitle } from '@/lib/ui/surface'
import { defaultFrom, humanSize, lignesTri, quoteText, replySubject, type MailAccountId } from '@/lib/mail/pure'
import { aRepondre, htmlToText, inView, maDerniereReponse, propositionPrete, type Conversation, type EnvMsg, type ViewKey } from '@/lib/mail/threads'
import type { Quota, TriBoite } from '@/lib/mail/imap'
import type { WhoTag } from '@/lib/mail/contacts'
import { changeStage, marquerRepondu } from '../prospection/actions'
import { applyTri, flagMails, listConversations, loadQuotas, loadTri, moveMails, openConversation, setAlertes, type Opened } from './actions'
import { Composer, type Draft, type Modele, type SlotView } from './Composer'
import ThreadReader, { type ThreadAct } from './ThreadReader'
import { CSS, initiales, quand, s, STAGE } from './mails-ui'

export type { SlotView } from './Composer'

type Menu = ViewKey | 'junk' | 'trash'
const GROUPES: Array<{ titre: string; items: Array<{ key: Menu; label: string; Icon: typeof Tray; aide: string }> }> = [
  { titre: 'À faire', items: [
    { key: 'repondre', label: 'À répondre', Icon: ArrowBendUpLeft, aide: 'Le dernier mot est à l\'autre personne.' },
    { key: 'relancer', label: 'À relancer', Icon: ClockCountdown, aide: 'Tu as répondu il y a 5 jours ou plus, sans nouvelles.' },
  ] },
  { titre: 'Classés tout seuls', items: [
    { key: 'tous', label: 'Toutes les conversations', Icon: Tray, aide: 'Tout, sauf les notifications.' },
    { key: 'pros', label: 'Pros', Icon: Handshake, aide: 'Photographes, ménage, dépannage.' },
    { key: 'membres', label: 'Membres', Icon: House, aide: 'Les personnes qui ont un compte Guidhôte.' },
    { key: 'liens', label: 'Sites partenaires', Icon: LinkSimple, aide: 'Affiliation (Indy, Affilae…) et sites contactés pour un lien.' },
    { key: 'auto', label: 'Notifications', Icon: Bell, aide: 'Alertes, lettres et messages automatiques.' },
  ] },
  { titre: 'Autres', items: [
    { key: 'attente', label: 'En attente de réponse', Icon: HourglassMedium, aide: 'Tu as écrit en dernier.' },
    { key: 'suivis', label: 'Suivis', Icon: Star, aide: 'Marqués d\'une étoile.' },
    { key: 'envoyes', label: 'Envoyés', Icon: PaperPlaneTilt, aide: 'Les conversations où tu as écrit.' },
    { key: 'junk', label: 'Indésirables', Icon: WarningCircle, aide: 'Classés par la boîte elle-même.' },
    { key: 'trash', label: 'Corbeille', Icon: Trash, aide: '' },
  ] },
]
const TOUS_MENUS = GROUPES.flatMap(g => g.items)
const VIDE: Partial<Record<Menu, string>> = {
  repondre: 'Tout le monde a eu sa réponse.',
  relancer: 'Personne à relancer pour le moment.',
}

export default function MailsScreen({ slots, modeles, ouvrir = null, alertes = false, gmail = null }: { slots: SlotView[]; modeles: Modele[]; ouvrir?: string | null; alertes?: boolean; gmail?: { okAt: string | null; erreur: string | null } | null }) {
  const connected = useMemo(() => slots.filter(x => x.connected), [slots])
  const slotOf = useCallback((id: MailAccountId) => slots.find(x => x.id === id), [slots])
  const { confirm, dialog } = useConfirm()

  const [scope, setScope] = useState<'all' | MailAccountId>('all')
  const [menu, setMenu] = useState<Menu>('repondre')
  const [q, setQ] = useState('')
  const [qInput, setQInput] = useState('')
  const [unread, setUnread] = useState(false)
  const [onlyAtt, setOnlyAtt] = useState(false)
  const [limit, setLimit] = useState(60)
  const [convs, setConvs] = useState<Conversation[]>([])
  const [who, setWho] = useState<Record<string, WhoTag>>({})
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const [boxErrors, setBoxErrors] = useState<Array<{ acc: MailAccountId; message: string }>>([])
  // La conversation ouverte est gardée telle quelle : elle reste à l'écran même si elle quitte la liste (réponse envoyée)
  const [sel, setSel] = useState<Conversation | null>(null)
  const [opened, setOpened] = useState<Opened | null>(null)
  const [openErr, setOpenErr] = useState<string | null>(null)
  const [opening, setOpening] = useState(false)
  // Un brouillon par conversation : changer de conversation ne perd rien
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [newOpen, setNewOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null)
  const [quotas, setQuotas] = useState<Quota[] | null>(null)
  const [tri, setTri] = useState<TriBoite[] | null>(null)
  const [triBusy, setTriBusy] = useState(false)
  const [triMsg, setTriMsg] = useState<string | null>(null)
  const [alerte, setAlerte] = useState(alertes)
  const aOuvrir = useRef(ouvrir)
  const reqId = useRef(0)
  const openId = useRef(0)

  const box = menu === 'junk' || menu === 'trash' ? menu : 'main'
  const ids = useMemo(() => connected.map(x => x.id), [connected])
  const draftKey = newOpen ? 'nouveau' : sel?.key ?? null
  const draft = draftKey ? drafts[draftKey] ?? null : null
  const setDraft = (f: (d: Draft | null) => Draft | null) => {
    if (!draftKey) return
    setDrafts(all => { const n = f(all[draftKey] ?? null); const next = { ...all }; if (n) next[draftKey] = n; else delete next[draftKey]; return next })
  }

  const load = useCallback(async (silent = false) => {
    if (!ids.length) return
    const id = ++reqId.current
    if (!silent) setLoading(true)
    setErr(null)
    const r = await listConversations({ accounts: ids, box, q })
    if (id !== reqId.current) return
    setLoading(false)
    if (!r.ok) { setErr(r.error); return }
    setConvs(r.data.conversations); setWho(r.data.who); setBoxErrors(r.data.errors)
    // La conversation ouverte suit (nouveau message, copie de ma réponse)
    setSel(c => (c ? r.data.conversations.find(x => x.key === c.key) ?? c : c))
  }, [ids, box, q])

  useEffect(() => { setConvs([]); load() }, [load])
  useEffect(() => { if (ids.length) loadQuotas().then(r => r.ok && setQuotas(r.data)) }, [ids])
  // Nouveaux e-mails : la liste se met à jour seule toutes les 2 minutes, page visible
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(true) }, 120_000)
    return () => clearInterval(t)
  }, [load])
  useEffect(() => { if (!toast?.ok) return; const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t) }, [toast])

  const whoOf = (c: Conversation) => (c.other.address ? who[c.other.address] : undefined)
  const dansBoite = scope === 'all' ? convs : convs.filter(c => c.msgs.some(m => m.acc === scope))
  // Une recherche regarde partout, sinon la vue choisie ferait croire qu'il n'y a rien
  const vue = (k: Menu) => (k === 'junk' || k === 'trash' ? dansBoite : dansBoite.filter(c => inView(c, k, whoOf(c))))
  const counts: Partial<Record<Menu, number>> = {}
  if (box === 'main' && !q) for (const k of ['repondre', 'relancer', 'pros', 'membres', 'liens'] as const) counts[k] = vue(k).length
  const liste = (q && box === 'main' ? dansBoite : vue(menu)).filter(c => (!unread || c.unread > 0) && (!onlyAtt || c.hasAtt))
  const shown = liste.slice(0, limit)
  const actuel = TOUS_MENUS.find(m => m.key === menu)
  const readerOpen = !!sel || newOpen

  function choisir(m: Menu) { setMenu(m); setLimit(60); setSel(null); setNewOpen(false); if (q) { setQ(''); setQInput('') } }

  async function open(c: Conversation) {
    const id = ++openId.current
    setSel(c); setNewOpen(false); setOpened(null); setOpenErr(null); setToast(null); setOpening(true)
    setConvs(prev => prev.map(x => (x.key === c.key ? { ...x, unread: 0, msgs: x.msgs.map(m => ({ ...m, seen: true })) } : x)))
    const r = await openConversation({ acc: c.acc, address: c.other.address, subject: c.subject, items: c.msgs.map(m => ({ acc: m.acc, path: m.path, uid: m.uid, box: m.box })) })
    if (id !== openId.current) return
    setOpening(false)
    if (!r.ok) { setOpenErr(r.error); return }
    setOpened(r.data)
  }
  // Arrivée depuis une notification : la conversation de cet e-mail s'ouvre toute seule
  useEffect(() => {
    if (!aOuvrir.current || !convs.length) return
    const c = convs.find(x => x.msgs.some(m => m.messageId === aOuvrir.current))
    aOuvrir.current = null
    if (c) { setMenu('tous'); open(c) } else setToast({ ok: false, text: 'Cet e-mail n\'est plus dans tes reçus (archivé ou supprimé ?).' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convs])

  async function basculerAlertes() {
    const on = !alerte
    setAlerte(on)
    const r = await setAlertes(on)
    if (!r.ok) { setAlerte(!on); setToast({ ok: false, text: r.error }); return }
    setToast({ ok: true, text: on ? 'Alertes activées, pour toi seulement.' : 'Alertes coupées.' })
  }

  function fermer() { openId.current++; setSel(null); setNewOpen(false) }

  function ecrire(mode: 'reply' | 'forward', suggere = false) {
    if (!opened || !sel) return
    const mine = new Set(slots.map(x => x.email.toLowerCase()))
    const recus = opened.messages.filter(m => m.box === 'in')
    const last = opened.messages[opened.messages.length - 1]
    const ref = mode === 'forward' ? (recus[recus.length - 1] ?? last) : last
    const lastIn = recus[recus.length - 1]
    const to = lastIn ? (lastIn.replyTo && !mine.has(lastIn.replyTo) ? lastIn.replyTo : lastIn.from.address) : last.to.find(t => !mine.has(t))
    const from = defaultFrom((lastIn ?? last).acc, connected.map(x => x.id)) ?? ''
    const prop = suggere ? opened.proposition : null
    const texte = mode === 'forward' ? (ref.text ?? (ref.html ? htmlToText(ref.html) : '')) : (ref.main || (ref.mainHtml ? htmlToText(ref.mainHtml) : ''))
    setDrafts(all => ({ ...all, [sel.key]: {
      mode, from, to: mode === 'reply' ? to ?? '' : '', cc: '', showCc: false,
      subject: replySubject(ref.subject, mode),
      text: prop?.texte ?? '', withSig: true,
      quote: texte ? quoteText(texte, ref.box === 'sent' ? 'Jason Marinho' : (ref.from.name || ref.from.address || 'Votre correspondant'), ref.date) : null, withQuote: true,
      inReplyTo: mode === 'reply' ? ref.messageId : null,
      references: mode === 'reply' ? ref.references : [],
      forward: mode === 'forward' && ref.attachments.some(a => !a.inline) ? `${ref.acc}|${ref.uid}|${ref.path}` : null,
      files: [], suggested: !!prop,
    } }))
  }

  function nouveau() {
    const from = (scope !== 'all' && slotOf(scope)?.connected ? scope : connected[0]?.id) ?? ''
    openId.current++; setSel(null); setNewOpen(true); setToast(null)
    setDrafts(all => (all.nouveau ? all : { ...all, nouveau: { mode: 'new', from, to: '', cc: '', showCc: false, subject: '', text: '', withSig: true, quote: null, withQuote: false, inReplyTo: null, references: [], forward: null, files: [], suggested: false } }))
  }

  function changeFrom(next: MailAccountId) {
    setDraft(d => (d ? { ...d, from: next } : d))
  }

  async function send() {
    if (!draft || !draftKey || sending) return
    if (!draft.from) { setToast({ ok: false, text: 'Choisis l\'adresse d\'envoi.' }); return }
    if (!draft.text.trim() && draft.mode !== 'forward') { setToast({ ok: false, text: 'Ton message est vide.' }); return }
    setSending(true); setToast(null)
    const from = draft.from, cle = draftKey
    const fd = new FormData()
    fd.set('from', from); fd.set('to', draft.to); fd.set('cc', draft.cc); fd.set('subject', draft.subject); fd.set('text', draft.text)
    if (draft.withSig) fd.set('signature', '1')
    if (draft.quote && draft.withQuote) fd.set('quote', draft.quote)
    if (draft.inReplyTo) fd.set('inReplyTo', draft.inReplyTo)
    if (draft.references.length) fd.set('references', draft.references.join(' '))
    if (draft.forward) fd.set('forward', draft.forward)
    for (const f of draft.files) fd.append('files', f)
    try {
      const res = await fetch('/api/admin/mails/envoyer', { method: 'POST', body: fd, cache: 'no-store' })
      const j = await res.json().catch(() => ({ ok: false, error: 'Réponse illisible du serveur.' }))
      if (!j.ok) { setToast({ ok: false, text: j.error || 'Envoi impossible.' }); return }
      setDrafts(all => { const n = { ...all }; delete n[cle]; return n })
      setToast({ ok: true, text: `Envoyé depuis ${slotOf(from)?.email}.` })
      if (draft.mode === 'reply' && sel) {
        // Ma réponse apparaît tout de suite dans la conversation, avant que la boîte la renvoie
        const now = new Date().toISOString(), email = slotOf(from)?.email ?? ''
        const uid = -Date.now(), main = draft.text.trim(), to = draft.to.split(/[,;\s]+/).filter(Boolean)
        const env: EnvMsg = { acc: from, path: 'envoi', uid, box: 'sent', date: now, fromName: null, fromAddr: email, to, subject: draft.subject, seen: true, flagged: false, hasAtt: draft.files.length > 0, size: 0, automated: false, messageId: null, inReplyTo: null, references: [] }
        const maj = (c: Conversation): Conversation => ({ ...c, msgs: [...c.msgs, env], lastDate: now, lastFromMe: true })
        setSel(c => (c && c.key === sel.key ? maj(c) : c))
        setConvs(prev => prev.map(c => (c.key === sel.key ? maj(c) : c)))
        setOpened(o => (o ? { ...o, proposition: null, messages: [...o.messages, { acc: from, path: 'envoi', uid, box: 'sent', subject: draft.subject, date: now, from: { name: 'Jason Marinho', address: email }, to, cc: [], replyTo: null, messageId: null, references: draft.references, html: null, text: main, attachments: [], flagged: false, main, mainHtml: null, hasQuoted: false, apercu: main.replace(/\s+/g, ' ').slice(0, 140) }] } : o))
      } else if (draft.mode === 'new') setNewOpen(false)
      load(true)
    } catch {
      setToast({ ok: false, text: 'Connexion perdue. Regarde dans « Envoyés » avant de renvoyer.' })
    } finally { setSending(false) }
  }

  /** Messages réels d'une conversation, groupés par boîte et dossier (une action par groupe). */
  function groupes(c: Conversation, garder: (m: EnvMsg) => boolean) {
    const g = new Map<string, { acc: MailAccountId; path: string; uids: number[] }>()
    for (const m of c.msgs) {
      if (m.uid <= 0 || !garder(m)) continue
      const k = `${m.acc}|${m.path}`
      const x = g.get(k) ?? { acc: m.acc, path: m.path, uids: [] }
      x.uids.push(m.uid); g.set(k, x)
    }
    return [...g.values()]
  }

  async function act(kind: ThreadAct) {
    if (!sel) return
    const c = sel
    const avant = convs
    if (kind === 'star') {
      const on = !c.flagged
      const maj = (x: Conversation) => ({ ...x, flagged: on, msgs: x.msgs.map(m => ({ ...m, flagged: on && m === x.msgs[x.msgs.length - 1] })) })
      setSel(maj(c)); setConvs(p => p.map(x => (x.key === c.key ? maj(x) : x)))
      const cible = on ? groupes(c, m => m === [...c.msgs].reverse().find(x => x.uid > 0)) : groupes(c, m => m.flagged)
      const r = await Promise.all(cible.map(g => flagMails(g.acc, g.path, g.uids, 'flagged', on)))
      const ko = r.find(x => !x.ok)
      if (ko && !ko.ok) { setConvs(avant); setSel(c); setToast({ ok: false, text: ko.error }) }
      return
    }
    if (kind === 'unread') {
      const last = [...c.msgs].reverse().find(m => m.box === 'in')
      if (!last) return
      setConvs(p => p.map(x => (x.key === c.key ? { ...x, unread: 1 } : x)))
      fermer()
      const r = await flagMails(last.acc, last.path, [last.uid], 'seen', false)
      if (!r.ok) { setConvs(avant); setToast({ ok: false, text: r.error }) }
      return
    }
    if (kind === 'dejaRepondu') {
      const w = whoOf(c), adr = c.other.address
      const now = new Date().toISOString()
      if (!w?.contactId || !adr) {
        // Pas un pro de la prospection : le dernier message reçu est marqué « répondu » dans la boîte
        const last = [...c.msgs].reverse().find(m => m.box === 'in' && m.uid > 0)
        if (!last) return
        const maj = (x: Conversation) => (x.key === c.key ? { ...x, dejaRepondu: true } : x)
        setSel(maj(c)); setConvs(p => p.map(maj)); setToast({ ok: true, text: 'Noté : tu as déjà répondu.' })
        const r = await flagMails(last.acc, last.path, [last.uid], 'answered', true)
        if (!r.ok) { setConvs(avant); setSel(c); setToast({ ok: false, text: r.error }) }
        return
      }
      setWho(p => ({ ...p, [adr]: { ...w, myReplyAt: now } }))
      setToast({ ok: true, text: 'Noté : tu as déjà répondu.' })
      const r = await marquerRepondu(w.contactId)
      if (!r.ok) { setWho(p => ({ ...p, [adr]: w })); setToast({ ok: false, text: r.error }) }
      return
    }
    if (kind === 'trash' && !(await confirm({ title: 'Mettre à la corbeille ?', message: `${c.msgs.length > 1 ? `Les ${c.msgs.length} messages de cette conversation partent` : 'Ce message part'} dans la corbeille, d'où tu peux les récupérer.`, confirmLabel: 'Corbeille', danger: true }))) return
    setConvs(p => p.filter(x => x.key !== c.key)); fermer()
    // Archiver range les reçus ; mes réponses restent dans « Envoyés »
    const r = await Promise.all(groupes(c, m => kind === 'trash' || m.box === 'in').map(g => moveMails(g.acc, g.path, g.uids, kind)))
    const ko = r.find(x => !x.ok)
    if (ko && !ko.ok) { setConvs(avant); setToast({ ok: false, text: ko.error }); return }
    setToast({ ok: true, text: kind === 'trash' ? 'Mis à la corbeille.' : kind === 'inbox' ? 'Remis dans les reçus.' : 'Archivé.' })
  }

  async function changerEtape(st: 'interesse' | 'pas_interesse') {
    const adr = sel?.other.address
    const w = opened?.who
    if (!adr || !w?.contactId) return
    const msg = st === 'interesse'
      ? 'Son étape passe à « Intéressé » dans Prospection. Si ta séquence « Intéressé » est active, son e-mail automatique partira aussi.'
      : 'Son étape passe à « Pas intéressé » : plus aucune relance.'
    if (!(await confirm({ title: st === 'interesse' ? 'Marquer intéressé ?' : 'Marquer pas intéressé ?', message: msg, confirmLabel: 'Confirmer' }))) return
    const r = await changeStage([w.contactId], st)
    if (!r.ok) { setToast({ ok: false, text: r.error }); return }
    setWho(p => ({ ...p, [adr]: { ...(p[adr] ?? w), stage: st } }))
    setOpened(o => (o && o.who ? { ...o, who: { ...o.who, stage: st }, proposition: st === 'pas_interesse' ? null : o.proposition } : o))
    setToast({ ok: true, text: `${st === 'interesse' ? 'Marqué intéressé' : 'Marqué pas intéressé'}.${r.data?.started.length ? ` Séquence lancée : ${r.data.started.join(', ')}.` : ''}` })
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

  const composer = draft && <Composer d={draft} setD={setDraft} slots={connected} modeles={modeles} sending={sending} onSend={send} onFrom={changeFrom} onCancel={() => { setDraft(() => null); if (newOpen) setNewOpen(false) }} />
  const resume = loading && !convs.length ? 'Lecture des boîtes…'
    : box !== 'main' || q ? `${connected.length} boîtes réunies`
    : `${counts.repondre ? `${counts.repondre} à répondre` : 'Aucune réponse en attente de ta part'}${counts.relancer ? `, ${counts.relancer} à relancer` : ''}.`

  return (
    <div className="mails-wrap" data-reader={readerOpen ? '1' : '0'} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {dialog}
      <InlineStyle css={CSS} />
      <section className="jm-block mails-top">
        <div style={{ ...s.top, alignItems: 'center' }}>
          <div style={{ minWidth: 0 }}>
            <h1 style={s.h1}>Mails</h1>
            <p style={s.sub}>{resume}</p>
          </div>
          <form onSubmit={e => { e.preventDefault(); setQ(qInput.trim()); setSel(null) }} className="mails-search" style={{ ...s.search, flex: '1 1 280px', maxWidth: 620 }}>
            <MagnifyingGlass size={16} color="var(--text-3)" />
            <input value={qInput} onChange={e => setQInput(e.target.value)} placeholder="Chercher un nom, une adresse, un mot" aria-label="Chercher dans les e-mails" style={s.searchIn} />
            {qInput && <button type="button" aria-label="Effacer" onClick={() => { setQInput(''); setQ('') }} style={s.iconBtn}><X size={14} /></button>}
          </form>
          <button type="button" onClick={nouveau} style={s.btnP}><PencilSimple size={16} weight="bold" />Écrire</button>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 12, fontSize: 12.5, color: 'var(--text-3)' }}>
          <button type="button" role="switch" aria-checked={alerte} onClick={basculerAlertes} style={alerte ? s.chipOn : s.chip}><Bell size={14} weight={alerte ? 'fill' : 'regular'} />{alerte ? 'Alertes activées' : 'Me prévenir des nouveaux e-mails'}</button>
          {alerte && <Link href="/dashboard/notifications" style={{ ...s.link, fontSize: 12.5 }}>Régler mes appareils</Link>}
          {gmail && (gmail.erreur
            ? <span style={{ color: 'var(--ton-rouge)' }}>Réponses écrites depuis Gmail : {gmail.erreur}.</span>
            : <span>{gmail.okAt ? <>Réponses écrites depuis Gmail : vérifiées <RelativeTime iso={gmail.okAt} /></> : 'Réponses écrites depuis Gmail : première vérification dans quelques minutes'}</span>)}
        </div>
        {slots.some(x => !x.connected) && <Branchement slots={slots} compact />}
      </section>

      {toast && <div role="status" style={{ ...(toast.ok ? s.okBox : s.errBox), ...s.toast }}>{toast.text}</div>}

      <section className="jm-block mails-grid" data-reader={readerOpen ? '1' : '0'} style={{ padding: 0, overflow: 'hidden' }}>
        <nav className="mails-col mails-boxes" aria-label="Classement">
          {GROUPES.map((g, i) => (
            <div key={g.titre} className="mails-hide-m" style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {i > 0 && <div style={{ ...s.sep, margin: '8px 8px 2px' }} />}
              <div style={s.ttl}>{g.titre}</div>
              {g.items.map(({ key, label, Icon }) => {
                const n = counts[key]
                return (
                  <button key={key} type="button" onClick={() => choisir(key)} aria-current={menu === key ? 'page' : undefined} style={{ ...(menu === key ? s.fOn : s.f), minHeight: 34 }}>
                    <span style={{ ...s.fl, gap: 9 }}><Icon size={16} weight={menu === key ? 'fill' : 'regular'} style={{ flexShrink: 0 }} /><span style={s.ell}>{label}</span></span>
                    {n ? <span style={key === 'repondre' || key === 'relancer' ? s.countOn : s.count}>{n}</span> : null}
                  </button>
                )
              })}
            </div>
          ))}
          <div className="mails-hide-m" style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <div style={{ ...s.sep, margin: '8px 8px 2px' }} />
            <div style={s.ttl}>Boîtes</div>
            <button type="button" onClick={() => setScope('all')} style={{ ...(scope === 'all' ? s.fOn : s.f), minHeight: 32 }}><span style={s.fl}>Toutes</span></button>
            {slots.map(b => (
              <button key={b.id} type="button" disabled={!b.connected} title={b.connected ? b.email : 'Pas encore branchée'} onClick={() => setScope(b.id)} style={{ ...(scope === b.id ? s.fOn : s.f), minHeight: 32, fontSize: 12.5, opacity: b.connected ? 1 : 0.45 }}>
                <span style={s.fl}><i style={{ ...s.dot, background: b.color }} /><span style={s.ell}>{b.email}</span></span>
              </button>
            ))}
          </div>
          <div className="mails-show-m" style={{ gap: 8, width: '100%' }}>
            <select aria-label="Classement" value={menu} onChange={e => choisir(e.target.value as Menu)} style={{ ...s.select, flex: 1, minWidth: 0, fontSize: 16 }}>
              {GROUPES.map(g => <optgroup key={g.titre} label={g.titre}>{g.items.map(m => <option key={m.key} value={m.key}>{m.label}{counts[m.key] ? ` (${counts[m.key]})` : ''}</option>)}</optgroup>)}
            </select>
            <select aria-label="Boîte" value={scope} onChange={e => setScope(e.target.value as 'all' | MailAccountId)} style={{ ...s.select, flex: 1, minWidth: 0, fontSize: 16 }}>
              <option value="all">Toutes les boîtes</option>
              {connected.map(b => <option key={b.id} value={b.id}>{b.email}</option>)}
            </select>
          </div>
        </nav>

        <div className="mails-col mails-list">
          <div style={{ ...s.listHead, flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ minWidth: 0 }}>
                <b style={{ fontSize: 14, color: 'var(--text)' }}>{q ? `Résultats pour « ${q} »` : actuel?.label}</b>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--text-3)', marginTop: 1 }}>{q ? `${liste.length} conversation${liste.length > 1 ? 's' : ''}` : actuel?.aide}</span>
              </span>
              <button type="button" aria-label="Actualiser la liste" title="Actualiser" onClick={() => load()} disabled={loading} style={s.iconBtn}><ArrowClockwise size={16} /></button>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" aria-pressed={unread} onClick={() => setUnread(v => !v)} style={{ ...(unread ? s.chipOn : s.chip), padding: '4px 10px', fontSize: 12 }}>Non lus</button>
              <button type="button" aria-pressed={onlyAtt} onClick={() => setOnlyAtt(v => !v)} style={{ ...(onlyAtt ? s.chipOn : s.chip), padding: '4px 10px', fontSize: 12 }}>Avec pièce jointe</button>
            </div>
          </div>
          {err && <p style={s.errBox}>{err}</p>}
          {boxErrors.map(b => <p key={b.acc} style={s.errBox}>{slotOf(b.acc)?.email} : connexion impossible ({b.message}).</p>)}
          {!loading && !shown.length && !err && (
            <div style={s.emptyBox}>
              <EnvelopeSimple size={26} color="var(--text-3)" />
              <b style={{ color: 'var(--text)', fontSize: 14 }}>{unread || onlyAtt || q ? 'Aucun résultat' : VIDE[menu] ?? 'Rien ici'}</b>
              <span>{unread || onlyAtt ? 'Essaie sans filtre.' : q ? 'Essaie un autre mot.' : 'Les nouveaux e-mails se rangent ici tout seuls.'}</span>
              {menu !== 'tous' && !q && <button type="button" onClick={() => choisir('tous')} style={s.link}>Voir toutes les conversations</button>}
            </div>
          )}
          {loading && !convs.length && Array.from({ length: 6 }, (_, i) => (
            <div key={i} style={s.skel}><span style={s.skelDot} /><span style={{ flex: 1 }}><span style={{ ...s.skelBar, width: '55%' }} /><span style={{ ...s.skelBar, width: '85%', marginTop: 8 }} /></span></div>
          ))}
          {shown.map(c => <Ligne key={c.key} c={c} w={whoOf(c)} on={sel?.key === c.key} menu={menu} brouillon={!!drafts[c.key]} slot={scope === 'all' && connected.length > 1 ? slotOf(c.acc) : undefined} onOpen={() => open(c)} />)}
          {liste.length > limit && <button type="button" onClick={() => setLimit(l => l + 60)} style={{ ...s.btn, margin: 14 }}>Voir plus</button>}
        </div>

        <div className="mails-col mails-read">
          {!readerOpen && (
            <div style={{ ...s.emptyBox, margin: 'auto', border: 'none', background: 'transparent' }}>
              <EnvelopeSimple size={30} color="var(--text-3)" />
              <b style={{ color: 'var(--text)', fontSize: 14 }}>Aucune conversation ouverte</b>
              <span>Choisis-en une dans la liste.</span>
              <ul style={{ margin: '14px 0 0', padding: 0, listStyle: 'none', display: 'grid', gap: 10, maxWidth: 400, textAlign: 'left', fontSize: 13, lineHeight: 1.5, color: 'var(--text-2)' }}>
                {([[ArrowBendUpLeft, 'À répondre', 'la personne a écrit en dernier et je ne trouve aucune réponse de toi.'], [ClockCountdown, 'À relancer', 'tu as répondu il y a 5 jours ou plus, sans nouvelles.'], [Lightning, 'Réponse prête', 'pour un pro de la prospection qui t\'a écrit, un texte t\'attend en bas de la conversation. Rien ne part sans toi.']] as const).map(([I, t, d]) => (
                  <li key={t} style={{ display: 'flex', gap: 10 }}><I size={16} weight="bold" color="var(--accent-text)" style={{ flexShrink: 0, marginTop: 2 }} /><span><b style={{ color: 'var(--text)' }}>{t}</b> : {d}</span></li>
                ))}
              </ul>
            </div>
          )}
          {newOpen && draft && (
            <div style={{ overflowY: 'auto' }}>
              <div style={{ ...s.head, display: 'flex', alignItems: 'center', gap: 8 }}>
                <button type="button" aria-label="Retour" onClick={fermer} className="mails-show-t" style={{ ...s.iconBtn, padding: 6 }}><ArrowUUpLeft size={18} /></button>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, fontFamily: 'inherit' }}>Nouvel e-mail</h2>
              </div>
              {composer}
            </div>
          )}
          {sel && !newOpen && (
            <ThreadReader key={sel.key} conv={sel} o={opened} opening={opening} error={openErr} slots={slots} toAnswer={aRepondre(sel, whoOf(sel))} etat={box === 'main' ? etatDe(sel, whoOf(sel)) : null} inTrash={box !== 'main'} composer={composer}
              onReply={() => ecrire('reply')} onForward={() => ecrire('forward')} onSuggest={() => ecrire('reply', true)} act={act} onStage={changerEtape} onBack={fermer} />
          )}
        </div>
      </section>

      <div className="jm-cols2 mails-bottom" style={s.cols2}>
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
          <h2 style={cardTitle}>Faire de la place</h2>
          <p style={s.cs}>Je propose, tu valides d&apos;un clic. Rien n&apos;est supprimé sans toi, tout passe par la corbeille de la boîte, et les e-mails suivis (étoile) sont toujours gardés.</p>
          {!tri && <button type="button" onClick={analyse} disabled={triBusy} style={s.btn}><Broom size={16} />{triBusy ? 'Analyse des boîtes…' : 'Analyser mes boîtes'}</button>}
          {triMsg && <p style={s.small}>{triMsg}</p>}
          {tri?.map(t => {
            const lignes = lignesTri(t)
            const b = slotOf(t.acc)
            return (
              <div key={t.acc} style={{ marginTop: 10 }}>
                <div style={{ ...s.small, fontWeight: 700, color: 'var(--text)' }}><i style={{ ...s.dot, background: b?.color, marginRight: 6 }} />{b?.email}</div>
                {!lignes.length && <p style={s.small}>Rien à nettoyer.</p>}
                {lignes.map(l => (
                  <div key={l.cle} style={s.tri}>
                    <div style={{ minWidth: 0, flex: 1, fontSize: 13.5 }}>
                      {l.cle === 'automatiques' ? `${l.nombre} ${l.nombre > 1 ? 'e-mails automatiques' : 'e-mail automatique'} de plus de 3 mois` : l.cle === 'rebonds' ? `${l.nombre} ${l.nombre > 1 ? 'rebonds' : 'rebond'} de la prospection` : `${l.nombre} ${l.nombre > 1 ? 'e-mails' : 'e-mail'} de plus de 10 Mo`}
                      <span style={{ display: 'block', fontSize: 12.5, color: 'var(--text-3)', marginTop: 2 }}>
                        {l.cle === 'automatiques' ? 'Alertes, notifications, lettres d\'info' : l.cle === 'rebonds' ? 'Déjà enregistrés dans l\'app' : 'À retrouver avec la recherche : garde ce qui compte'} · {humanSize(l.octets)}
                      </span>
                    </div>
                    {l.action === 'supprimer'
                      ? <button type="button" disabled={triBusy} onClick={() => viderTri(t.acc, l.cle as 'automatiques' | 'rebonds', l.nombre)} style={s.btn}>Corbeille</button>
                      : <span />}
                  </div>
                ))}
                {t.gros.exemples.map(r => (
                  <div key={r.uid} style={{ ...s.ql, padding: '4px 0', margin: 0 }}>
                    <span style={s.ell}>{r.fromName || r.fromAddr} · {r.subject}</span><span style={{ color: 'var(--text-3)', whiteSpace: 'nowrap' }}>{humanSize(r.size)}</span>
                  </div>
                ))}
              </div>
            )
          })}
          <p style={{ ...s.keep, margin: '14px 0 0' }}>Toujours gardés : les échanges avec les pros et les membres, les contrats, les factures et tout ce que tu suis d&apos;une étoile.</p>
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

const age = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400_000)

/** Où en est cette conversation, en une phrase. */
function etatDe(c: Conversation, w?: WhoTag): string | null {
  if (c.automated) return null
  if (aRepondre(c, w)) return `À toi de répondre : dernier message reçu ${quandPhrase(c.lastInDate)}.`
  const moi = maDerniereReponse(c, w)
  if (!moi) return null
  const ici = c.lastFromMe && c.lastDate === moi
  const marque = c.dejaRepondu && moi === c.lastInDate
  if (marque) return 'Marquée comme déjà répondue.'
  return `Tu as répondu ${quandPhrase(moi)}${ici ? '' : ' dans un autre échange'}.${inView(c, 'relancer', w) ? ' Sans nouvelles depuis : tu peux relancer.' : ''}`
}
const quandPhrase = (iso: string | null) => {
  if (!iso) return ''
  const n = quand(iso)
  return n.includes(':') ? `aujourd'hui à ${n}` : n === 'Hier' ? 'hier' : `le ${new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long' })}`
}

/** Une conversation dans la liste : qui, sujet, où on en est. */
function Ligne({ c, w, on, menu, brouillon, slot, onOpen }: { c: Conversation; w?: WhoTag; on: boolean; menu: Menu; brouillon: boolean; slot?: SlotView; onOpen: () => void }) {
  const gras = c.unread > 0
  const moi = maDerniereReponse(c, w)
  const depuis = moi ? age(moi) : null
  const aMoi = aRepondre(c, w)
  const etat = c.automated ? null : aMoi ? `Attend ta réponse${c.lastInDate && age(c.lastInDate) ? ` depuis ${age(c.lastInDate)} j` : ''}` : depuis !== null && inView(c, 'relancer', w) ? `Sans nouvelles depuis ${depuis} j` : depuis !== null ? 'Tu as répondu' : null
  const prete = menu === 'junk' || menu === 'trash' ? null : propositionPrete(c, w)
  return (
    <button type="button" className="mails-row" onClick={onOpen} style={{ ...s.row, padding: '12px 14px', ...(on ? s.rowOn : {}) }}>
      <span style={{ ...s.av, background: c.automated ? '#b9c4bd' : w?.kind === 'membre' ? '#004C3F' : w ? '#6E5446' : '#8a9a8f' }}>{initiales(c.other.name, c.other.address)}</span>
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={s.r1}>
          <span style={{ display: 'flex', gap: 6, alignItems: 'baseline', minWidth: 0 }}>
            {gras && <i style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-text)', flexShrink: 0, alignSelf: 'center' }} />}
            <span style={{ ...s.ell, fontWeight: gras ? 800 : 600 }}>{c.other.name || c.other.address}</span>
            {c.msgs.length > 1 && <span style={{ fontSize: 12, color: 'var(--text-3)', flexShrink: 0 }}>{c.msgs.length}</span>}
          </span>
          <time style={{ ...s.time, fontWeight: gras ? 700 : 400 }}>{quand(c.lastDate)}</time>
        </span>
        <span style={{ ...s.r2, fontWeight: gras ? 700 : 400, color: gras ? 'var(--text)' : 'var(--text-2)' }}>
          {c.flagged && <Star size={13} weight="fill" color="#D9A21B" style={{ marginRight: 4, verticalAlign: -1 }} />}
          {c.hasAtt && <Paperclip size={12} style={{ marginRight: 4, verticalAlign: -1 }} />}{c.subject}
        </span>
        <span style={{ ...s.tags, marginTop: 6 }}>
          {brouillon && <span style={{ ...s.tg, color: 'var(--ton-rouge)' }}>Brouillon</span>}
          {prete && <span style={{ ...s.tgG, gap: 4 }}><Lightning size={11} weight="fill" />{prete === 'relance' ? 'Relance prête' : 'Réponse prête'}</span>}
          {etat && <span style={{ ...s.tg, ...(aMoi ? { color: 'var(--text)' } : {}) }}>{etat}</span>}
          {w && <span style={s.tgG}>{w.label}</span>}
          {w?.stage && w.kind !== 'membre' && ['interesse', 'pas_interesse', 'inscrit', 'client', 'desinscrit'].includes(w.stage) && <span style={s.tg}>{STAGE[w.stage]}</span>}
          {slot && <i title={slot.email} style={{ ...s.dot, background: slot.color, margin: 0, alignSelf: 'center' }} />}
        </span>
      </span>
    </button>
  )
}
