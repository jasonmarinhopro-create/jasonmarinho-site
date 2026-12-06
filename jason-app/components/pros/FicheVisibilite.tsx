// Bandeau de Ma fiche (offre du 06/12/2026) : fiche invisible tant qu'elle est
// incomplète, ou rappel en douceur pour un fondateur dispensé. Règle : lib/pros/fiche-visible.ts
import { EyeSlash, Lightbulb } from '@phosphor-icons/react/dist/ssr'
import { etatVisibilite, liste, type FicheIdentiteRow } from '@/lib/pros/fiche-visible'

export default function FicheVisibilite({ fiche }: { fiche: FicheIdentiteRow }) {
  const e = etatVisibilite(fiche)
  if (e.etat === 'visible') return null
  const invisible = e.etat === 'invisible'
  return (
    <div style={{ padding: '16px var(--dash-page-px) 0', width: '100%' }}>
      <div role="status" style={{
        display: 'flex', gap: 12, alignItems: 'flex-start', padding: '14px 16px', borderRadius: 12,
        border: invisible ? '1px solid rgba(234,179,8,.45)' : '1px solid var(--border)',
        background: invisible ? 'rgba(255,213,107,.14)' : 'var(--surface)',
        fontFamily: 'var(--font-outfit), sans-serif', fontSize: 14, lineHeight: 1.6, color: 'var(--text)',
      }}>
        <span style={{ flexShrink: 0, marginTop: 2, color: 'var(--accent-text)' }}>
          {invisible ? <EyeSlash size={20} weight="duotone" /> : <Lightbulb size={20} weight="duotone" />}
        </span>
        <p style={{ margin: 0, minWidth: 0 }}>
          {invisible
            ? <><strong>Ta fiche n’est pas encore visible dans l’annuaire.</strong> Il manque {liste(e.manques)}. Dès que c’est fait, elle apparaît au prochain passage du site (quelques minutes).</>
            : <><strong>Petit conseil :</strong> ta fiche reste en ligne, mais elle serait plus rassurante pour les hôtes avec {liste(e.manques)}.</>}
        </p>
      </div>
    </div>
  )
}
