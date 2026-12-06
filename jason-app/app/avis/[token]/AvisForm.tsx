'use client'
// Formulaire de l'avis : 5 étoiles (note préremplie si l'hôte a cliqué une étoile dans l'e-mail), commentaire facultatif
import { useState, useTransition } from 'react'
import { Star } from '@phosphor-icons/react/dist/ssr'
import { s } from '@/components/suivi/styles'

const MOTS = ['', 'Décevant', 'Moyen', 'Bien', 'Très bien', 'Excellent']

export default function AvisForm({ noteInitiale, proNom, envoyer }: { noteInitiale: number; proNom: string; envoyer: (note: number, commentaire: string) => Promise<{ ok: true } | { error: string }> }) {
  const [note, setNote] = useState(noteInitiale)
  const [survol, setSurvol] = useState(0)
  const [commentaire, setCommentaire] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)
  const [fini, setFini] = useState(false)
  const [pending, start] = useTransition()
  if (fini) return (
    <>
      <h2 style={{ ...s.title, fontSize: 22 }}>Merci pour ton avis</h2>
      <p style={s.text}>Il paraît sur la fiche de {proNom} dans l’heure, avec la mention « Avis vérifié ».</p>
    </>
  )
  const affichee = survol || note
  return (
    <form onSubmit={e => { e.preventDefault(); setErreur(null); start(async () => { const r = await envoyer(note, commentaire); if ('error' in r) setErreur(r.error); else setFini(true) }) }}
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div role="radiogroup" aria-label="Ta note" style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }} onMouseLeave={() => setSurvol(0)}>
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} type="button" role="radio" aria-checked={note === n} aria-label={`${n} sur 5`}
            onClick={() => setNote(n)} onMouseEnter={() => setSurvol(n)}
            style={{ width: 46, height: 46, borderRadius: 12, border: '1px solid var(--border)', background: n <= affichee ? 'rgba(255,213,107,.25)' : 'transparent', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 0 }}>
            <Star size={24} weight={n <= affichee ? 'fill' : 'regular'} color={n <= affichee ? '#C99A1E' : 'var(--text-muted)'} />
          </button>
        ))}
        <span style={{ ...s.small, marginLeft: 6 }}>{MOTS[affichee] || 'Choisis une note'}</span>
      </div>
      <label style={{ ...s.text, fontSize: 14 }} htmlFor="commentaire">Un mot sur la mission (facultatif)</label>
      <textarea id="commentaire" value={commentaire} onChange={e => setCommentaire(e.target.value)} maxLength={1500} style={s.textarea}
        placeholder="Ponctualité, qualité, échanges…" />
      {erreur && <p style={s.error} role="alert">{erreur}</p>}
      <button type="submit" disabled={pending || !note} style={{ ...s.btn, opacity: pending || !note ? 0.6 : 1 }}>{pending ? 'Envoi…' : 'Publier mon avis'}</button>
      <p style={s.small}>Ton avis paraît sur la fiche avec ton prénom et l’initiale de ton nom, et la mention « Avis vérifié : mission obtenue via jasonmarinho.com ». Il ne pourra plus être modifié ; {proNom} pourra y répondre une fois. <a href="https://jasonmarinho.com/confidentialite" style={s.link}>Confidentialité</a></p>
    </form>
  )
}
