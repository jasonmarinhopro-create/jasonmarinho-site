'use client'

// Fin d'une leçon (24/12/2026, demande de Jason : « un peu plus fun à
// remplir », plus de boutons ni de liste de liens). Une feuille de papier à
// deux onglets : la question (lisible par les autres membres) et la note
// personnelle, puis un seul article à lire.
import { useState } from 'react'
import LessonComments from './LessonComments'

export default function LessonFin({ formationId, lessonId, vote, onVote, note, onNote, saved, article, currentUserId, currentUserName }: {
  formationId: string | null; lessonId: number
  vote: 1 | -1 | null; onVote: (v: 1 | -1) => void
  note: string; onNote: (v: string) => void; saved: boolean
  article: { label: string; slug: string } | null
  currentUserId: string | null; currentUserName: string | null
}) {
  const [onglet, setOnglet] = useState<'question' | 'note'>(formationId ? 'question' : 'note')
  return (
    <div className="lf">
      <div className="lf-avis" role="group" aria-label="Cette leçon était claire ?">
        <h2>C&apos;était clair ?</h2>
        <button type="button" aria-pressed={vote === 1} onClick={() => onVote(1)}>Oui, très clair</button>
        <button type="button" aria-pressed={vote === -1} onClick={() => { onVote(-1); if (formationId) setOnglet('question') }}>Pas encore</button>
      </div>

      <div className="lf-cahier">
        <div className="lf-onglets">
          {formationId && <button type="button" aria-pressed={onglet === 'question'} onClick={() => setOnglet('question')}>Ma question</button>}
          <button type="button" aria-pressed={onglet === 'note'} onClick={() => setOnglet('note')}>Ma note</button>
        </div>
        {onglet === 'question' && formationId ? (
          <LessonComments formationId={formationId} lessonId={lessonId} currentUserId={currentUserId} defaultDisplayName={currentUserName ?? undefined} />
        ) : (
          <div className="lf-papier">
            <textarea id={`note-${lessonId}`} aria-label="Ma note sur cette leçon" value={note} onChange={e => onNote(e.target.value)} rows={5} placeholder="Ce que je retiens pour mon logement…" />
            <div className="lf-bas"><span>{saved ? 'Enregistré' : 'Toi seul peux la lire. Tu la retrouves dans « Moi ».'}</span></div>
          </div>
        )}
      </div>

      {article && (
        <a className="lf-lire" href={`https://guidhote.fr/blog/${article.slug}`} target="_blank" rel="noopener noreferrer">
          <span>À lire aussi</span><b>{article.label}</b><i>Lire l&apos;article</i>
        </a>
      )}
    </div>
  )
}

