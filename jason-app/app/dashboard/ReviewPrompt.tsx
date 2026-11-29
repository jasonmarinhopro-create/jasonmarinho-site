'use client'

import { useEffect, useState } from 'react'
import { Star, X } from '@phosphor-icons/react/dist/ssr'

// Demande d'avis Google, une seule fois, dès qu'un contrat a été signé
// (sept. 2026). 29/11/2026 (Jason : « super moche ») : plus de carte jaune en
// haut de l'Accueil, une ligne discrète tout en bas ; le lien reste en
// permanence dans le menu du compte (ordinateur) et la page Plus (téléphone).
// Masquage mémorisé dans le navigateur (simple confort).

const KEY = 'jm-review-prompt-v1'

export default function ReviewPrompt() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    try { if (!localStorage.getItem(KEY)) setVisible(true) } catch { /* stockage indisponible : on n'affiche pas */ }
  }, [])
  if (!visible) return null
  const hide = () => {
    setVisible(false)
    try { localStorage.setItem(KEY, new Date().toISOString()) } catch { /* ignore */ }
  }
  return (
    <p style={s.line} aria-label="Laisser un avis">
      <Star size={14} weight="fill" color="var(--yellow)" style={{ flexShrink: 0 }} />
      <span>L&apos;app t&apos;aide ? Un avis Google aide d&apos;autres hôtes à la trouver.</span>
      <a href="https://g.page/r/CcLzE7IbhS5_EAE/review" target="_blank" rel="noopener noreferrer" onClick={hide} style={s.link}>
        Laisser un avis
      </a>
      <button type="button" onClick={hide} style={s.close} aria-label="Ne plus afficher"><X size={12} weight="bold" /></button>
    </p>
  )
}

const s: Record<string, React.CSSProperties> = {
  line: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '6px 10px', margin: 0, fontSize: '13px', color: 'var(--text-3)', textAlign: 'center' },
  link: { fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none' },
  close: { background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', padding: '4px', display: 'flex' },
}
