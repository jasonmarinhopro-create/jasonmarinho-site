'use client'

import { useState, useTransition } from 'react'
import {
  Plus, Trash, PencilSimple, X, Check, ArrowClockwise,
  Eye, EyeSlash, CheckCircle, XCircle, Globe,
} from '@phosphor-icons/react/dist/ssr'
import { addActualite, updateActualite, deleteActualite, togglePublish } from './actions'
import AdminHero from '../_ui/AdminHero'
import { useConfirm } from '@/components/ui/ConfirmDialog'

interface Actualite {
  id: string
  title: string
  summary: string
  source_url: string | null
  category: string
  is_published: boolean
  published_at: string | null
  created_at: string
  read_time_minutes: number | null
  audience?: string[] | null
}

// Même palette que la page Actualités côté hôte (ActualitesView.tsx)
const CATEGORIES = [
  { value: 'reglementation',      label: 'Réglementation',      color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  { value: 'fiscalite',           label: 'Fiscalité',           color: 'var(--ton-ambre-fonce)', bg: 'rgba(255,213,107,0.20)' },
  { value: 'juridique',           label: 'Juridique',           color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  { value: 'plateformes',         label: 'Plateformes OTA',     color: '#C2344A', bg: 'rgba(224,71,91,0.10)' },
  { value: 'marche',              label: 'Marché',              color: 'var(--ton-rose)', bg: 'rgba(244,114,182,0.14)' },
  { value: 'outils',              label: 'Outils & Tech',       color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  { value: 'gites',               label: 'Gîtes & Meublés',     color: 'var(--ton-ambre-fonce)', bg: 'rgba(255,213,107,0.20)' },
  { value: 'chambres-hotes',      label: "Chambres d'hôtes",    color: 'var(--ton-rose)', bg: 'rgba(244,114,182,0.14)' },
  { value: 'conciergerie',        label: 'Conciergeries',       color: 'var(--ton-brun)', bg: 'rgba(139,109,94,0.14)' },
  { value: 'reservation-directe', label: 'Réserv. directe',     color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  { value: 'communes',            label: 'Communes & Villes',   color: 'var(--ton-brun)', bg: 'rgba(139,109,94,0.14)' },
  { value: 'driing',              label: 'Driing',              color: 'var(--ton-ambre-fonce)', bg: 'rgba(255,213,107,0.20)' },
  { value: 'photo-video',         label: 'Photo & vidéo',       color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  { value: 'menage',              label: 'Ménage',              color: 'var(--ton-rose)', bg: 'rgba(244,114,182,0.14)' },
  { value: 'entreprise',          label: 'Ton entreprise',      color: 'var(--ton-ambre-fonce)', bg: 'rgba(255,213,107,0.20)' },
  { value: 'general',             label: 'Général',             color: 'var(--ton-brun)', bg: 'rgba(139,109,94,0.14)' },
]

function getCat(value: string) {
  return CATEGORIES.find(c => c.value === value) ?? CATEGORIES[CATEGORIES.length - 1]
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function FeedbackPill({ type, msg }: { type: 'ok' | 'err'; msg: string }) {
  const color = type === 'ok' ? 'var(--accent-text)' : 'var(--danger)'
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontWeight: 500, color, background: `color-mix(in srgb, ${color} 8%, transparent)`, border: `1px solid color-mix(in srgb, ${color} 19%, transparent)`, padding: '4px 10px', borderRadius: '8px' }}>
      {type === 'ok' ? <CheckCircle size={13} weight="fill" /> : <XCircle size={13} weight="fill" />}
      {msg}
    </span>
  )
}

function ActualiteForm({
  defaultValues,
  onSubmit,
  onCancel,
  isPending,
  isEdit = false,
}: {
  defaultValues?: Partial<Actualite>
  onSubmit: (fd: FormData) => void
  onCancel?: () => void
  isPending: boolean
  isEdit?: boolean
}) {
  return (
    <form
      onSubmit={e => { e.preventDefault(); onSubmit(new FormData(e.currentTarget)) }}
      style={s.form}
    >
      {!isEdit && (
        <p style={s.formTitle}>Nouvel article</p>
      )}

      {/* Titre */}
      <div style={s.group}>
        <label style={s.label}>Titre *</label>
        <input
          name="title" required
          defaultValue={defaultValues?.title ?? ''}
          style={s.input}
          placeholder="Ex: Loi Le Meur 2025, Ce qui change pour les hôtes"
        />
      </div>

      {/* Catégorie */}
      <div style={s.group}>
        <label style={s.label}>Catégorie *</label>
        <select name="category" required defaultValue={defaultValues?.category ?? 'general'} style={{ ...s.input, cursor: 'pointer' }}>
          {CATEGORIES.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      {/* Pour qui (17/10/2026) : espace hôte, photographes / vidéastes, équipes de ménage */}
      <div style={s.group}>
        <label style={s.label}>Pour qui *</label>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 13.5 }}>
          {([['hote', 'Hôtes'], ['photographe', 'Photographes & vidéastes'], ['menage', 'Équipes de ménage']] as const).map(([v, l]) => (
            <label key={v} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input type="checkbox" name="audience" value={v} defaultChecked={(defaultValues?.audience?.length ? defaultValues.audience : ['hote']).includes(v)} />
              {l}
            </label>
          ))}
        </div>
      </div>

      {/* Résumé */}
      <div style={s.group}>
        <label style={s.label}>Résumé *</label>
        <textarea
          name="summary" required rows={4}
          defaultValue={defaultValues?.summary ?? ''}
          style={{ ...s.input, resize: 'vertical' as const, fontFamily: 'inherit', lineHeight: 1.55 }}
          placeholder="Résumé de l'actualité en 2–4 phrases..."
        />
      </div>

      {/* Source URL */}
      <div style={s.group}>
        <label style={s.label}>Lien source <span style={s.opt}>(optionnel)</span></label>
        <div style={{ position: 'relative' as const }}>
          <Globe size={15} style={{ position: 'absolute' as const, left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' as const }} />
          <input
            name="source_url" type="url"
            defaultValue={defaultValues?.source_url ?? ''}
            style={{ ...s.input, paddingLeft: '34px' }}
            placeholder="https://..."
          />
        </div>
      </div>

      {/* Temps de lecture */}
      <div style={s.group}>
        <label style={s.label}>Temps de lecture <span style={s.opt}>(minutes, optionnel)</span></label>
        <input
          name="read_time_minutes" type="number" min="1" max="30"
          defaultValue={defaultValues?.read_time_minutes ?? ''}
          style={{ ...s.input, maxWidth: '120px' }}
          placeholder="ex : 4"
        />
      </div>

      {/* Publié */}
      <div style={s.publishRow}>
        <label style={s.publishLabel}>
          <input
            type="checkbox"
            name="is_published"
            value="true"
            defaultChecked={defaultValues?.is_published ?? false}
            style={{ accentColor: 'var(--accent-text)', width: '15px', height: '15px', cursor: 'pointer' }}
          />
          Publier immédiatement
        </label>
      </div>

      {/* Actions */}
      <div style={s.formActions}>
        {onCancel && (
          <button type="button" onClick={onCancel} style={s.cancelBtn}>
            <X size={13} weight="bold" /> Annuler
          </button>
        )}
        <button type="submit" disabled={isPending} style={s.submitBtn}>
          {isPending
            ? <ArrowClockwise size={13} style={{ animation: 'spin 1s linear infinite' }} />
            : <Check size={13} weight="bold" />}
          {isEdit ? 'Enregistrer' : 'Créer l\'article'}
        </button>
      </div>
    </form>
  )
}

export default function ActualitesAdmin({ articles }: { articles: Actualite[] }) {
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const { confirm, dialog } = useConfirm()
  const [feedback, setFeedback] = useState<{ id: string; type: 'ok' | 'err'; msg: string } | null>(null)
  const [filterCat, setFilterCat] = useState('all')

  function notify(id: string, type: 'ok' | 'err', msg: string) {
    setFeedback({ id, type, msg })
    setTimeout(() => setFeedback(null), 3000)
  }

  function handleAdd(fd: FormData) {
    startTransition(async () => {
      const res = await addActualite(fd)
      if (res.success) { setShowForm(false); notify('add', 'ok', 'Article créé') }
      else notify('add', 'err', String(res.error))
    })
  }

  function handleUpdate(id: string, fd: FormData) {
    startTransition(async () => {
      const res = await updateActualite(id, fd)
      if (res.success) { setEditingId(null); notify(id, 'ok', 'Modifié') }
      else notify(id, 'err', String(res.error))
    })
  }

  async function handleDelete(id: string) {
    if (!(await confirm({ message: 'Supprimer cette actualité ? Pour la retirer sans la perdre, dépublie-la plutôt.', confirmLabel: 'Supprimer', danger: true }))) return
    startTransition(async () => {
      const res = await deleteActualite(id)
      if (res.success) notify(id, 'ok', 'Supprimé')
      else notify(id, 'err', String(res.error))
    })
  }

  function handleToggle(id: string, current: boolean) {
    startTransition(async () => {
      const res = await togglePublish(id, current)
      if (res.success) notify(id, 'ok', current ? 'Dépublié' : 'Publié')
      else notify(id, 'err', String(res.error))
    })
  }

  const filtered = filterCat === 'all' ? articles : articles.filter(a => a.category === filterCat)
  const publishedCount = articles.filter(a => a.is_published).length

  return (
    <div style={s.wrap}>

      {dialog}
      <AdminHero
        section="Actualités"
        title="Le fil de veille"
        em="de tes membres"
        desc="Ajoute, corrige ou masque les actualités de la page Actualités. La veille quotidienne en publie aussi automatiquement, doublons écartés."
      />

      {/* Stats bar */}
      <div style={s.statsBar} className="fade-up">
        <div style={s.statChip}>
          <span style={{ ...s.statNum, color: 'var(--text)' }}>{articles.length}</span>
          <span style={s.statLbl}>article{articles.length > 1 ? 's' : ''} au total</span>
        </div>
        <div style={s.statChip}>
          <span style={{ ...s.statNum, color: 'var(--accent-text)' }}>{publishedCount}</span>
          <span style={s.statLbl}>publiés</span>
        </div>
        <div style={s.statChip}>
          <span style={{ ...s.statNum, color: 'var(--ton-ambre)' }}>{articles.length - publishedCount}</span>
          <span style={s.statLbl}>brouillons</span>
        </div>

        <button
          onClick={() => { setShowForm(v => !v); setEditingId(null) }}
          style={s.addBtn}
        >
          {showForm ? <X size={14} weight="bold" /> : <Plus size={14} weight="bold" />}
          {showForm ? 'Annuler' : 'Nouvel article'}
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <div style={s.formWrap} className="glass-card fade-up">
          <ActualiteForm
            onSubmit={handleAdd}
            onCancel={() => setShowForm(false)}
            isPending={isPending}
          />
          {feedback?.id === 'add' && <div style={{ marginTop: '12px' }}><FeedbackPill type={feedback.type} msg={feedback.msg} /></div>}
        </div>
      )}

      {/* Category filter */}
      {articles.length > 0 && (
        <div style={s.filterRow} className="fade-up">
          {['all', ...CATEGORIES.map(c => c.value)].map(val => {
            const cat = val === 'all' ? null : getCat(val)
            const count = val === 'all' ? articles.length : articles.filter(a => a.category === val).length
            if (count === 0 && val !== 'all') return null
            return (
              <button
                key={val}
                onClick={() => setFilterCat(val)}
                style={{
                  ...s.filterBtn,
                  ...(filterCat === val
                    ? { background: cat ? cat.bg : 'var(--border)', color: cat ? cat.color : 'var(--text)', border: `1px solid ${cat ? `color-mix(in srgb, ${cat.color} 19%, transparent)` : 'var(--border-2)'}` }
                    : {}),
                }}
              >
                {val === 'all' ? 'Tout' : cat?.label} ({count})
              </button>
            )
          })}
        </div>
      )}

      {/* Articles list */}
      {articles.length === 0 ? (
        <div style={s.empty} className="glass-card fade-up">
          Aucun article pour le moment. Créez le premier avec le bouton ci-dessus.
        </div>
      ) : (
        <div style={s.list} className="fade-up">
          {filtered.map(article => {
            const cat = getCat(article.category)
            const isEditing = editingId === article.id

            return (
              <div key={article.id} style={s.item} className="glass-card">
                {isEditing ? (
                  <>
                    <ActualiteForm
                      defaultValues={article}
                      onSubmit={fd => handleUpdate(article.id, fd)}
                      onCancel={() => setEditingId(null)}
                      isPending={isPending}
                      isEdit
                    />
                    {feedback?.id === article.id && <div style={{ marginTop: '12px' }}><FeedbackPill type={feedback.type} msg={feedback.msg} /></div>}
                  </>
                ) : (
                  <>
                    <div style={s.itemHead}>
                      <div style={s.itemMeta}>
                        <span style={{ ...s.catBadge, color: cat.color, background: cat.bg, borderColor: `color-mix(in srgb, ${cat.color} 15%, transparent)` }}>
                          {cat.label}
                        </span>
                        {(article.audience ?? []).some(a => a !== 'hote') && (
                          <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-3)' }}>
                            Pour : {(article.audience ?? []).map(a => ({ hote: 'hôtes', photographe: 'photographes', menage: 'ménage' } as Record<string, string>)[a] ?? a).join(', ')}
                          </span>
                        )}
                        <span style={{ ...s.statusBadge, ...(article.is_published ? s.statusPublished : s.statusDraft) }}>
                          {article.is_published ? 'Publié' : 'Brouillon'}
                        </span>
                        <span style={s.dateText}>{formatDate(article.created_at)}</span>
                      </div>

                      <div style={s.itemActions}>
                        {feedback?.id === article.id
                          ? <FeedbackPill type={feedback.type} msg={feedback.msg} />
                          : (
                            <>
                              <button
                                onClick={() => handleToggle(article.id, article.is_published)}
                                disabled={isPending}
                                title={article.is_published ? 'Dépublier' : 'Publier'}
                                style={{ ...s.iconBtn, color: article.is_published ? 'var(--ton-ambre)' : 'var(--accent-text)' }}
                              >
                                {article.is_published ? <EyeSlash size={15} /> : <Eye size={15} />}
                              </button>
                              <button
                                onClick={() => setEditingId(article.id)}
                                style={{ ...s.iconBtn, color: 'var(--ton-brun)' }}
                                title="Modifier"
                              >
                                <PencilSimple size={15} />
                              </button>
                              <button
                                onClick={() => handleDelete(article.id)}
                                disabled={isPending}
                                style={{ ...s.iconBtn, color: 'var(--danger)' }}
                                title="Supprimer"
                              >
                                <Trash size={15} />
                              </button>
                            </>
                          )}
                      </div>
                    </div>

                    <h3 style={s.itemTitle}>{article.title}</h3>
                    <p style={s.itemSummary}>{article.summary}</p>
                    {article.source_url && (
                      <a href={article.source_url} target="_blank" rel="noopener noreferrer" style={s.itemSource}>
                        <Globe size={11} /> {article.source_url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
                      </a>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', gap: '24px' },

  pageIntro: {},
  pageTitle: { fontFamily: 'var(--font-fraunces), serif', fontSize: 'clamp(24px,3vw,36px)', fontWeight: 400, color: 'var(--text)', marginBottom: '6px' },
  pageDesc: { fontSize: '14px', fontWeight: 300, color: 'var(--text-3)' },

  statsBar: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' as const },
  statChip: { display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', padding: '8px 14px' },
  statNum: { fontFamily: 'var(--font-fraunces), serif', fontSize: '20px', fontWeight: 400, lineHeight: 1 },
  statLbl: { fontSize: '12px', color: 'var(--text-3)' },
  addBtn: { marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 16px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, background: 'var(--yellow)', color: 'var(--green-deep)', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' as const },

  formWrap: { padding: 'var(--s-6)', borderRadius: 'var(--r-xl)' },
  form: { display: 'flex', flexDirection: 'column' as const, gap: 'var(--s-4)' },
  formTitle: { fontSize: 'var(--t-sm)', fontWeight: 700, color: 'var(--text-2)', textTransform: 'uppercase' as const, letterSpacing: '0.6px', marginBottom: 'var(--s-1)' },
  group: { display: 'flex', flexDirection: 'column' as const, gap: 'var(--s-2)' },
  label: { fontSize: 'var(--t-xs)', fontWeight: 600, color: 'var(--text-2)' },
  opt: { fontWeight: 400, color: 'var(--text-muted)' },
  input: {
    background: 'var(--surface)', border: '1px solid var(--border-2)',
    borderRadius: 'var(--r-md)', padding: '11px 14px',
    fontSize: 'var(--t-sm)', color: 'var(--text)', fontFamily: 'var(--font-outfit), sans-serif',
    outline: 'none', width: '100%',
    transition: 'border-color var(--d-base) var(--ease-smooth), box-shadow var(--d-base) var(--ease-smooth)',
  },
  publishRow: { display: 'flex', alignItems: 'center' },
  publishLabel: {
    display: 'flex', alignItems: 'center', gap: 'var(--s-2)',
    fontSize: 'var(--t-sm)', fontWeight: 400, color: 'var(--text-2)', cursor: 'pointer',
  },
  formActions: { display: 'flex', gap: 'var(--s-2)', justifyContent: 'flex-end', paddingTop: 'var(--s-1)' },
  cancelBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)',
    padding: '8px 14px', borderRadius: 'var(--r-sm)',
    fontSize: 'var(--t-xs)', fontWeight: 600,
    background: 'var(--surface)', color: 'var(--text-2)',
    border: '1px solid var(--border)', cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth)',
  },
  submitBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)',
    padding: '9px 18px', borderRadius: 'var(--r-md)',
    fontSize: 'var(--t-xs)', fontWeight: 700,
    background: 'var(--yellow)', color: 'var(--green-deep)',
    border: 'none', cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring), box-shadow var(--d-base) var(--ease-smooth)',
  },

  filterRow: { display: 'flex', gap: 'var(--s-1)', flexWrap: 'wrap' as const },
  filterBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)',
    padding: '6px 13px', borderRadius: 'var(--r-pill)',
    fontSize: 'var(--t-xs)', fontWeight: 600, color: 'var(--text-2)',
    background: 'var(--surface)', border: '1px solid var(--border)',
    cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), color var(--d-base) var(--ease-smooth)',
  },

  empty: { padding: 'var(--s-12) var(--s-6)', textAlign: 'center' as const, fontSize: 'var(--t-base)', color: 'var(--text-muted)', borderRadius: 'var(--r-xl)' },
  list: { display: 'flex', flexDirection: 'column' as const, gap: 'var(--s-3)' },

  item: {
    padding: 'var(--s-5) var(--s-6)', borderRadius: 'var(--r-xl)',
    transition: 'border-color var(--d-base) var(--ease-smooth), box-shadow var(--d-base) var(--ease-smooth)',
  },
  itemHead: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--s-3)', marginBottom: 'var(--s-3)', flexWrap: 'wrap' as const },
  itemMeta: { display: 'flex', alignItems: 'center', gap: 'var(--s-2)', flexWrap: 'wrap' as const },
  catBadge: { fontSize: 'var(--t-xs)', fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase' as const, padding: '3px 9px', borderRadius: 'var(--r-pill)', border: '1px solid' },
  statusBadge: { fontSize: 'var(--t-xs)', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase' as const, padding: '3px 9px', borderRadius: 'var(--r-pill)', border: '1px solid' },
  statusPublished: { color: 'var(--accent-text)', background: 'var(--accent-bg)', borderColor: 'var(--accent-border)' },
  statusDraft: { color: 'var(--text-3)', background: 'var(--surface-2)', borderColor: 'var(--border)' },
  dateText: { fontSize: 'var(--t-xs)', color: 'var(--text-muted)', fontWeight: 500 },

  itemActions: { display: 'flex', alignItems: 'center', gap: 'var(--s-1)', flexShrink: 0 },
  iconBtn: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: '32px', height: '32px', borderRadius: 'var(--r-sm)',
    background: 'var(--surface-2)', border: '1px solid var(--border)',
    cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), color var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring)',
  },

  itemTitle: {
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: 'var(--t-lg)', fontWeight: 400, color: 'var(--text)',
    margin: '0 0 var(--s-2)', lineHeight: 'var(--lh-snug)',
    letterSpacing: 'var(--ls-snug)',
  },
  itemSummary: {
    fontSize: 'var(--t-sm)', fontWeight: 400, color: 'var(--text-2)',
    lineHeight: 'var(--lh-relax)', margin: '0 0 var(--s-3)',
  },
  itemSource: { display: 'inline-flex', alignItems: 'center', gap: 'var(--s-1)', fontSize: 'var(--t-xs)', color: 'var(--text-muted)', textDecoration: 'none' },
}