export const LF_CSS = `
.lf { display: flex; flex-direction: column; gap: 26px; }
.lf button { font: inherit; cursor: pointer; }
.lf-avis { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.lf-avis h2 { flex: 1 1 190px; margin: 0; font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 26px; line-height: 1.2; color: var(--text); }
.lf-avis button { min-height: 44px; padding: 0 20px; border-radius: 99px; border: 1.5px solid var(--border); background: none; color: var(--text); font-size: 15px; font-weight: 600; }
.lf-avis button:hover { border: 1.5px solid var(--accent-text); }
.lf-avis button[aria-pressed=true] { border: 1.5px solid #004C3F; background: #004C3F; color: #fff; }
[data-theme=dark] .lf-avis button[aria-pressed=true] { border: 1.5px solid #FFD56B; background: #FFD56B; color: #3A2C00; }
.lf-onglets { display: flex; gap: 6px; padding: 0 18px; }
.lf-onglets button { position: relative; top: 5px; padding: 11px 20px 15px; border: 0; border-radius: 12px 12px 0 0; background: #E4D3A6; color: #4F4320; font-size: 15px; font-weight: 600; transition: top .2s; }
.lf-onglets button[aria-pressed=true] { top: 1px; z-index: 1; background: #FBF5E4; color: #12352B; }
.lf-papier { position: relative; padding: 24px 26px 18px; border-radius: 14px; background: #FBF5E4; color: #24372F; box-shadow: 0 1px 2px rgba(0,30,20,.12), 0 14px 26px -18px rgba(0,30,20,.45); }
.lf-papier textarea { display: block; width: 100%; box-sizing: border-box; min-height: 170px; padding: 0; border: 0; outline: 0; resize: none; color: #24372F; font-family: var(--font-fraunces), serif; font-size: 19px; line-height: 34px; background: repeating-linear-gradient(transparent 0 33px, #E3D8B8 33px 34px) local; }
.fv .lf-papier textarea:focus-visible, .fv .lf-papier input:focus-visible { outline: 0; }
.lf-papier input:focus-visible { border-bottom: 2px solid #C99A2E; }
.lf-papier textarea::placeholder { color: #7C7658; opacity: 1; }
.lf-papier:focus-within { box-shadow: 0 0 0 2px #C99A2E, 0 14px 26px -18px rgba(0,30,20,.45); }
.lf-debuts { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.lf-debuts button { padding: 8px 14px; border: 0; border-radius: 99px; background: #F0E4C1; color: #4A3F1C; font-size: 14px; }
.lf-debuts button:hover { background: #FFD56B; }
.lf-bas { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; margin-top: 16px; font-size: 14px; color: #5D5A45; }
.lf-bas label { display: flex; align-items: baseline; gap: 6px; }
.lf-bas input { width: 130px; padding: 4px 0; border: 0; border-bottom: 1px solid #CDBF94; outline: 0; background: none; color: #24372F; font-family: var(--font-fraunces), serif; font-size: 17px; font-style: italic; }
.lf-vu { flex-basis: 100%; }
.lf-env { min-height: 44px; padding: 0 22px; border: 0; border-radius: 99px; background: #004C3F; color: #fff; font-size: 15px !important; font-weight: 600 !important; }
.lf-env:disabled { background: #DDD3B4; color: #6B6448; cursor: default !important; }
.lf-ok { padding: 12px 0; }
.lf-ok b { display: block; font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 24px; color: #12352B; }
.lf-ok p { margin: 6px 0 14px; font-size: 15.5px; line-height: 1.5; }
.lf-ok button { padding: 0; border: 0; background: none; color: #004C3F; font-size: 15px; font-weight: 600; }
.lf-err { margin: 10px 0 0; font-size: 14px; color: #9A3412; }
.lf-lues { list-style: none; margin: 20px 0 0; padding: 0; }
.lf-lues h3 { margin: 24px 0 0; font-size: 15px; font-weight: 600; color: var(--text); }
.lf-lues li { padding: 14px 0; border-top: 1px solid var(--line-soft); }
.lf-lues li:first-child { border-top: 0; }
.lf-lues p { margin: 4px 0 0; font-size: 16px; line-height: 1.55; color: var(--text-2); white-space: pre-wrap; overflow-wrap: anywhere; }
.lf-lues div { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; font-size: 13.5px; color: var(--text-3); }
.lf-lues b { font-size: 15px; font-weight: 600; color: var(--text); }
.lf-lues em { font-style: normal; font-weight: 600; color: var(--accent-text); }
.lf-lues button { margin-left: auto; padding: 0; border: 0; background: none; color: var(--text-3); font-size: 13.5px; }
.lf-lire { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: 2px 20px; padding-top: 18px; border-top: 1px solid var(--line-soft); text-decoration: none; }
.lf-lire span { grid-column: 1 / -1; font-size: 14px; color: var(--text-3); }
.lf-lire b { font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 20px; line-height: 1.3; color: var(--text); }
.lf-lire i { font-style: normal; font-size: 14.5px; font-weight: 600; color: var(--accent-text); white-space: nowrap; }
.lf-lire:hover b { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
@media (max-width: 767px) {
  .lf-avis h2 { flex-basis: 100%; }
  .lf-papier { padding: 20px 18px 16px; }
  .lf-papier textarea { min-height: 136px; font-size: 18px; }
  .lf-lire { grid-template-columns: minmax(0, 1fr); gap: 5px; }
}
`
