'use client'

import { useState, useMemo, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Copy, Check, House, FloppyDisk, Trash, BookmarkSimple, Plus, Warning, ThumbsUp, ChatCircle, ShareFat, PencilSimple, GlobeHemisphereWest, CaretDown } from '@phosphor-icons/react/dist/ssr'
import { cardTitle } from '@/lib/ui/surface'
import { saveFacebookPost, deleteFacebookPost } from './actions'
import { markStepIfNotYet } from '@/lib/onboarding/client'
import InlineStyle from '@/components/ui/InlineStyle'
import { useConfirm } from '@/components/ui/ConfirmDialog'

interface Template { id: string; title: string; content: string }
interface Logement { id: string; nom: string; lien_driing: string | null }
interface SavedPost { id: string; logement_id: string | null; title: string; content: string }

interface Props {
  templates: Template[]
  logements: Logement[]
  savedPosts: SavedPost[]
  /** Nombre de groupes rejoints (pour « colle-le dans tes N groupes ») */
  joinedCount?: number
}

// Remplace les variables connues du gabarit (lien Driing) par les vraies données.
// Les autres variables ([VILLE], [PRÉNOM]…) restent à la charge de l'hôte dans le textarea.
function applyVariables(content: string, lienDriing: string | null): string {
  if (!lienDriing) return content
  return content.replace(/\[LIEN_ANNONCE_DRIING\]/g, lienDriing)
}

