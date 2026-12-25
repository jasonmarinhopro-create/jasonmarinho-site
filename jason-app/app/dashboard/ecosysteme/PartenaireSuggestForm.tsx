'use client'
import { useState, useTransition } from 'react'
import { Check } from '@phosphor-icons/react/dist/ssr'
import { saveSuggestion } from '@/app/actions/suggestions'

export default function PartenaireSuggestForm() {
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [isPending, start] = useTransition()
  const envoyer = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return
    setError('')
    start(async () => {
      try {
        const res = await saveSuggestion('partner', message)
        if (res.error) setError("Ta suggestion n'est pas partie. Réessaie dans un instant.")
        else setSent(true)
      } catch { setError("Ta suggestion n'est pas partie. Réessaie dans un instant.") }
    })
  }
  if (sent) return <p className="mf-wr" role="status"><Check size={18} weight="bold" color="var(--accent-text)" />C&apos;est noté, je regarde. Merci&nbsp;!</p>
  return (
    <form onSubmit={envoyer} className="mf-st">
      <label htmlFor="outil-manquant">Quel outil te manque, et pour quoi faire&nbsp;?</label>
      <textarea id="outil-manquant" className="mf-in" value={message} onChange={e => setMessage(e.target.value)} rows={3} required autoFocus style={{ fontFamily: 'inherit', resize: 'vertical' }} />
      {error && <p className="mf-err" role="alert">{error}</p>}
      <button type="submit" className="mf-cta g" disabled={isPending || message.trim().length < 2} style={{ alignSelf: 'flex-start' }}>{isPending ? 'Envoi...' : 'Envoyer'}</button>
    </form>
  )
}
