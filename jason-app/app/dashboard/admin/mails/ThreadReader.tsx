'use client'

// Une conversation entière, comme une discussion : le plus ancien en haut, le
// dernier ouvert, le texte cité caché, la réponse toujours sous la main en bas
// (22/12/2026, Jason : « quand il y a plein d'échanges, c'est pas du tout clair »).
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Archive, ArrowBendUpLeft, ArrowBendUpRight, ArrowLeft, Binoculars, Check, DotsThreeVertical, EnvelopeSimple, File as FileIcon, FilePdf, Lightning, Paperclip, Star, ThumbsDown, ThumbsUp, Trash } from '@phosphor-icons/react/dist/ssr'
import { humanSize } from '@/lib/mail/pure'
import type { ThreadMessage } from '@/lib/mail/imap'
import type { Conversation } from '@/lib/mail/threads'
import type { Opened, ProspectionMail } from './actions'
import { MailHtml, type SlotView } from './Composer'
import { initiales, pieceUrl, quand, s, STAGE } from './mails-ui'

export type ThreadAct = 'trash' | 'archive' | 'star' | 'unread' | 'inbox' | 'dejaRepondu'
type Item = { kind: 'mail'; key: string; date: string | null; m: ThreadMessage } | { kind: 'prosp'; key: string; date: string; p: ProspectionMail }

const cleDe = (m: ThreadMessage) => `${m.acc}|${m.path}|${m.uid}`

