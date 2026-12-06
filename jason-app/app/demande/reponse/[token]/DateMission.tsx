'use client'
// Date de la mission (facultative) après « Oui, avec… » : la demande d'avis part 2 jours après
import { useState, useTransition } from 'react'
import { CalendarInput } from '@/components/ui/CalendarInput'
import { s } from '@/components/suivi/styles'

export default function DateMission({ initiale, enregistrer }: { initiale: string | null; enregistrer: (date: string) => Promise<boolean> }) {
  const [date, setDate] = useState(initiale ?? '')
  const [ok, setOk] = useState<boolean | null>(initiale ? true : null)
  const [pending, start] = useTransition()
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
      <p style={s.text}><strong>Quand a lieu la mission ?</strong> Facultatif : je te demanderai ton avis deux jours après.</p>
      <CalendarInput value={date} onChange={v => { setDate(v); setOk(null) }} ariaLabel="Date de la mission" />
      <button type="button" style={{ ...s.btnOutline, opacity: pending || !date ? 0.6 : 1 }} disabled={pending || !date}
        onClick={() => start(async () => setOk(await enregistrer(date)))}>
        {pending ? 'Enregistrement…' : 'Enregistrer la date'}
      </button>
      {ok === true && <p style={s.small} role="status">C’est noté, merci.</p>}
      {ok === false && <p style={s.error} role="alert">La date n’a pas pu être enregistrée.</p>}
    </div>
  )
}
