'use client'

// Question sur une leçon, écrite comme une lettre (24/12/2026). Styles dans
// LessonFin (LF_CSS). Les questions sont lisibles par tous les membres.
import { useState, useEffect, useRef, useTransition } from 'react'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import RelativeTime from '@/components/ui/RelativeTime'
import { listLessonComments, postLessonComment, deleteLessonComment } from '@/app/dashboard/formations/actions'

interface Comment {
  id: string
  user_id: string
  parent_id: string | null
  content: string
  display_name: string | null
  author_role: string
  created_at: string
}

const DEBUTS = ['Je n\'ai pas compris ', 'Dans mon cas, ', 'Tu aurais un exemple pour ']

export default function LessonComments({ formationId, lessonId, currentUserId, defaultDisplayName }: {
  formationId: string; lessonId: number; currentUserId?: string | null; defaultDisplayName?: string
}) {
  const [comments, setComments] = useState<Comment[]>([])
  const [content, setContent] = useState('')
  const [displayName, setDisplayName] = useState(defaultDisplayName ?? '')
  const [envoye, setEnvoye] = useState(false)
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()
  const { confirm, dialog } = useConfirm()
  const zone = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    let actif = true
    listLessonComments(formationId, lessonId).then(res => { if (actif) setComments(res.comments) }).catch(() => null)
    return () => { actif = false }
  }, [formationId, lessonId])

  function commencer(debut: string) {
    // Change d'amorce sans effacer ce qui est déjà écrit
    const ancien = DEBUTS.find(d => content.startsWith(d))
    const v = debut + (ancien ? content.slice(ancien.length) : content)
    setContent(v)
    requestAnimationFrame(() => { zone.current?.focus(); zone.current?.setSelectionRange(v.length, v.length) })
  }

  function envoyer(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setError('')
    startTransition(async () => {
      const res = await postLessonComment({ formationId, lessonId, content: content.trim(), displayName: displayName.trim() || undefined })
        .catch(() => ({ error: 'reseau', comment: undefined }))
      if (res.error || !res.comment) { setError('Ta question n\'est pas partie. Réessaie dans un instant.'); return }
      setComments(prev => [...prev, res.comment as Comment])
      setContent(''); setEnvoye(true)
    })
  }

  async function supprimer(id: string) {
    if (!await confirm({ message: 'Supprimer ta question ?', confirmLabel: 'Supprimer', danger: true })) return
    startTransition(async () => {
      const res = await deleteLessonComment(id)
      if (!res.error) setComments(prev => prev.filter(c => c.id !== id))
    })
  }

  return (
    <>
      {!currentUserId ? <div className="lf-papier">Connecte-toi pour poser une question.</div>
        : envoye ? (
          <div className="lf-papier lf-ok" role="status" style={{ padding: '26px' }}>
            <b>Ta question est publiée</b>
            <p>Elle est juste en dessous, et les autres membres peuvent la lire.</p>
            <button type="button" onClick={() => setEnvoye(false)}>En écrire une autre</button>
          </div>
        ) : (
          <form className="lf-papier" onSubmit={envoyer}>
            <div className="lf-debuts">
              {DEBUTS.map(d => <button key={d} type="button" onClick={() => commencer(d)}>{d.trim().replace(/,$/, '')}…</button>)}
            </div>
            <textarea ref={zone} aria-label="Ma question sur cette leçon" value={content} onChange={e => setContent(e.target.value)} rows={5} maxLength={4000} placeholder="Écris ta question ici…" />
            <div className="lf-bas">
              <label>Signé <input type="text" value={displayName} maxLength={60} onChange={e => setDisplayName(e.target.value)} placeholder="ton prénom" /></label>
              <button type="submit" className="lf-env" disabled={!content.trim() || isPending}>{isPending ? 'Envoi…' : 'Envoyer'}</button>
              <span className="lf-vu">Les autres membres pourront lire ta question.</span>
            </div>
            {error && <p className="lf-err" role="alert">{error}</p>}
          </form>
        )}

      {comments.length > 0 && (
        <div className="lf-lues">
          <h3>{comments.length > 1 ? `${comments.length} messages sur cette leçon` : 'Un message sur cette leçon'}</h3>
          <ul className="lf-lues" style={{ margin: 0 }}>
            {comments.map(c => (
              <li key={c.id}>
                <div>
                  <b>{c.display_name ?? 'Un membre'}</b>
                  {(c.author_role === 'author' || c.author_role === 'admin') && <em>Auteur</em>}
                  <RelativeTime iso={c.created_at} />
                  {currentUserId === c.user_id && <button type="button" onClick={() => supprimer(c.id)}>Supprimer</button>}
                </div>
                <p>{c.content}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {dialog}
    </>
  )
}
