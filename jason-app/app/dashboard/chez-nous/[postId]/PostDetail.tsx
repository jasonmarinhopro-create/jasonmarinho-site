'use client'

import RelativeTime from '@/components/ui/RelativeTime'
import { useState, useTransition, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, ChatCircle, PushPin, Lock, Trash, LockOpen,
  ArrowFatUp, Pencil, X, Check, CheckCircle,
} from '@phosphor-icons/react/dist/ssr'
import { CATEGORIES, CATEGORY_ORDER, type CategoryId } from '@/lib/chez-nous/categories'
import { displayName, displayInitials, colorFromId } from '@/lib/chez-nous/display'
import type { BadgeId } from '@/lib/badges'
import { formatProStats, type ProStats } from '@/lib/chez-nous/pro-stats'
import RichText from '@/components/chez-nous/RichText'
import MarkdownToolbar from '@/components/chez-nous/MarkdownToolbar'
import MentionAutocomplete from '@/components/chez-nous/MentionAutocomplete'
import ReportButton from '@/components/chez-nous/ReportButton'
import ImageGrid from '@/components/chez-nous/ImageGrid'
import ImageUploader from '@/components/chez-nous/ImageUploader'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import {
  createReply, deletePost, deleteReply, togglePinPost, toggleLockPost,
  updatePost, updateReply, togglePostVote, acceptReply,
} from '../actions'

type Author = {
  full_name: string | null
  pseudo: string | null
  role: string | null
  is_contributor: boolean
  created_at: string | null
  badges: BadgeId[]
  proStats: ProStats | null
}

type Post = {
  id: string
  author_id: string
  category: CategoryId
  title: string
  body: string
  pinned: boolean
  locked: boolean
  reply_count: number
  vote_count: number
  created_at: string
  edited_at: string | null
  has_voted: boolean
  accepted_reply_id: string | null
  images: string[]
}

type Reply = {
  id: string
  author_id: string
  body: string
  created_at: string
  edited_at: string | null
  parent_reply_id: string | null
}

type Props = {
  post: Post
  replies: Reply[]
  usersMap: Record<string, Author>
  currentUserId: string
  isAdmin: boolean
}

