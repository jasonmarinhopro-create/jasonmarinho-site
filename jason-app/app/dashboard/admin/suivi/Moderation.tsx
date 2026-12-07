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

  if (!liste.length) return <p style={st.vide}>Aucun avis signalé à relire.</p>
  return (
    <div style={{ display: 'grid' }}>
      {dialog}
      {liste.map((a, i) => (
        <div key={a.id} style={{ ...st.carte, borderTop: i ? '1px solid var(--line-soft)' : 'none', paddingTop: i ? 12 : 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', alignItems: 'baseline' }}>
            <strong style={{ color: '#C99A1E', letterSpacing: 1 }}>{'★'.repeat(a.note)}{'☆'.repeat(5 - a.note)}</strong>
            <span style={st.meta}>{a.auteur} sur {a.pro} · {a.ville}</span>
          </div>
          {a.commentaire && <p style={st.texte}>{a.commentaire}</p>}
          <p style={st.motif}>Signalé par {a.par === 'pro' ? 'le pro' : 'un visiteur'} le {a.le} : « {a.motif || 'sans motif'} »</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" disabled={pending} onClick={() => decider(a, 'garder')} style={st.btn}>Garder l’avis</button>
            <button type="button" disabled={pending} onClick={() => decider(a, 'retirer')} style={{ ...st.btn, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text)' }}>Retirer</button>
          </div>
        </div>
      ))}
    </div>
  )
}

const st: Record<string, React.CSSProperties> = {
  vide: { margin: 0, fontSize: 14, color: 'var(--text-2)' },
  carte: { display: 'grid', gap: 8, paddingBottom: 12, minWidth: 0 },
  meta: { fontSize: 13, color: 'var(--text-2)' },
  texte: { margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--text)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
  motif: { margin: 0, fontSize: 13, color: 'var(--text-2)', overflowWrap: 'anywhere' },
  btn: { padding: '8px 14px', borderRadius: 10, border: '1px solid var(--accent-text)', background: 'var(--accent-text)', color: 'var(--bg)', fontSize: 13.5, fontWeight: 600, cursor: 'pointer' },
}
