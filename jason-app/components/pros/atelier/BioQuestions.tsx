'use client'

// La présentation en quatre questions : une à la fois, gros choix, et le texte
// s'écrit en dessous. Règles : lib/pros/bio-questions.ts.
import { useState } from 'react'
import { ArrowLeft, Check } from '@phosphor-icons/react/dist/ssr'
import { phrasesBio, questionsBio } from '@/lib/pros/bio-questions'
import type { ProMetier } from '@/lib/pros/fiche-vitrine'

export default function BioQuestions({ metier, titre, ville, onUse, onClose }: {
  metier: ProMetier; titre: string; ville: string
  onUse: (texte: string) => void
  onClose: () => void
}) {
  const qs = questionsBio(metier)
  const [i, setI] = useState(0)
  const [reponses, setReponses] = useState<Record<string, string>>({})
  const fini = i >= qs.length
  const q = qs[Math.min(i, qs.length - 1)]
  const texte = phrasesBio({ metier, titre, ville, reponses }).join(' ')

  function passer() {
    setReponses(r => { const n = { ...r }; delete n[q.id]; return n })
    setI(i + 1)
  }

  return (
    <div className="at-q">
      <div className="at-q-top">
        <button type="button" className="at-back" onClick={() => (i > 0 ? setI(i - 1) : onClose())}><ArrowLeft size={17} weight="bold" /> {i > 0 ? 'Retour' : 'Fermer'}</button>
        <span>{fini ? 'Terminé' : `Question ${i + 1} sur ${qs.length}`}</span>
      </div>
      {!fini && (
        <fieldset>
          <legend>{q.q}</legend>
          {q.options.map(o => {
            const on = reponses[q.id] === o.k
            return (
              <button key={o.k} type="button" aria-pressed={on} className={`at-op${on ? ' on' : ''}`}
                onClick={() => { setReponses(r => ({ ...r, [q.id]: o.k })); setI(i + 1) }}>
                {o.label}{on && <Check size={18} weight="bold" />}
              </button>
            )
          })}
          <button type="button" className="at-lien" onClick={passer}>Passer cette question</button>
        </fieldset>
      )}
      {texte ? (
        <div className="at-texte" aria-live="polite">
          <small>{fini ? 'Ton texte' : 'Ton texte s’écrit'}</small>
          <p key={texte}>{texte}</p>
        </div>
      ) : fini ? <p className="at-dit">Toutes les questions ont été passées : écris ton texte directement.</p> : null}
      {fini && (
        <div className="at-acts">
          {texte && <button type="button" className="at-b g" onClick={() => onUse(texte)}><Check size={18} weight="bold" /> Utiliser ce texte</button>}
          <button type="button" className="at-b l" onClick={onClose}>L’écrire moi-même</button>
        </div>
      )}
    </div>
  )
}
