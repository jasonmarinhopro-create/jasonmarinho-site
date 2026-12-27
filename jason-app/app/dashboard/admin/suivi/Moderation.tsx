'use client'
import { useState, useTransition } from 'react'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { modererAvisAction } from './actions'

export interface AvisSignale { id: string; note: number; commentaire: string | null; auteur: string; pro: string; ville: string; motif: string | null; par: string | null; le: string }

export default function Moderation({ avis }: { avis: AvisSignale[] }) {
  const [liste, setListe] = useState(avis)
  const [pending, start] = useTransition()
  const toast = useToast()
  const { confirm, dialog } = useConfirm()

  async function decider(a: AvisSignale, decision: 'garder' | 'retirer') {
    if (decision === 'retirer' && !(await confirm({ title: 'Retirer cet avis ?', message: 'Il disparaîtra de la fiche du pro à la prochaine reconstruction du site.', confirmLabel: 'Retirer', danger: true }))) return
    start(async () => {
      const avant = liste
      setListe(l => l.filter(x => x.id !== a.id))
      const r = await modererAvisAction(a.id, decision)
      if ('error' in r) { setListe(avant); toast.error(r.error) } else toast.success(decision === 'garder' ? 'Avis gardé.' : 'Avis retiré.')
    })
  }

  if (!liste.length) return <p className="ac-n" style={{ marginTop: 10 }}>Tout est relu.</p>
  return (
    <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
      {dialog}
      {liste.map(a => (
        <div key={a.id} className="ac-post">
          <b style={{ fontWeight: 600 }}>{a.note} sur 5, {a.auteur} à propos de {a.pro}, {a.ville}</b>
          {a.commentaire && <p style={{ marginTop: 6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>« {a.commentaire} »</p>}
          <p className="ac-n" style={{ marginTop: 6, overflowWrap: 'anywhere' }}>Contesté par {a.par === 'pro' ? 'le pro' : 'un visiteur'} le {a.le}{a.motif ? ` : ${a.motif}` : ''}</p>
          <div className="ac-w" style={{ marginTop: 12 }}>
            <button type="button" className="ac-b p" disabled={pending} onClick={() => decider(a, 'garder')}>Garder</button>
            <button type="button" className="ac-b" disabled={pending} onClick={() => decider(a, 'retirer')}>Retirer</button>
          </div>
        </div>
      ))}
    </div>
  )
}