export default function FacebookTemplatesSection({ templates, logements, savedPosts, joinedCount = 0 }: Props) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const { confirm: ask, dialog } = useConfirm()

  // Logement par défaut : le premier qui a un lien Driing, sinon le premier tout court.
  const defaultLogementId = useMemo(() => {
    const withLink = logements.find(l => l.lien_driing)
    return withLink?.id ?? logements[0]?.id ?? null
  }, [logements])

  const [selectedLogementId, setSelectedLogementId] = useState<string | null>(defaultLogementId)

  const selectedLogement = useMemo(
    () => logements.find(l => l.id === selectedLogementId) ?? null,
    [selectedLogementId, logements],
  )

  // Posts sauvegardés pour le logement courant.
  const savedForLogement = useMemo(() => {
    return savedPosts.filter(p => p.logement_id === selectedLogementId)
  }, [savedPosts, selectedLogementId])

  // editingPostId = id du post sauvegardé en cours d'édition. null = brouillon (nouveau).
  const [editingPostId, setEditingPostId] = useState<string | null>(
    savedForLogement[0]?.id ?? null,
  )
  // lastLoadedTemplateId = id du dernier template d'inspiration piché.
  // Sert uniquement à highlighter visuellement la chip dans la rangée inspiration.
  const [lastLoadedTemplateId, setLastLoadedTemplateId] = useState<string | null>(null)
  const [postTitle, setPostTitle] = useState('Mon post')
  const [postContent, setPostContent] = useState('')
  const [copied, setCopied] = useState(false)
  // Carte compacte par défaut (aperçu + « Copier ») : l'éditeur complet
  // prenait tout le haut de la page et cachait les groupes (sept. 2026).
  const [editorOpen, setEditorOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  // Aperçu replié à ~9 lignes, « Voir plus » comme sur Facebook
  const [expanded, setExpanded] = useState(false)

  const editingPost = useMemo(
    () => savedPosts.find(p => p.id === editingPostId) ?? null,
    [editingPostId, savedPosts],
  )

  // À chaque changement de logement, on bascule sur le premier saved du logement,
  // ou sur un brouillon si aucun saved n'existe.
  useEffect(() => {
    const first = savedForLogement[0]
    if (first) {
      setEditingPostId(first.id)
      setPostTitle(first.title)
      setPostContent(first.content)
    } else {
      setEditingPostId(null)
      setPostTitle('Mon post')
      const firstTpl = templates[0]
      setPostContent(firstTpl ? applyVariables(firstTpl.content, selectedLogement?.lien_driing ?? null) : '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLogementId])

  function selectSavedPost(post: SavedPost) {
    setEditingPostId(post.id)
    setLastLoadedTemplateId(null)
    setPostTitle(post.title)
    setPostContent(post.content)
    setSaveError(null)
  }

  function startNewDraft() {
    setEditingPostId(null)
    setLastLoadedTemplateId(null)
    setPostTitle('Mon post')
    setPostContent('')
    setSaveError(null)
  }

  function loadTemplate(tpl: Template) {
    // Bascule en mode brouillon avec le contenu ET le titre de l'inspiration.
    // L'utilisateur peut ensuite tweaker et 'Sauvegarder' → ça créera un nouveau
    // post sauvegardé (pas écrasement du saved courant).
    setEditingPostId(null)
    setLastLoadedTemplateId(tpl.id)
    setEditorOpen(true)
    setPostTitle(tpl.title)
    setPostContent(applyVariables(tpl.content, selectedLogement?.lien_driing ?? null))
    setSaveError(null)
    void markStepIfNotYet('fb_template_chosen')
  }

  // Depuis l'aperçu : change le style sans ouvrir l'éditeur
  function loadTemplateInPlace(tpl: Template) {
    setEditingPostId(null)
    setLastLoadedTemplateId(tpl.id)
    setPostTitle(tpl.title)
    setPostContent(applyVariables(tpl.content, selectedLogement?.lien_driing ?? null))
    setExpanded(false)
    setSaveError(null)
    void markStepIfNotYet('fb_template_chosen')
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(postContent)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  async function handleSave() {
    if (!postContent.trim()) return
    setSaving(true)
    setSaveError(null)
    const res = await saveFacebookPost({
      postId: editingPostId,
      logementId: selectedLogementId,
      title: postTitle.trim() || 'Mon post',
      content: postContent,
    })
    setSaving(false)
    if (res.error) {
      setSaveError(res.error)
      return
    }
    // Si c'était une création, on garde le postId retourné pour rester en mode édition.
    if (!editingPostId && (res as any).postId) {
      setEditingPostId((res as any).postId)
    }
    setSavedFlash(true)
    setTimeout(() => setSavedFlash(false), 1800)
    startTransition(() => router.refresh())
  }

  async function handleDelete() {
    if (!editingPost) return
    if (!(await ask({ message: `Supprimer le post « ${editingPost.title} » ?`, confirmLabel: 'Supprimer', danger: true }))) return
    const res = await deleteFacebookPost(editingPost.id)
    if (res.error) {
      setSaveError(res.error)
      return
    }
    // Reset sur le suivant ou nouveau brouillon
    const remaining = savedForLogement.filter(p => p.id !== editingPost.id)
    if (remaining[0]) {
      selectSavedPost(remaining[0])
    } else {
      startNewDraft()
    }
    startTransition(() => router.refresh())
  }

  if (templates.length === 0) return null

  const hasLogements = logements.length > 0
  const noLinkOnSelected = selectedLogement && !selectedLogement.lien_driing

  return (
    <>
    {dialog}
    <section className="jm-block" style={s.wrap}>
      {/* En-tête : titre de bloc + accès à l'éditeur (refait le 08/12/2026,
          Jason : « la partie post prêt à publier est laide, ça ne donne pas
          envie »). L'aperçu imite un post du fil Facebook, aux couleurs de
          la marque (pas de bleu). */}
      <div style={s.header}>
        <h2 style={cardTitle}>Ton post prêt à publier</h2>
        <button type="button" onClick={() => setEditorOpen(v => !v)} style={s.editLink}>
          <PencilSimple size={13} weight="bold" /> {editorOpen ? 'Aperçu' : 'Personnaliser'}
        </button>
      </div>

      {!editorOpen && (
        <>
          {logements.length > 1 && (
            <label style={s.logementPick}>
              <House size={14} weight="fill" color="var(--accent-text)" />
              <select
                value={selectedLogementId ?? ''}
                onChange={e => { setSelectedLogementId(e.target.value || null); setExpanded(false) }}
                style={s.logementSelect}
                aria-label="Logement du post"
              >
                {logements.map(l => <option key={l.id} value={l.id}>{l.nom}</option>)}
              </select>
              <CaretDown size={12} color="var(--text-3)" style={{ pointerEvents: 'none', marginLeft: -22 }} />
            </label>
          )}

          <article style={s.fbPost}>
            <div style={s.fbHead}>
              <span style={s.fbAvatar}>{(selectedLogement?.nom ?? 'T').trim().charAt(0).toUpperCase()}</span>
              <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <strong style={s.fbName}>{selectedLogement?.nom ?? 'Ton logement'}</strong>
                <span style={s.fbMeta}>À l&apos;instant · <GlobeHemisphereWest size={11} /></span>
              </span>
            </div>
            <div style={{ ...s.fbText, ...(expanded ? {} : s.fbTextClamp) }}>
              {postContent || 'Choisis un style ci-dessous pour démarrer ton post.'}
            </div>
            {postContent.length > 320 && (
              <button type="button" onClick={() => setExpanded(v => !v)} style={s.moreBtn}>
                {expanded ? 'Voir moins' : 'Voir plus'}
              </button>
            )}
            <div style={s.fbBar} aria-hidden>
              <span style={s.fbAct}><ThumbsUp size={15} /> J&apos;aime</span>
              <span style={s.fbAct}><ChatCircle size={15} /> Commenter</span>
              <span style={s.fbAct}><ShareFat size={15} /> Partager</span>
            </div>
          </article>

          {noLinkOnSelected && (
            <div style={s.previewWarn}>
              <Warning size={14} weight="fill" style={{ flexShrink: 0 }} />
              <span>
                Ton lien Driing manque.{' '}
                <Link href={`/dashboard/logements/${selectedLogement.id}`} style={s.warningLink}>Ajoute-le au logement</Link>
                {' '}pour qu&apos;il se remplisse tout seul.
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            disabled={!postContent.trim()}
            style={{ ...s.bigCopy, ...(copied ? s.bigCopyDone : {}) }}
          >
            {copied ? <Check size={16} weight="bold" /> : <Copy size={16} weight="bold" />}
            {copied ? 'Copié, colle-le dans un groupe' : 'Copier le post'}
          </button>
          <p style={s.copyHint}>
            {joinedCount > 0
              ? `Colle-le dans tes ${joinedCount} groupe${joinedCount > 1 ? 's' : ''}, puis réponds aux messages en direct.`
              : 'Rejoins un groupe à gauche, colle ton post, puis réponds aux messages en direct.'}
          </p>

          {templates.length > 1 && (
            <div style={s.styleBox}>
              <span style={s.chipsLabel}>Changer de style</span>
              <div style={s.chipsRow}>
                {templates.slice(0, 6).map(t => {
                  const active = t.id === lastLoadedTemplateId
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => { loadTemplateInPlace(t) }}
                      style={{ ...s.styleChip, ...(active ? s.styleChipOn : {}) }}
                    >
                      {t.title}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}

      {editorOpen && (<>
      {/* Sélecteur logement */}
      {hasLogements ? (
        <label style={s.field}>
          <span style={s.fieldLabel}>Logement</span>
          <select
            value={selectedLogementId ?? ''}
            onChange={e => setSelectedLogementId(e.target.value || null)}
            style={s.select}
          >
            {logements.map(l => (
              <option key={l.id} value={l.id}>
                {l.nom}{!l.lien_driing ? ' (sans lien Driing)' : ''}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <div style={s.warningBox}>
          <House size={14} />
          <span>
            Aucun logement enregistré.{' '}
            <Link prefetch={false} href="/dashboard/logements?new=1" style={s.warningLink}>Crée-en un</Link>
            {' '}pour pré-remplir tes posts.
          </span>
        </div>
      )}

      {/* Section 1 : Mes posts sauvegardés (+ chip Nouveau) */}
      <div>
        <div style={s.chipsLabel}>Mes posts pour ce logement</div>
        <div style={s.chipsRow}>
          {savedForLogement.map(post => {
            const active = post.id === editingPostId
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => selectSavedPost(post)}
                style={{
                  ...s.chip,
                  // Vert fonce Jason Marinho (--green: #004C3F) en actif,
                  // outline vert fonce discret en inactif. Remplace l'ancien
                  // vert clair mint (var(--success-1) = #34D399) qui n'etait
                  // pas dans la palette de la marque.
                  background: active ? 'var(--green)' : 'transparent',
                  border: `1px solid ${active ? 'var(--green)' : 'rgba(0,76,63,0.35)'}`,
                  color: active ? '#fff' : 'var(--text-2)',
                  fontWeight: 600,
                }}
                title={post.title}
              >
                <BookmarkSimple size={11} weight="fill" />
                {post.title}
              </button>
            )
          })}
          <button
            type="button"
            onClick={startNewDraft}
            style={{
              ...s.chip,
              background: editingPostId === null ? 'var(--accent-bg-2)' : 'var(--surface)',
              border: `1px dashed ${editingPostId === null ? 'var(--accent-border-2)' : 'var(--border)'}`,
              color: editingPostId === null ? 'var(--accent-text)' : 'var(--text-2)',
              fontWeight: editingPostId === null ? 600 : 400,
            }}
            title="Démarrer un nouveau brouillon"
          >
            <Plus size={11} weight="bold" />
            Nouveau
          </button>
        </div>
      </div>

      {/* Section 2 : Inspirations templates — carrousel horizontal sur mobile */}
      <div>
        <div style={s.chipsLabel}>Pioche un style pour t'inspirer</div>
        <div style={s.chipsRow} className="fb-inspirations-row">
          <InlineStyle css={`
            @media (max-width: 640px) {
              .fb-inspirations-row {
                flex-wrap: nowrap !important;
                overflow-x: auto;
                scroll-snap-type: x mandatory;
                padding-bottom: 6px;
                -webkit-overflow-scrolling: touch;
              }
              .fb-inspirations-row > button {
                scroll-snap-align: start;
                flex-shrink: 0;
              }
              .fb-inspirations-row::-webkit-scrollbar { height: 3px; }
              .fb-inspirations-row::-webkit-scrollbar-thumb {
                background: var(--border-2); border-radius: 999px;
              }
            }
          `} />
          {templates.map(t => {
            const active = t.id === lastLoadedTemplateId
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => loadTemplate(t)}
                style={{
                  ...s.chip,
                  background: active ? 'var(--accent-bg-2)' : 'var(--surface)',
                  border: `1px solid ${active ? 'var(--accent-border-2)' : 'var(--border)'}`,
                  color: active ? 'var(--accent-text)' : 'var(--text-2)',
                  fontWeight: active ? 600 : 400,
                }}
                title={`Charger : ${t.title}`}
              >
                {t.title}
              </button>
            )
          })}
        </div>
      </div>

      {/* Hint si lien Driing manquant */}
      {noLinkOnSelected && (
        <div style={s.hintBox}>
          <span>
            <strong style={{ color: 'var(--text)' }}>Lien Driing manquant</strong> sur ce logement.{' '}
            <Link href={`/dashboard/logements/${selectedLogement.id}`} style={s.warningLink}>
              Renseigne-le
            </Link>
            {' '}pour qu'il se remplisse tout seul dans le post.
          </span>
        </div>
      )}

      {/* Input titre du post */}
      <label style={s.field}>
        <span style={s.fieldLabel}>Titre du post</span>
        <input
          type="text"
          value={postTitle}
          onChange={e => setPostTitle(e.target.value)}
          placeholder="Mon post"
          style={s.input}
          maxLength={60}
        />
      </label>

      {/* Textarea contenu */}
      <textarea
        value={postContent}
        onChange={e => setPostContent(e.target.value)}
        style={s.textarea}
        rows={12}
        spellCheck={false}
        placeholder="Écris ton post Facebook ici, ou pioche un style ci-dessus pour démarrer."
      />

      {/* Message d'erreur */}
      {saveError && (
        <div style={s.errorBox}>
          <Warning size={14} />
          <span>
            Impossible de sauvegarder : {saveError}.
            {saveError.includes('does not exist') || saveError.includes('relation') ? (
              <> Applique la migration <code style={s.code}>user_facebook_posts</code> sur Supabase et réessaie.</>
            ) : null}
          </span>
        </div>
      )}

      {/* Footer : hint + boutons */}
      <div style={s.editorFooter}>
        <span style={s.footerHint}>
          Personnalise les zones <code style={s.code}>[entre crochets]</code>, sauvegarde, puis copie.
        </span>
        <div style={s.actionsRow}>
          {editingPost && (
            <button
              type="button"
              onClick={handleDelete}
              style={s.deleteBtn}
              title={`Supprimer "${editingPost.title}"`}
            >
              <Trash size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={!postContent.trim() || saving}
            style={{
              ...s.saveBtn,
              background: savedFlash ? 'var(--success-1)' : 'transparent',
              color: savedFlash ? '#fff' : 'var(--text-2)',
              border: `1px solid ${savedFlash ? 'var(--success-1)' : 'var(--border-2)'}`,
            }}
            title={editingPostId ? 'Mettre à jour ce post' : 'Sauvegarder comme nouveau post'}
          >
            {savedFlash ? <Check size={13} weight="bold" /> : <FloppyDisk size={13} weight="bold" />}
            {savedFlash ? 'Sauvegardé' : (editingPostId ? 'Mettre à jour' : 'Sauvegarder')}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!postContent.trim()}
            style={{
              ...s.copyBtn,
              background: copied ? 'var(--success-1)' : 'var(--accent-text)',
              color: copied ? '#fff' : 'var(--bg)',
            }}
          >
            {copied ? <Check size={14} weight="bold" /> : <Copy size={14} weight="bold" />}
            {copied ? 'Copié !' : 'Copier le post'}
          </button>
        </div>
      </div>
      <button type="button" onClick={() => setEditorOpen(false)} style={s.collapseBtn}>
        Réduire l&apos;éditeur
      </button>
      </>)}
    </section>
    </>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', gap: '12px' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' },
  editLink: {
    display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', padding: 0,
    cursor: 'pointer', fontFamily: 'inherit', fontSize: '13px', fontWeight: 600, color: 'var(--accent-text)',
  },
  logementPick: { position: 'relative', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 0 0 12px', borderRadius: '10px', background: 'var(--tile-bg)', border: '1px solid var(--line-soft)' },
  logementSelect: {
    flex: 1, minWidth: 0, appearance: 'none', WebkitAppearance: 'none', background: 'transparent', border: 'none', outline: 'none',
    padding: '9px 30px 9px 0', fontFamily: 'inherit', fontSize: '13.5px', fontWeight: 600, color: 'var(--text)', cursor: 'pointer',
  },
  fbPost: {
    background: 'var(--panel-bg)', border: '1px solid var(--line-soft)', borderRadius: '14px',
    boxShadow: '0 1px 2px rgba(0,0,0,.04), 0 6px 18px rgba(0,0,0,.05)', overflow: 'hidden',
  },
  fbHead: { display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 16px 8px' },
  fbAvatar: {
    width: '38px', height: '38px', borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    background: 'linear-gradient(135deg, var(--accent-text), #2f7d5b)', color: '#fff', fontFamily: 'var(--font-fraunces), serif', fontSize: '17px',
    boxShadow: '0 0 0 2px var(--panel-bg), 0 0 0 4px rgba(255,213,107,0.55)',
  },
  fbName: { fontSize: '14px', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  fbMeta: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--text-3)' },
  fbText: {
    // overflowWrap : un lien long dans le post sortait de l'aperçu à 320 px (20/11/2026)
    padding: '2px 16px 10px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: '14px', lineHeight: 1.55, color: 'var(--text)',
  },
  fbTextClamp: {
    maxHeight: '200px', overflow: 'hidden',
    maskImage: 'linear-gradient(180deg, #000 72%, transparent)', WebkitMaskImage: 'linear-gradient(180deg, #000 72%, transparent)',
  },
  moreBtn: {
    display: 'block', margin: '-4px 16px 10px', padding: 0, background: 'none', border: 'none', cursor: 'pointer',
    fontFamily: 'inherit', fontSize: '13px', fontWeight: 700, color: 'var(--text-2)',
  },
  fbBar: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', borderTop: '1px solid var(--line-soft)', margin: '0 12px', padding: '4px 0' },
  fbAct: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '7px 0', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-3)' },
  bigCopy: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%',
    padding: '13px 18px', borderRadius: '12px', border: '1px solid var(--accent-text)', background: 'var(--accent-text)', color: 'var(--bg)',
    fontFamily: 'inherit', fontSize: '14.5px', fontWeight: 700, cursor: 'pointer', transition: 'background .15s ease, color .15s ease',
  },
  bigCopyDone: { background: 'var(--accent-bg-2)', color: 'var(--accent-text)', border: '1px solid var(--accent-border-2)' },
  copyHint: { margin: '-4px 0 0', fontSize: '12.5px', color: 'var(--text-3)', textAlign: 'center', lineHeight: 1.45 },
  styleBox: { display: 'flex', flexDirection: 'column', paddingTop: '12px', borderTop: '1px solid var(--line-soft)' },
  styleChip: {
    padding: '6px 12px', borderRadius: '999px', fontFamily: 'inherit', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer',
    background: 'var(--tile-bg)', border: '1px solid var(--line-soft)', color: 'var(--text-2)',
  },
  styleChipOn: { background: 'rgba(255,213,107,0.22)', border: '1px solid rgba(214,158,46,0.45)', color: 'var(--text)', fontWeight: 600 },

  field: { display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 },
  fieldLabel: { fontSize: '11px', fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.4px' },
  select: {
    padding: '9px 12px', borderRadius: '10px',
    border: '1px solid var(--border)', background: 'var(--bg-2)',
    color: 'var(--text)', fontSize: '13.5px', fontFamily: 'inherit',
    cursor: 'pointer',
  },
  input: {
    padding: '9px 12px', borderRadius: '10px',
    border: '1px solid var(--border)', background: 'var(--bg-2)',
    color: 'var(--text)', fontSize: '13.5px', fontFamily: 'inherit',
    outline: 'none',
  },

  warningBox: {
    padding: '10px 12px', borderRadius: '10px',
    background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
    fontSize: '12.5px', color: 'var(--text-2)',
    display: 'flex', alignItems: 'center', gap: '8px',
  },
  warningLink: { color: 'var(--accent-text)', textDecoration: 'underline', fontWeight: 500 },

  chipsLabel: {
    fontSize: '11px', fontWeight: 600, color: 'var(--text-3)',
    textTransform: 'uppercase', letterSpacing: '0.4px',
    marginBottom: '8px',
  },
  chipsRow: { display: 'flex', flexWrap: 'wrap', gap: '6px' },
  chip: {
    padding: '7px 12px', borderRadius: '100px',
    border: '1px solid', fontSize: '12.5px', fontFamily: 'inherit',
    cursor: 'pointer', transition: 'all 0.12s',
    display: 'inline-flex', alignItems: 'center', gap: '5px',
  },

  hintBox: {
    padding: '10px 12px', borderRadius: '10px',
    background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
    fontSize: '12.5px', color: 'var(--text-2)', lineHeight: 1.5,
  },

  errorBox: {
    padding: '10px 12px', borderRadius: '10px',
    background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.30)',
    fontSize: '12.5px', color: 'var(--danger)', lineHeight: 1.5,
    display: 'flex', alignItems: 'center', gap: '8px',
  },

  previewWarn: { display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(255,213,107,0.16)', fontSize: '12.5px', lineHeight: 1.45, color: 'var(--text-2)' },
  collapseBtn: {
    alignSelf: 'center', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
    fontSize: '12.5px', color: 'var(--text-3)', textDecoration: 'underline', textUnderlineOffset: '3px',
  },
  textarea: {
    width: '100%', minHeight: '220px',
    padding: '14px 16px', borderRadius: '12px',
    border: '1px solid var(--border)', background: 'var(--bg-2)',
    color: 'var(--text)', fontSize: '13.5px', fontFamily: 'inherit',
    lineHeight: 1.6, resize: 'vertical', outline: 'none',
    boxSizing: 'border-box',
  },

  editorFooter: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
    flexWrap: 'wrap',
  },
  footerHint: { fontSize: '11.5px', color: 'var(--text-3)' },
  code: {
    background: 'var(--surface-2)', padding: '1px 6px', borderRadius: '4px',
    fontSize: '11px', fontFamily: 'ui-monospace, monospace',
  },
  actionsRow: { display: 'flex', alignItems: 'center', gap: '8px' },
  saveBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '9px 14px', borderRadius: '10px',
    border: '1px solid var(--border-2)',
    fontSize: '12.5px', fontFamily: 'inherit', fontWeight: 500,
    cursor: 'pointer', transition: 'all 0.15s',
  },
  deleteBtn: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: '32px', height: '32px', borderRadius: '8px',
    border: '1px solid var(--border)', background: 'transparent',
    color: 'var(--text-3)', cursor: 'pointer',
    transition: 'all 0.15s',
  },
  copyBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '10px 18px', borderRadius: '10px', border: 'none',
    fontSize: '13px', fontFamily: 'inherit', fontWeight: 600,
    cursor: 'pointer', transition: 'all 0.15s',
  },
}