export default function PostDetail({ post, replies, usersMap, currentUserId, isAdmin }: Props) {
  const router = useRouter()
  const { confirm: ask, dialog } = useConfirm()
  const cat    = CATEGORIES[post.category]
  const author = usersMap[post.author_id]
  const av     = colorFromId(post.author_id)
  const initials = author ? displayInitials({ pseudo: author.pseudo, full_name: author.full_name }) : '?'
  const name     = author ? displayName({ pseudo: author.pseudo, full_name: author.full_name }) : 'Anonyme'

  const canModerate = isAdmin
  const canEdit     = post.author_id === currentUserId
  const canDelete   = isAdmin || post.author_id === currentUserId

  const [pending, startTransition] = useTransition()
  const [editing, setEditing] = useState(false)
  const [voted, setVoted] = useState(post.has_voted)
  const [voteCount, setVoteCount] = useState(post.vote_count)

  // Si l'URL contient ?edit=1 (clic 'Modifier' depuis le feed), on ouvre
  // directement le mode édition pour économiser un clic à l'auteur.
  useEffect(() => {
    if (typeof window === 'undefined' || !canEdit) return
    const params = new URLSearchParams(window.location.search)
    if (params.get('edit') === '1') {
      setEditing(true)
    }
  }, [canEdit])

  const onDelete = async () => {
    if (!(await ask({ message: 'Supprimer cette discussion ?', confirmLabel: 'Supprimer', danger: true }))) return
    startTransition(async () => {
      const res = await deletePost(post.id)
      if (res.ok) router.push('/dashboard/chez-nous')
      else alert(res.error)
    })
  }

  const onTogglePin = () => {
    startTransition(async () => {
      await togglePinPost(post.id, !post.pinned)
      router.refresh()
    })
  }

  const onToggleLock = () => {
    startTransition(async () => {
      await toggleLockPost(post.id, !post.locked)
      router.refresh()
    })
  }

  const onVote = () => {
    const wasVoted = voted
    setVoted(!wasVoted)
    setVoteCount(c => c + (wasVoted ? -1 : 1))
    startTransition(async () => {
      await togglePostVote(post.id, wasVoted)
      router.refresh()
    })
  }

  return (
    <>
    {dialog}
    <div style={s.page}>
      <style>{`
        /* Aside cards : hover subtil */
        .cn-aside-card:hover { border-color: var(--border-2); box-shadow: var(--shadow-sm); }
        /* Reply cards : hover lift */
        .cn-reply-card { will-change: transform; }
        .cn-reply-card:hover { border-color: var(--border-2); box-shadow: var(--shadow-sm); }
        /* Vote button : scale au :active */
        .cn-vote-btn:active { transform: scale(0.95); }
        /* Action buttons header post : hover */
        .cn-action-btn:hover { background: var(--surface-2); color: var(--text); border-color: var(--border-2); }
        .cn-action-btn-small:hover { color: var(--text-2); }
        @media (max-width: 640px) {
          .cn-post-actions {
            width: 100%;
            order: 3;
            justify-content: flex-start !important;
            margin-top: 6px;
            padding-top: 10px;
            border-top: 1px solid var(--border);
          }
          .cn-reply-children {
            margin-left: 12px !important;
            padding-left: 8px !important;
          }
          .cn-aside {
            flex: 1 1 100% !important;
            width: 100% !important;
            min-width: 0 !important;
            position: static !important;
          }
        }
      `}</style>
      <Link href="/dashboard/chez-nous" style={s.back}>
        <ArrowLeft size={14} weight="bold" /> Retour à Entre Hôtes
      </Link>

      <div style={s.layout}>
        <div style={s.mainCol}>

      {/* Post principal */}
      <article style={s.postBlock}>
        <div style={s.postHead}>
          <span style={{ ...s.catChip, color: cat.color, background: cat.bg }}>
            {cat.short}
          </span>
          {post.accepted_reply_id && (
            <span style={{ ...s.flag, color: 'var(--success-1)', background: 'rgba(16,185,129,0.12)' }}>
              <CheckCircle size={11} weight="fill" /> Résolu
            </span>
          )}
          {post.pinned && (
            <span style={{ ...s.flag, color: 'var(--accent-text)', background: 'rgba(255,213,107,0.12)' }}>
              <PushPin size={11} weight="fill" /> Épinglé
            </span>
          )}
          {post.locked && (
            <span style={{ ...s.flag, color: '#94a3b8', background: 'rgba(148,163,184,0.12)' }}>
              <Lock size={11} weight="fill" /> Verrouillé
            </span>
          )}
        </div>

        {editing ? (
          <EditPostForm post={post} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); router.refresh() }} />
        ) : (
          <>
            <h1 style={s.postTitle}>{post.title}</h1>

            <div style={s.authorRow}>
              <Link href={`/dashboard/chez-nous/membre/${post.author_id}`} style={{ ...s.avatar, background: av.bg, color: av.text }}>
                {initials}
              </Link>
              <div style={s.authorInfo}>
                <Link href={`/dashboard/chez-nous/membre/${post.author_id}`} style={s.authorNameLink}>
                  {name}
                  {author?.is_contributor && <span style={s.contribDot} title="Contributeur" />}
                  {author?.role === 'admin' && <span style={s.adminTag}>admin</span>}
                </Link>
                <div style={s.dateRow}>
                  <span style={s.authorDate}><RelativeTime iso={post.created_at} /></span>
                  {post.edited_at && <span style={s.editedTag}>· modifié</span>}
                </div>
                {author?.proStats && formatProStats(author.proStats) && (
                  <div style={s.proStatsTxt}>{formatProStats(author.proStats)}</div>
                )}
              </div>

              <div style={s.actions} className="cn-post-actions">
                <button onClick={onVote} disabled={pending} className="cn-vote-btn" style={{
                  ...s.voteBtn,
                  color: voted ? 'var(--accent-text)' : 'var(--text-2)',
                  background: voted ? 'var(--accent-bg)' : 'transparent',
                  borderColor: voted ? 'var(--accent-border-2)' : 'var(--border)',
                }} title={voted ? 'Retirer mon vote' : 'Marquer utile'}>
                  <ArrowFatUp size={13} weight={voted ? 'fill' : 'regular'} />
                  <span style={{ fontSize: '12px', fontWeight: 700 }}>{voteCount}</span>
                </button>
                {canEdit && (
                  <button onClick={() => setEditing(true)} className="cn-action-btn" style={s.actionBtn} title="Modifier">
                    <Pencil size={13} />
                  </button>
                )}
                {canModerate && (
                  <>
                    <button onClick={onTogglePin} className="cn-action-btn" style={s.actionBtn} disabled={pending} title={post.pinned ? 'Désépingler' : 'Épingler'}>
                      <PushPin size={13} weight={post.pinned ? 'fill' : 'regular'} />
                    </button>
                    <button onClick={onToggleLock} className="cn-action-btn" style={s.actionBtn} disabled={pending} title={post.locked ? 'Déverrouiller' : 'Verrouiller'}>
                      {post.locked ? <LockOpen size={13} /> : <Lock size={13} />}
                    </button>
                  </>
                )}
                {canDelete && (
                  <button onClick={onDelete} className="cn-action-btn" style={{ ...s.actionBtn, color: 'var(--danger)' }} disabled={pending} title="Supprimer">
                    <Trash size={13} />
                  </button>
                )}
                {post.author_id !== currentUserId && (
                  <ReportButton postId={post.id} />
                )}
              </div>
            </div>

            <RichText text={post.body} style={s.postBody} />
            {post.images.length > 0 && <ImageGrid images={post.images} />}
          </>
        )}
      </article>

      {/* Réponses */}
      <div style={s.repliesHead}>
        <ChatCircle size={14} color="var(--accent-text)" weight="fill" />
        <span>{replies.length} réponse{replies.length > 1 ? 's' : ''}</span>
      </div>

      <div style={s.repliesList}>
        {replies.length === 0 ? (
          <div style={s.empty}>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
              {post.locked
                ? 'Pas encore de réponse, le sujet est verrouillé.'
                : post.author_id === currentUserId
                  ? 'Ta question est bien publiée. Jason ou un hôte te répond sous 48 h : tu recevras la réponse par email.'
                  : 'Pas encore de réponse. Tu connais le sujet ? Ton expérience peut vraiment aider.'}
            </p>
          </div>
        ) : (() => {
          // Threaded rendering (style Facebook, 1 niveau max) :
          // - Top-level : replies sans parent_reply_id
          // - Nested : groupés par parent_reply_id sous leur parent
          const topLevel = replies.filter(r => !r.parent_reply_id)
          const childrenByParent: Record<string, Reply[]> = {}
          replies.filter(r => r.parent_reply_id).forEach(r => {
            const pid = r.parent_reply_id!
            if (!childrenByParent[pid]) childrenByParent[pid] = []
            childrenByParent[pid].push(r)
          })

          // Trie top-level : réponse acceptée d'abord, puis chronologique
          const sortedTopLevel = [...topLevel].sort((a, b) => {
            if (a.id === post.accepted_reply_id) return -1
            if (b.id === post.accepted_reply_id) return 1
            return a.created_at.localeCompare(b.created_at)
          })

          const renderReply = (reply: Reply, isChild: boolean) => {
            const ra        = usersMap[reply.author_id]
            const rav       = colorFromId(reply.author_id)
            const rinitials = ra ? displayInitials({ pseudo: ra.pseudo, full_name: ra.full_name }) : '?'
            const rname     = ra ? displayName({ pseudo: ra.pseudo, full_name: ra.full_name }) : 'Anonyme'
            const canDelReply  = isAdmin || reply.author_id === currentUserId
            const canEditReply = reply.author_id === currentUserId
            const isAccepted   = reply.id === post.accepted_reply_id
            const canAccept    = post.author_id === currentUserId
            const isOwnReply   = reply.author_id === post.author_id

            return (
              <ReplyBlock
                key={reply.id}
                reply={reply}
                postId={post.id}
                authorId={reply.author_id}
                authorName={rname}
                authorInitials={rinitials}
                avatarColor={rav}
                badges={ra?.badges ?? []}
                proStats={ra?.proStats ?? null}
                isContributor={ra?.is_contributor ?? false}
                isAdminAuthor={ra?.role === 'admin'}
                canDelete={canDelReply}
                canEdit={canEditReply}
                canReport={reply.author_id !== currentUserId}
                isAccepted={isAccepted}
                canAccept={canAccept && !isOwnReply}
                canReply={!post.locked}
                isChild={isChild}
              />
            )
          }

          return sortedTopLevel.map(reply => {
            const children = (childrenByParent[reply.id] ?? [])
              .sort((a, b) => a.created_at.localeCompare(b.created_at))
            return (
              <div key={reply.id} style={s.replyThread}>
                {renderReply(reply, false)}
                {children.length > 0 && (
                  <div style={s.replyChildrenWrap} className="cn-reply-children">
                    {children.map(child => renderReply(child, true))}
                  </div>
                )}
              </div>
            )
          })
        })()}
      </div>

      {!post.locked && <ReplyForm postId={post.id} />}
        </div>

        {/* Aside auteur */}
        <aside style={s.aside} className="cn-aside">
          <AuthorAside
            authorId={post.author_id}
            name={name}
            initials={initials}
            avatarColor={av}
            isContributor={author?.is_contributor ?? false}
            isAdmin={author?.role === 'admin'}
            createdAt={author?.created_at ?? null}
            badges={author?.badges ?? []}
          />
          <PostInfoAside post={post} replyCount={replies.length} />
        </aside>
      </div>
    </div>
    </>
  )
}

