'use client'
// Carte « À faire » de l'accueil : les 3 premières choses, les mêmes que dans
// la cloche (28/12/2026). Une action faite ici disparaît aussi là-bas.
import Link from 'next/link'
import InlineStyle from '@/components/ui/InlineStyle'
import type { Todo } from '@/lib/notifications/afaire'
import { restants, useCloche } from './cloche'
import { Ligne } from './AFaire'
import { NT_CSS } from './notif-css'

export default function AccueilAFaire({ todos }: { todos: Todo[] }) {
  const l = restants(useCloche(), todos)
  const multi = new Set(l.map(t => t.lieu).filter(Boolean)).size > 1
  return (
    <>
      <InlineStyle css={NT_CSS} />
      <div className="hh-lab"><span>{l.length ? `À faire · ${l.length} chose${l.length > 1 ? 's' : ''}` : 'À faire'}</span></div>
      <div className="nt-l" style={{ marginTop: 8 }}>
        {l.slice(0, 3).map(t => <Ligne key={t.key} t={t} multi={multi} />)}
      </div>
      {l.length === 0 && <p className="hh-note">C’est fait, plus rien ne t’attend.</p>}
      {l.length > 3 && <p className="hh-note"><Link href="/dashboard/notifications" prefetch={false} style={{ color: 'var(--accent-text)', fontWeight: 600 }}>Et {l.length - 3} autre{l.length - 3 > 1 ? 's' : ''}</Link></p>}
    </>
  )
}
