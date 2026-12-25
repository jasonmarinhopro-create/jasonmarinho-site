'use client'
// « Recevoir mon bilan par e-mail, une fois par mois » (05/10/2026), optimiste.
// Styles sx- dans stats-css.ts (page Mes statistiques).
import { useState, useTransition } from 'react'
import { EnvelopeSimple } from '@phosphor-icons/react/dist/ssr'
import { setMonthlyReport } from '@/lib/visibility/pro-actions'

export default function MonthlyReportToggle({ initialOn, canEdit }: { initialOn: boolean; canEdit: boolean }) {
  const [on, setOn] = useState(initialOn)
  const [err, setErr] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function toggle(next: boolean) {
    setErr(null)
    setOn(next)
    start(async () => {
      const res = await setMonthlyReport(next)
      if ('error' in res) { setOn(!next); setErr(res.error) }
    })
  }

  return (
    <div id="bilan" className="sx-np">
      <EnvelopeSimple size={18} />
      <span className="sx-x" id="bilan-t">
        Recevoir mon bilan par e-mail, une fois par mois
        {!canEdit && <small>Seul le pro peut changer ce réglage.</small>}
        {err && <small style={{ color: 'var(--danger-text)' }}>{err}</small>}
      </span>
      <button type="button" role="switch" aria-checked={on} aria-labelledby="bilan-t" className={`sx-sw${on ? ' on' : ''}`} disabled={!canEdit || pending} onClick={() => toggle(!on)} />
    </div>
  )
}