// ─── Author aside card ──────────────────────────────────────────────

function AuthorAside({ authorId, name, initials, avatarColor, isContributor, isAdmin, createdAt, badges }: {
  authorId: string
  name: string
  initials: string
  avatarColor: { bg: string; text: string }
  isContributor: boolean
  isAdmin: boolean
  createdAt: string | null
  badges: BadgeId[]
}) {
  return (
    <div style={s.asideCard} className="cn-aside-card">
      <div style={s.asideHead}>
        <span style={s.asideTitle}>À propos de l'auteur</span>
      </div>
      <Link href={`/dashboard/chez-nous/membre/${authorId}`} style={s.authorAsideRow}>
        <div style={{ ...s.avatarLg, background: avatarColor.bg, color: avatarColor.text }}>{initials}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={s.authorNameLg}>
            {name}
            {isContributor && <span style={s.contribDot} />}
          </div>
          {isAdmin && <span style={s.adminTag}>admin</span>}
          {createdAt && (
            <div style={s.authorSince}>
              Membre depuis {new Date(createdAt).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}
            </div>
          )}
        </div>
      </Link>
      <Link href={`/dashboard/chez-nous/membre/${authorId}`} style={s.asideLink}>
        Voir le profil →
      </Link>
    </div>
  )
}

function PostInfoAside({ post, replyCount }: { post: Post; replyCount: number }) {
  return (
    <div style={s.asideCard} className="cn-aside-card">
      <div style={s.asideHead}>
        <span style={s.asideTitle}>Cette discussion</span>
      </div>
      <div style={s.statsList}>
        <div style={s.statRow2}>
          <span style={s.statValue}>{post.vote_count}</span>
          <span style={s.statLabel}>vote{post.vote_count > 1 ? 's' : ''} utile{post.vote_count > 1 ? 's' : ''}</span>
        </div>
        <div style={s.statRow2}>
          <span style={s.statValue}>{replyCount}</span>
          <span style={s.statLabel}>réponse{replyCount > 1 ? 's' : ''}</span>
        </div>
        <div style={s.statRow2}>
          <span style={s.statValueSmall}><RelativeTime iso={post.created_at} /></span>
          <span style={s.statLabel}>créée</span>
        </div>
      </div>
    </div>
  )
}