export default function ThreadReader({ conv, o, opening, error, slots, toAnswer, etat, inTrash, composer, onReply, onForward, onSuggest, act, onStage, onBack }: {
  conv: Conversation; o: Opened | null; opening: boolean; error: string | null; slots: SlotView[]
  toAnswer: boolean; etat: string | null; inTrash: boolean; composer: React.ReactNode
  onReply: () => void; onForward: () => void; onSuggest: () => void
  act: (k: ThreadAct) => void; onStage: (st: 'interesse' | 'pas_interesse') => void; onBack: () => void
}) {
  const flow = useRef<HTMLDivElement>(null)
  const lastRef = useRef<HTMLDivElement>(null)
  const repRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState(false)
  const [openKeys, setOpenKeys] = useState<Set<string>>(new Set())
  const [showAll, setShowAll] = useState(false)

  const items: Item[] = o ? [
    ...o.messages.map(m => ({ kind: 'mail' as const, key: cleDe(m), date: m.date, m })),
    ...o.prospection.map(p => ({ kind: 'prosp' as const, key: `p-${p.id}`, date: p.date, p })),
  ].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '')) : []
  const count = items.length

  // À l'ouverture et après un envoi : le dernier message est déplié et visible
  useEffect(() => {
    if (!o) return
    const nonLus = new Set(conv.msgs.filter(m => !m.seen && m.box === 'in').map(m => `${m.acc}|${m.path}|${m.uid}`))
    const mails = items.filter(i => i.kind === 'mail')
    const next = new Set(mails.filter(i => nonLus.has(i.key)).map(i => i.key))
    if (items.length) next.add(items[items.length - 1].key)
    // Le dernier mot de l'autre reste lisible même si j'ai écrit ensuite
    const lastIn = [...items].reverse().find(i => i.kind === 'mail' && i.m.box === 'in')
    if (lastIn) next.add(lastIn.key)
    setOpenKeys(next); setShowAll(false)
    requestAnimationFrame(() => { const f = flow.current, l = lastRef.current; if (f && l) f.scrollTop = Math.max(0, l.offsetTop - 60) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o, count])

  // La réponse s'écrit à la suite de la conversation, comme sur Gmail : à son
  // ouverture elle est entière à l'écran, le message auquel je réponds au-dessus
  const ecrit = !!composer
  useEffect(() => {
    if (!ecrit) return
    requestAnimationFrame(() => {
      const f = flow.current, r = repRef.current
      if (f && r) f.scrollTop = Math.min(r.offsetTop - 12, r.offsetTop + r.offsetHeight - f.clientHeight + 16)
    })
  }, [ecrit])
  useEffect(() => {
    if (!menu) return
    const clic = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false) }
    const echap = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    document.addEventListener('mousedown', clic); document.addEventListener('keydown', echap)
    return () => { document.removeEventListener('mousedown', clic); document.removeEventListener('keydown', echap) }
  }, [menu])

  const toggle = (k: string) => setOpenKeys(v => { const n = new Set(v); if (n.has(k)) n.delete(k); else n.add(k); return n })
  // Long échange : le premier et les trois derniers, le reste derrière un bouton
  const caches = !showAll && items.length > 6 ? items.slice(1, -4).filter(i => !openKeys.has(i.key)) : []
  const cacheKeys = new Set(caches.map(i => i.key))
  const who = o?.who
  const nom = who?.prenom || conv.other.name || conv.other.address || 'cette personne'
  const pro = who?.kind === 'pro' && !!who.contactId

  return (
    <>
      <header style={s.head}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <button type="button" aria-label="Retour à la liste" onClick={onBack} className="mails-show-t" style={{ ...s.iconBtn, padding: 6, marginLeft: -6 }}><ArrowLeft size={18} /></button>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: 'inherit', lineHeight: 1.3, overflowWrap: 'anywhere' }}>{conv.subject}</h2>
            <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 3, overflowWrap: 'anywhere' }} title={`Reçu sur ${slots.find(x => x.id === conv.acc)?.email}`}>
              <span style={{ color: 'var(--text-2)', fontWeight: 600 }}>{conv.other.name || conv.other.address}</span>
              {who && ` · ${who.label}`}{who?.stage && STAGE[who.stage] && who.kind !== 'membre' && ` · ${STAGE[who.stage]}`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
            <button type="button" onClick={() => act('star')} style={{ ...s.iconBtn, padding: 8 }} title={conv.flagged ? 'Ne plus suivre' : 'Suivre (toujours gardé)'} aria-label="Suivre"><Star size={18} weight={conv.flagged ? 'fill' : 'regular'} color={conv.flagged ? '#D9A21B' : undefined} /></button>
            {inTrash
              ? <button type="button" onClick={() => act('inbox')} style={s.chip}>Remettre dans les reçus</button>
              : <>
                <button type="button" onClick={() => act('archive')} style={{ ...s.iconBtn, padding: 8 }} title="Archiver : traité, je le range" aria-label="Archiver"><Archive size={18} /></button>
                <button type="button" onClick={() => act('trash')} style={{ ...s.iconBtn, padding: 8 }} title="Corbeille" aria-label="Corbeille"><Trash size={18} /></button>
              </>}
            <div ref={menuRef} style={{ position: 'relative' }}>
              <button type="button" onClick={() => setMenu(v => !v)} aria-expanded={menu} aria-haspopup="menu" title="Plus d'actions" aria-label="Plus d'actions" style={{ ...s.iconBtn, padding: 8 }}><DotsThreeVertical size={18} weight="bold" /></button>
              {menu && (
                <div role="menu" className="mails-menu" style={s.menu} onClick={() => setMenu(false)}>
                  {pro && who.stage !== 'interesse' && <button type="button" role="menuitem" onClick={() => onStage('interesse')} style={s.menuItem}><ThumbsUp size={16} />Marquer intéressé</button>}
                  {pro && who.stage !== 'pas_interesse' && <button type="button" role="menuitem" onClick={() => onStage('pas_interesse')} style={s.menuItem}><ThumbsDown size={16} />Marquer pas intéressé</button>}
                  <button type="button" role="menuitem" onClick={() => act('unread')} style={s.menuItem}><EnvelopeSimple size={16} />Marquer non lu</button>
                  {o && <button type="button" role="menuitem" onClick={onForward} style={s.menuItem}><ArrowBendUpRight size={16} />Transférer</button>}
                  {who?.contactId && <Link role="menuitem" href="/dashboard/admin/prospection" style={s.menuItem}><Binoculars size={16} />Voir dans Prospection</Link>}
                </div>
              )}
            </div>
          </div>
        </div>
        {etat && !ecrit && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px', marginTop: 8, fontSize: 13, color: toAnswer ? 'var(--accent-text)' : 'var(--text-2)' }}>
            <span style={{ fontWeight: 600 }}>{etat}</span>
            {toAnswer && <button type="button" onClick={() => act('dejaRepondu')} style={s.mini}><Check size={12} weight="bold" />J&apos;ai déjà répondu</button>}
          </div>
        )}
      </header>

      <div ref={flow} data-defile style={s.flow}>
       <div style={s.fil}>
        {opening && [0, 1, 2].map(i => <div key={i} style={{ ...s.bubble, padding: 16 }}><span style={{ ...s.skelBar, width: '35%' }} /><span style={{ ...s.skelBar, width: '80%', marginTop: 10 }} /></div>)}
        {error && <p style={{ ...s.errBox, margin: 0 }}>{error}</p>}
        {items.map((it, i) => {
          if (cacheKeys.has(it.key)) {
            return it.key === caches[0].key
              ? <button key={it.key} type="button" onClick={() => setShowAll(true)} style={s.older}>Voir {caches.length} {caches.length > 1 ? 'messages' : 'message'} de plus</button>
              : null
          }
          const open = openKeys.has(it.key)
          const isLast = i === items.length - 1
          return (
            <div key={it.key} ref={isLast ? lastRef : undefined}>
              {it.kind === 'prosp'
                ? <ProspBubble p={it.p} open={open} onToggle={() => toggle(it.key)} />
                : <Bubble m={it.m} open={open} onToggle={() => toggle(it.key)} />}
            </div>
          )
        })}
        {o && composer && <div ref={repRef}>{composer}</div>}
       </div>
      </div>

      {o && !composer && (
        <footer style={s.foot}>
          <div style={{ maxWidth: 940, margin: '0 auto' }}>
            {o.proposition?.genre === 'aucune' ? (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--text-2)', flex: '1 1 260px' }}><b style={{ color: 'var(--text)' }}>Pas de réponse à envoyer.</b> {o.proposition.conseil}</span>
                <button type="button" onClick={onReply} style={s.btn}><ArrowBendUpLeft size={16} weight="bold" />Écrire quand même</button>
              </div>
            ) : o.proposition ? (
              <>
                <div style={{ display: 'flex', gap: 8, fontSize: 13, lineHeight: 1.45, color: 'var(--text-2)' }}>
                  <Lightning size={15} weight="fill" color="var(--accent-text)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span><b style={{ color: 'var(--text)' }}>{o.proposition.genre === 'relance' ? `Une relance est prête pour ${nom}.` : `Une réponse est prête pour ${nom}.`}</b> Rien ne part sans toi.</span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                  <button type="button" onClick={onSuggest} style={s.btnP}>Relire et envoyer</button>
                  <button type="button" onClick={onReply} style={s.btn}><ArrowBendUpLeft size={16} weight="bold" />Écrire moi-même</button>
                </div>
              </>
            ) : <button type="button" onClick={onReply} style={{ ...s.fakeInput, width: '100%' }}><ArrowBendUpLeft size={16} /><span style={s.ell}>Répondre à {nom}…</span></button>}
          </div>
        </footer>
      )}
    </>
  )
}

