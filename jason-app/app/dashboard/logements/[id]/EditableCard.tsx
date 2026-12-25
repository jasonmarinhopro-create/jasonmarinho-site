'use client'

import { ReactNode, createContext, useContext, useEffect, useRef, useState } from 'react'
import { PencilSimple, Check } from '@phosphor-icons/react/dist/ssr'

/** La fiche ouvre la rubrique directement en modification (pas de 2e bouton) */
export const EditDirect = createContext(false)

type Props = {
  title: ReactNode
  /** Une ligne sous le titre : à quoi sert la section */
  subtitle?: ReactNode
  /** Ancre de la carte (`#id`). `#modifier-<id>` ouvre directement le formulaire. */
  id?: string
  view: ReactNode
  edit: ReactNode
  onSave: () => Promise<{ error?: string } | void>
  onCancel?: () => void
  /** When true, the card has no value to display in view mode — show a CTA. */
  emptyView?: ReactNode
  hasValue?: boolean
  /** Libellé du bouton quand la section est vide (« Ajouter… ») */
  addLabel?: string
}

export function EditableCard({ title, subtitle, id, view, edit, onSave, onCancel, emptyView, hasValue = true, addLabel }: Props) {
  const [editing, setEditing] = useState(useContext(EditDirect))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!editing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing])

  // Lien « À compléter » de la fiche : #modifier-<id> ouvre le formulaire
  useEffect(() => {
    if (!id) return
    const open = () => {
      if (window.location.hash !== `#modifier-${id}`) return
      setEditing(true)
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      window.history.replaceState(null, '', `#${id}`)
    }
    open()
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [id])

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      const res = await onSave()
      if (res && 'error' in res && res.error) {
        setError(res.error)
        setSaving(false)
        return
      }
      setEditing(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 2200)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inattendue')
    }
    setSaving(false)
  }

  function handleCancel() {
    onCancel?.()
    setEditing(false)
    setError(null)
  }

  const empty = !hasValue && !editing

  return (
    <section ref={ref} id={id} className="mf-c">
      <header className="mf-ti" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <div style={{ minWidth: 0 }}>
          <h2>{title}</h2>
          {subtitle && <small style={{ display: 'block', marginTop: 4 }}>{subtitle}</small>}
        </div>
        {saved && !editing && <span className="mf-tag ok" role="status"><Check size={14} weight="bold" />Enregistré</span>}
        {!editing && !saved && (
          <button type="button" onClick={() => setEditing(true)} className="mf-lk" style={{ flexShrink: 0 }} aria-label={typeof title === 'string' ? `Modifier : ${title}` : 'Modifier la section'}>
            <PencilSimple size={16} />{empty ? (addLabel ?? 'Compléter') : 'Modifier'}
          </button>
        )}
      </header>

      <div>{editing ? edit : (hasValue ? view : (emptyView ?? view))}</div>

      {editing && (
        <footer className="fm-b">
          <button type="button" onClick={handleSave} className="mf-cta" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          <button type="button" onClick={handleCancel} className="mf-lk" disabled={saving}>Annuler</button>
          {error && <span className="mf-err" role="alert">{error}</span>}
        </footer>
      )}
    </section>
  )
}