// ─── Edit post form ─────────────────────────────────────────────────

function EditPostForm({ post, onCancel, onSaved }: { post: Post; onCancel: () => void; onSaved: () => void }) {
  const [category, setCategory] = useState<CategoryId>(post.category)
  const [title, setTitle] = useState(post.title)
  const [body, setBody] = useState(post.body)
  const [images, setImages] = useState<string[]>(post.images)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const taRef = useRef<HTMLTextAreaElement>(null!)

  const submit = () => {
    setError(null)
    startTransition(async () => {
      const res = await updatePost({ postId: post.id, title, body, category, images })
      if (res.ok) onSaved()
      else setError(res.error ?? 'Erreur')
    })
  }

  return (
    <div style={s.editForm}>
      <select value={category} onChange={e => setCategory(e.target.value as CategoryId)} style={s.select}>
        {CATEGORY_ORDER.map(cid => (
          <option key={cid} value={cid}>{CATEGORIES[cid].label}</option>
        ))}
      </select>
      <input type="text" value={title} onChange={e => setTitle(e.target.value)} maxLength={200} style={s.input} />
      <MarkdownToolbar textareaRef={taRef} value={body} onChange={setBody} />
      <textarea ref={taRef} value={body} onChange={e => setBody(e.target.value)} rows={8} maxLength={8000} style={s.textarea} />
      <ImageUploader value={images} onChange={setImages} max={3} />
      {error && <p style={s.error}>{error}</p>}
      <div style={s.formActions}>
        <button onClick={onCancel} style={s.btnGhost} disabled={pending}>Annuler</button>
        <button onClick={submit} style={s.btnPrimary} disabled={pending}>
          {pending ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </div>
  )
}

// ─── Reply block ────────────────────────────────────────────────────

function ReplyBlock({ reply, postId, authorId, authorName, authorInitials, avatarColor, badges, proStats, isContributor, isAdminAuthor, canDelete, canEdit, canReport, isAccepted, canAccept, canReply, isChild }: {
  reply: Reply
  postId: string
  authorId: string
  authorName: string
  authorInitials: string
  avatarColor: { bg: string; text: string }
  badges: BadgeId[]
  proStats: ProStats | null
  isContributor: boolean
  isAdminAuthor: boolean
  canDelete: boolean
  canEdit: boolean
  canReport: boolean
  isAccepted: boolean
  canAccept: boolean
  canReply: boolean
  isChild: boolean
}) {
  const router = useRouter()
  const { confirm: ask, dialog } = useConfirm()
  const [editing, setEditing] = useState(false)
  const [replying, setReplying] = useState(false)
  const [replyBody, setReplyBody] = useState('')
  const [replyError, setReplyError] = useState<string | null>(null)
  const [body, setBody] = useState(reply.body)
  const [pending, startTransition] = useTransition()
  const taRef = useRef<HTMLTextAreaElement>(null!)
  const replyTaRef = useRef<HTMLTextAreaElement>(null)

  const submitChildReply = () => {
    const trimmed = replyBody.trim()
    if (!trimmed) return
    setReplyError(null)
    startTransition(async () => {
      const res = await createReply({ postId, body: trimmed, parentReplyId: reply.id })
      if (res.ok) {
        setReplyBody('')
        setReplying(false)
        router.refresh()
      } else {
        setReplyError(res.error)
      }
    })
  }

  const onAccept = () => {
    startTransition(async () => {
      // Si déjà acceptée, on retire l'acceptation (toggle)
      const res = await acceptReply(postId, isAccepted ? null : reply.id)
      if (res.ok) router.refresh()
      else alert(res.error)
    })
  }

  const onDelete = async () => {
    if (!(await ask({ message: 'Supprimer cette réponse ?', confirmLabel: 'Supprimer', danger: true }))) return
    startTransition(async () => {
      const res = await deleteReply(reply.id, postId)
      if (res.ok) router.refresh()
      else alert(res.error)
    })
  }

  const onSave = () => {
    startTransition(async () => {
      const res = await updateReply({ replyId: reply.id, postId, body })
      if (res.ok) {
        setEditing(false)
        router.refresh()
      } else {
        alert(res.error)
      }
    })
  }

  return (
    <>
    {dialog}
    <div className="cn-reply-card" style={{
      ...s.replyCard,
      borderColor: isAccepted ? 'var(--success-1)' : 'var(--border)',
      background:  isAccepted ? 'var(--success-bg)' : 'var(--surface)',
    }}>
      <Link href={`/dashboard/chez-nous/membre/${authorId}`} style={{ ...s.avatar, background: avatarColor.bg, color: avatarColor.text }}>
        {authorInitials}
      </Link>
      <div style={{ flex: 1, minWidth: 0 }}>
        {isAccepted && (
          <div style={s.acceptedBadge}>
            <CheckCircle size={13} weight="fill" /> Réponse acceptée par l'auteur
          </div>
        )}
        <div style={s.replyMeta}>
          <Link href={`/dashboard/chez-nous/membre/${authorId}`} style={s.authorNameLink}>
            {authorName}
            {isContributor && <span style={s.contribDot} />}
            {isAdminAuthor && <span style={s.adminTag}>admin</span>}
          </Link>
          {proStats && formatProStats(proStats) && (
            <span style={s.proStatsPill}>{formatProStats(proStats)}</span>
          )}
          <span style={s.authorDate}><RelativeTime iso={reply.created_at} /></span>
          {reply.edited_at && <span style={s.editedTag}>· modifié</span>}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '2px' }}>
            {canAccept && (
              <button
                onClick={onAccept}
                disabled={pending}
                style={{
                  ...s.actionBtnSmall,
                  color: isAccepted ? 'var(--success-1)' : 'var(--text-muted)',
                  background: isAccepted ? 'rgba(16,185,129,0.10)' : 'transparent',
                  border: '1px solid ' + (isAccepted ? 'rgba(16,185,129,0.3)' : 'var(--border)'),
                  borderRadius: '6px',
                  padding: '3px 7px',
                  display: 'inline-flex', alignItems: 'center', gap: '4px',
                }}
                title={isAccepted ? 'Retirer l\'acceptation' : 'Marquer comme réponse'}
              >
                <CheckCircle size={11} weight={isAccepted ? 'fill' : 'regular'} />
                <span style={{ fontSize: '11px', fontWeight: 600 }}>{isAccepted ? 'Acceptée' : 'Accepter'}</span>
              </button>
            )}
            {canEdit && !editing && (
              <button onClick={() => setEditing(true)} style={s.actionBtnSmall} title="Modifier">
                <Pencil size={12} />
              </button>
            )}
            {canDelete && (
              <button onClick={onDelete} style={{ ...s.actionBtnSmall, color: '#fb7185' }} disabled={pending}>
                <Trash size={12} />
              </button>
            )}
            {canReport && <ReportButton replyId={reply.id} />}
          </div>
        </div>
        {editing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
            <MarkdownToolbar textareaRef={taRef} value={body} onChange={setBody} />
            <textarea ref={taRef} value={body} onChange={e => setBody(e.target.value)} rows={4} maxLength={4000} style={s.textarea} />
            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
              <button onClick={() => { setBody(reply.body); setEditing(false) }} style={s.btnGhostSmall} disabled={pending}>
                <X size={11} /> Annuler
              </button>
              <button onClick={onSave} style={s.btnPrimarySmall} disabled={pending || !body.trim()}>
                <Check size={11} /> {pending ? '…' : 'Enregistrer'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <RichText text={reply.body} style={s.replyBody} />
            {canReply && (
              <button
                onClick={() => {
                  setReplying(v => !v)
                  setTimeout(() => replyTaRef.current?.focus(), 50)
                }}
                style={s.replyToBtn}
                disabled={pending}
              >
                {replying ? 'Annuler' : 'Répondre'}
              </button>
            )}
            {replying && (
              <div style={s.childReplyForm}>
                <MentionAutocomplete
                  textareaRef={replyTaRef}
                  value={replyBody}
                  onChange={setReplyBody}
                  onKeyDownExtra={e => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault()
                      submitChildReply()
                    }
                  }}
                  placeholder={`Répondre à ${authorName}…`}
                  maxLength={4000}
                  rows={3}
                  style={s.childReplyTextarea}
                />
                {replyError && <p style={s.error}>{replyError}</p>}
                <div style={s.childReplyActions}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>⌘+Entrée pour envoyer</span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => { setReplying(false); setReplyBody(''); setReplyError(null) }}
                      style={s.btnGhostSmall}
                      disabled={pending}
                    >
                      Annuler
                    </button>
                    <button
                      onClick={submitChildReply}
                      style={s.btnPrimarySmall}
                      disabled={pending || !replyBody.trim()}
                    >
                      {pending ? 'Envoi…' : 'Répondre'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
    </>
  )
}

// ─── Reply form ────────────────────────────────────────────────────

function ReplyForm({ postId }: { postId: string }) {
  const router = useRouter()
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const taRef = useRef<HTMLTextAreaElement>(null!)

  // Auto-focus la zone de réponse si on arrive avec #reply dans l'URL
  // (ex: clic sur 'Commenter' depuis le feed).
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.location.hash === '#reply') {
      // Petit délai pour laisser la page se peindre avant scroll/focus.
      const t = setTimeout(() => {
        taRef.current?.focus({ preventScroll: false })
        taRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 80)
      return () => clearTimeout(t)
    }
  }, [])

  const submit = () => {
    setError(null)
    startTransition(async () => {
      const res = await createReply({ postId, body })
      if (res.ok) {
        setBody('')
        router.refresh()
      } else {
        setError(res.error)
      }
    })
  }

  return (
    <div id="reply" style={s.replyForm}>
      <label style={s.label}>Ta réponse</label>
      <MarkdownToolbar textareaRef={taRef} value={body} onChange={setBody} />
      <MentionAutocomplete
        textareaRef={taRef}
        value={body}
        onChange={setBody}
        placeholder="Réponds, partage ton expérience, propose une piste…"
        style={s.textarea}
        rows={5}
        maxLength={4000}
      />
      <p style={s.helper}>{body.length}/4000</p>
      {error && <p style={s.error}>{error}</p>}
      <div style={s.formActions}>
        <button onClick={submit} style={s.btnPrimary} disabled={pending || !body.trim()}>
          {pending ? 'Publication…' : 'Répondre'}
        </button>
      </div>
    </div>
  )
}

