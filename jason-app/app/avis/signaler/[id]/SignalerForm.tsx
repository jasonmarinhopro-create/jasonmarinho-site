'use client'
import { useState, useTransition } from 'react'
import { s } from '@/components/suivi/styles'

export default function SignalerForm({ envoyer }: { envoyer: (motif: string) => Promise<{ ok: true } | { error: string }> }) {
  const [motif, setMotif] = useState('')
  const [etat, setEtat] = useState<'ok' | string | null>(null)
  const [pending, start] = useTransition()
  if (etat === 'ok') return <p style={s.text} role="status">Merci, c’est transmis. Je relis l’avis moi-même et je décide de le garder ou de le retirer.</p>
  return (
    <form onSubmit={e => { e.preventDefault(); start(async () => { const r = await envoyer(motif); setEtat('error' in r ? r.error : 'ok') }) }} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <label htmlFor="motif" style={{ ...s.text, fontSize: 14 }}>Ce qui pose problème</label>
      <textarea id="motif" value={motif} onChange={e => setMotif(e.target.value)} maxLength={1000} style={s.textarea} placeholder="Propos injurieux, faux avis, informations personnelles…" />
      {etat && <p style={s.error} role="alert">{etat}</p>}
      <button type="submit" disabled={pending} style={{ ...s.btn, opacity: pending ? 0.6 : 1 }}>{pending ? 'Envoi…' : 'Signaler l’avis'}</button>
    </form>
  )
}