function dateLongue(iso: string | null) {
  const vieux = !!iso && Date.now() - new Date(iso).getTime() > 300 * 86400_000
  return iso ? new Date(iso).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', ...(vieux ? { year: 'numeric' as const } : {}), day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
}

function Bubble({ m, open, onToggle }: { m: ThreadMessage; open: boolean; onToggle: () => void }) {
  const [images, setImages] = useState(m.box === 'sent')
  const [quoted, setQuoted] = useState(false)
  const me = m.box === 'sent'
  const pieces = m.attachments.filter(a => !a.inline)
  const html = quoted ? m.html : m.mainHtml
  const nom = me ? 'Toi' : (m.from.name || m.from.address || 'Inconnu')
  return (
    <article style={{ ...s.bubble, ...(me ? s.bubbleMe : {}) }}>
      <button type="button" onClick={onToggle} aria-expanded={open} style={s.bubbleHead}>
        <span style={{ ...s.av, width: 30, height: 30, fontSize: 11.5, background: me ? '#004C3F' : '#6E5446' }}>{me ? 'JM' : initiales(m.from.name, m.from.address)}</span>
        <span style={{ minWidth: 0, flex: 1 }}>
          <b style={{ display: 'block', fontSize: 13.5, ...s.ell }}>{nom}</b>
          <span style={{ display: 'block', fontSize: 12.5, color: 'var(--text-3)', ...s.ell }}>{open ? `à ${[...m.to, ...m.cc].join(', ')}` : m.apercu || '(message vide)'}</span>
        </span>
        {pieces.length > 0 && <Paperclip size={14} color="var(--text-3)" style={{ flexShrink: 0 }} />}
        <time style={s.time} title={dateLongue(m.date)}>{open ? dateLongue(m.date) : quand(m.date)}</time>
      </button>
      {open && (
        <div style={s.bubbleBody}>
          {html ? (
            <>
              {!images && /<img[^>]+src=["']?https?:/i.test(html) && (
                <p style={{ ...s.small, fontSize: 12.5, margin: '0 0 8px' }}>Images extérieures masquées. <button type="button" onClick={() => setImages(true)} style={{ ...s.link, fontSize: 12.5 }}>Afficher</button></p>
              )}
              <MailHtml html={html} images={images} />
            </>
          ) : <div style={s.text}>{(quoted ? m.text : m.main) || '(message vide)'}</div>}
          {m.hasQuoted && <button type="button" onClick={() => setQuoted(v => !v)} style={{ ...s.mini, marginTop: 10 }}>{quoted ? 'Cacher le texte cité' : 'Voir le texte cité'}</button>}
          {pieces.length > 0 && <Pieces m={m} />}
        </div>
      )}
    </article>
  )
}