// ─── Styles ────────────────────────────────────────────────────────

const s: Record<string, React.CSSProperties> = {
  page: { padding: '20px var(--dash-page-px) 48px', width: '100%' },

  layout: {
    display: 'flex', gap: 'clamp(14px, 2vw, 24px)',
    flexWrap: 'wrap', alignItems: 'flex-start',
  },
  mainCol: { flex: '1 1 600px', minWidth: 0 },
  aside: {
    flex: '0 1 300px',
    minWidth: '260px',
    display: 'flex', flexDirection: 'column' as const, gap: 'var(--s-4)',
    position: 'sticky' as const, top: 'var(--s-5)',
  },
  asideCard: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)', padding: 'clamp(14px, 2.5vw, 18px)',
    display: 'flex', flexDirection: 'column' as const, gap: 'var(--s-3)',
    transition: 'border-color var(--d-base) var(--ease-smooth), box-shadow var(--d-base) var(--ease-smooth)',
  },
  asideHead: { display: 'flex', alignItems: 'center', gap: 'var(--s-2)' },
  asideTitle: {
    fontSize: 'var(--t-xs)', fontWeight: 700, textTransform: 'uppercase' as const,
    letterSpacing: '0.6px', color: 'var(--text-2)',
  },
  authorAsideRow: {
    display: 'flex', alignItems: 'center', gap: '12px',
    textDecoration: 'none', color: 'inherit',
  },
  avatarLg: {
    width: '48px', height: '48px', borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '17px', fontWeight: 700, lineHeight: 1,
    fontFamily: 'var(--font-fraunces), serif',
    flexShrink: 0,
  },
  authorNameLg: {
    fontSize: '14px', fontWeight: 600, color: 'var(--text)',
    display: 'inline-flex', alignItems: 'center', gap: '5px',
  },
  authorSince: {
    fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px',
  },
  asideBadges: { display: 'flex', flexWrap: 'wrap', gap: '4px' },
  asideLink: {
    fontSize: '12px', color: 'var(--accent-text)', fontWeight: 600,
    textDecoration: 'none',
  },
  statsList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  statRow2: { display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' },
  statValue: {
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: 'clamp(16px, 4vw, 20px)', fontWeight: 400, color: 'var(--text)', lineHeight: 1,
  },
  statValueSmall: {
    fontSize: '13px', color: 'var(--text)', fontWeight: 600,
  },
  statLabel: { fontSize: '11px', color: 'var(--text-2)' },


  back: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    fontSize: '12px', color: 'var(--text-muted)',
    textDecoration: 'none', marginBottom: '16px',
  },

  postBlock: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: '16px', padding: 'clamp(16px, 3vw, 24px)',
  },
  postHead: {
    display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px',
    flexWrap: 'wrap',
  },
  catChip: {
    fontSize: '10px', fontWeight: 700,
    letterSpacing: '0.4px', textTransform: 'uppercase' as const,
    padding: '3px 9px', borderRadius: '999px',
  },
  flag: {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    fontSize: '10px', fontWeight: 600,
    padding: '3px 8px', borderRadius: '999px',
  },
  postTitle: {
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: 'clamp(20px,2.5vw,28px)', fontWeight: 400,
    color: 'var(--text)', margin: '4px 0 16px', lineHeight: 1.3,
  },
  authorRow: {
    display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '16px',
    paddingBottom: '14px', borderBottom: '1px solid var(--border)',
    flexWrap: 'wrap' as const,
  },
  avatar: {
    width: '40px', height: '40px', borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '14px', fontWeight: 700, lineHeight: 1,
    fontFamily: 'var(--font-fraunces), serif',
    flexShrink: 0, textDecoration: 'none',
  },
  authorInfo: { display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 },
  authorNameLink: {
    fontSize: '13px', fontWeight: 600, color: 'var(--text)',
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    textDecoration: 'none',
  },
  dateRow: { display: 'flex', alignItems: 'center', gap: '5px' },
  authorDate: { fontSize: '11px', color: 'var(--text-muted)' },
  editedTag: { fontSize: '10px', color: 'var(--text-muted)', fontStyle: 'italic' },
  contribDot: {
    width: '6px', height: '6px', borderRadius: '50%',
    background: 'var(--accent-text)', display: 'inline-block',
  },
  adminTag: {
    fontSize: '9px', fontWeight: 700, textTransform: 'uppercase' as const,
    letterSpacing: '0.5px', color: '#fb7185',
    background: 'rgba(251,113,133,0.12)', padding: '1px 6px', borderRadius: '4px',
  },
  badgeStrip: { display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '2px' },
  miniBadge: {
    fontSize: '11px', lineHeight: 1, padding: '2px 4px', borderRadius: '5px',
  },
  actions: { display: 'flex', gap: 'var(--s-1)', flexWrap: 'wrap' as const, justifyContent: 'flex-end' },
  voteBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)',
    background: 'transparent', border: '1px solid',
    borderRadius: 'var(--r-sm)', padding: '6px 11px',
    cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), color var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring)',
  },
  actionBtn: {
    background: 'transparent', border: '1px solid var(--border)',
    color: 'var(--text-2)', borderRadius: 'var(--r-sm)',
    width: '30px', height: '30px',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), color var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth)',
  },
  actionBtnSmall: {
    background: 'transparent', border: 'none',
    color: 'var(--text-muted)', cursor: 'pointer',
    padding: '3px 6px',
    transition: 'color var(--d-base) var(--ease-smooth)',
  },
  postBody: {
    fontSize: 'var(--t-base)', lineHeight: 'var(--lh-relax)', color: 'var(--text-2)',
    whiteSpace: 'pre-wrap' as const,
  },

  editForm: {
    display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px',
  },

  repliesHead: {
    display: 'flex', alignItems: 'center', gap: '7px',
    fontSize: '13px', fontWeight: 600, color: 'var(--text)',
    margin: '24px 0 12px',
  },
  repliesList: { display: 'flex', flexDirection: 'column', gap: '10px' },
  replyThread: { display: 'flex', flexDirection: 'column' as const, gap: '8px' },
  replyChildrenWrap: {
    display: 'flex', flexDirection: 'column' as const, gap: '8px',
    marginLeft: 'clamp(24px, 5vw, 40px)',
    paddingLeft: '14px',
    borderLeft: '2px solid var(--border)',
  } as React.CSSProperties,
  replyToBtn: {
    background: 'transparent', border: 'none', cursor: 'pointer',
    color: 'var(--accent-text)',
    fontSize: '12px', fontWeight: 600, fontFamily: 'inherit',
    padding: '4px 0',
    marginTop: '4px',
    alignSelf: 'flex-start',
  },
  childReplyForm: {
    marginTop: '8px', padding: '10px 12px',
    background: 'var(--bg-2)',
    border: '1px solid var(--border)',
    borderRadius: '10px',
    display: 'flex', flexDirection: 'column' as const, gap: '8px',
  },
  childReplyTextarea: {
    width: '100%', padding: '8px 10px',
    fontFamily: 'inherit', fontSize: '13px', lineHeight: 1.55,
    color: 'var(--text)', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: '8px',
    resize: 'vertical' as const, minHeight: '60px',
  },
  childReplyActions: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
  },

  proStatsTxt: {
    fontSize: '11px', color: 'var(--text-muted)',
    background: 'var(--bg)', border: '1px solid var(--border)',
    padding: '2px 8px', borderRadius: '999px',
    display: 'inline-block', width: 'fit-content',
  },
  proStatsPill: {
    fontSize: '11px', color: 'var(--text-muted)',
    background: 'var(--bg)', border: '1px solid var(--border)',
    padding: '1px 7px', borderRadius: '999px',
  },
  acceptedBadge: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    fontSize: '11px', fontWeight: 700, letterSpacing: '0.4px',
    color: 'var(--success-1)',
    background: 'rgba(16,185,129,0.12)',
    border: '1px solid rgba(16,185,129,0.3)',
    padding: '3px 8px', borderRadius: '999px',
    marginBottom: '6px',
    textTransform: 'uppercase' as const,
  },
  replyCard: {
    display: 'flex', gap: 'var(--s-3)',
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)', padding: 'var(--s-4)',
    transition: 'border-color var(--d-base) var(--ease-smooth), box-shadow var(--d-base) var(--ease-smooth)',
  },
  replyMeta: {
    display: 'flex', alignItems: 'center', gap: 'var(--s-2)',
    marginBottom: 'var(--s-2)', flexWrap: 'wrap' as const,
  },
  replyBody: {
    fontSize: 'var(--t-sm)', lineHeight: 'var(--lh-relax)', color: 'var(--text-2)',
    whiteSpace: 'pre-wrap' as const,
  },

  empty: {
    background: 'var(--surface)', border: '1px dashed var(--border-2)',
    borderRadius: 'var(--r-lg)', padding: 'var(--s-6)', textAlign: 'center' as const,
  },

  replyForm: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)', padding: 'var(--s-5)', marginTop: 'var(--s-5)',
    display: 'flex', flexDirection: 'column' as const, gap: 'var(--s-2)',
    transition: 'border-color var(--d-base) var(--ease-smooth)',
  },
  label: { fontSize: '12px', fontWeight: 600, color: 'var(--text-2)' },
  helper: { fontSize: '11px', color: 'var(--text-muted)', margin: 0 },
  select: {
    background: 'var(--bg)', color: 'var(--text)',
    border: '1px solid var(--border)', borderRadius: '8px',
    padding: '9px 12px', fontSize: '13px',
  },
  input: {
    background: 'var(--bg)', color: 'var(--text)',
    border: '1px solid var(--border)', borderRadius: '8px',
    padding: '10px 12px', fontSize: '14px',
  },
  textarea: {
    background: 'var(--bg)', color: 'var(--text)',
    border: '1px solid var(--border)', borderRadius: '8px',
    padding: '12px', fontSize: '14px', resize: 'vertical',
    fontFamily: 'inherit', lineHeight: 1.6,
  },
  error: {
    color: '#fb7185', fontSize: '12px', margin: 0,
    background: 'rgba(251,113,133,0.08)',
    padding: '6px 10px', borderRadius: '6px',
    border: '1px solid rgba(251,113,133,0.2)',
  },
  formActions: { display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' },
  btnGhost: {
    background: 'transparent', color: 'var(--text-2)',
    border: '1px solid var(--border)', borderRadius: '8px',
    padding: '8px 16px', fontSize: '13px', cursor: 'pointer',
  },
  btnGhostSmall: {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    background: 'transparent', color: 'var(--text-2)',
    border: '1px solid var(--border)', borderRadius: '6px',
    padding: '5px 10px', fontSize: '12px', cursor: 'pointer',
  },
  btnPrimary: {
    background: 'var(--accent-text)', color: 'var(--bg)',
    border: 'none', borderRadius: '8px',
    padding: '9px 18px', fontSize: '13px', fontWeight: 700, cursor: 'pointer',
  },
  btnPrimarySmall: {
    display: 'inline-flex', alignItems: 'center', gap: '4px',
    background: 'var(--accent-text)', color: 'var(--bg)',
    border: 'none', borderRadius: '6px',
    padding: '5px 12px', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
  },
}