function ProspBubble({ p, open, onToggle }: { p: ProspectionMail; open: boolean; onToggle: () => void }) {
  return (
    <article style={{ ...s.bubble, ...s.bubbleMe, borderLeftColor: '#F2BE3D' }}>
      <button type="button" onClick={onToggle} aria-expanded={open} style={s.bubbleHead}>
        <span style={{ ...s.av, width: 30, height: 30, background: '#F2BE3D', color: '#3d2f05' }}><Lightning size={14} weight="fill" /></span>
        <span style={{ minWidth: 0, flex: 1 }}>
          <b style={{ display: 'block', fontSize: 13.5, ...s.ell }}>Prospection automatique</b>
          <span style={{ display: 'block', fontSize: 12.5, color: 'var(--text-3)', ...s.ell }}>{p.subject}</span>
        </span>
        <time style={s.time}>{open ? dateLongue(p.date) : quand(p.date)}</time>
      </button>
      {open && <div style={s.bubbleBody}><div style={s.text}>{p.text}</div></div>}
    </article>
  )
}

function Pieces({ m }: { m: ThreadMessage }) {
  return (
    <div style={s.att}>
      {m.attachments.filter(a => !a.inline).map(a => {
        const img = /^image\/(png|jpe?g|gif|webp)$/i.test(a.mimeType)
        const pdf = /pdf$/i.test(a.mimeType)
        return (
          <div key={a.index} style={s.file}>
            <a href={pieceUrl(m.acc, m.path, m.uid, a.index, img || pdf)} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'inherit', textDecoration: 'none', minWidth: 0 }}>
              {img
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={pieceUrl(m.acc, m.path, m.uid, a.index, true)} alt="" loading="lazy" style={{ width: 54, height: 40, objectFit: 'cover', borderRadius: 8, flexShrink: 0, background: 'var(--bg)' }} />
                : <span style={s.fileIcon}>{pdf ? <FilePdf size={20} color="var(--ton-rouge)" /> : <FileIcon size={20} />}</span>}
              <span style={{ minWidth: 0 }}><span style={{ ...s.ell, display: 'block', fontSize: 12.5, fontWeight: 700 }}>{a.filename}</span><span style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{humanSize(a.size)}</span></span>
            </a>
            <a href={pieceUrl(m.acc, m.path, m.uid, a.index, false)} style={{ ...s.link, fontSize: 12 }}>Télécharger</a>
          </div>
        )
      })}
    </div>
  )
}
