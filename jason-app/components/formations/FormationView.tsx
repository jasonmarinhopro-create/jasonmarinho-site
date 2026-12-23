'use client'

// Lecteur de formation (refonte du 23/11/2026, maquettes validées par Jason,
// docs/claude/formations.md). Trois écrans :
// - la fiche (sans ?lecon) : couverture, promesse, programme, bouton collé en bas ;
// - la leçon (?lecon=<id>&etape=<n>) : étapes plein écran, « Continuer » au pouce,
//   explication sous les réponses, exercices, action de fin de module ;
// - la fin (?fin=1) : livre posé, chiffres, attestation, livre suivant.
// Une leçon avec questions se termine en y répondant ; sans question (ancien
// format), le bouton de la dernière étape la termine.
import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, ArrowRight, X, Clock, BookOpen, Target, Check, CheckCircle, BookmarkSimple, NotePencil, ChatCircle, Certificate, CaretDown, Lightning, Trophy, Play,
} from '@phosphor-icons/react/dist/ssr'
import {
  enrollInFormation, updateFormationProgress, saveLessonNote, toggleLessonBookmark,
  voteLesson, answerLessonQuestion, planModuleAction, saveFormationBilan, toggleFormationFavorite,
} from '@/app/dashboard/formations/actions'
import LessonComments from './LessonComments'
import LessonContent, { formatInline, type ActionWhen } from './LessonContent'
import InlineStyle from '@/components/ui/InlineStyle'
import { parseLesson, type Block } from '@/lib/formations/blocks'
import { avecExercice, lessonSteps, type Step } from '@/lib/formations/steps'
import { flatLessons, firstIncomplete, lessonFromParam, percent, quizScore } from '@/lib/formations/progress'
import { noteAvecPrix, prixDepuisNote, prixMinimum } from '@/lib/formations/prix-minimum'
import { couvertureDe } from '@/lib/formations/couvertures'
import BookCover, { BOOK_CSS } from './BookCover'
import MarquePages, { MP_CSS } from './MarquePages'
import { marquePagesDe } from '@/lib/formations/marque-pages'
import PrixMinimumExercice, { PM_CSS, PRIX_DEPART } from './PrixMinimumExercice'
import { coverBackground, objectifLabel } from '@/lib/formations/objectifs'

interface Lesson { id: number; title: string; duration: string; content: string }
interface Module { id: number; title: string; duration: string; lessons: Lesson[] }
interface Formation { title: string; description: string; duration: string; level: string; objectifs: string[]; modules: Module[] }

export interface InitialAnswer { lesson_id: number; question: number; correct: boolean }
export interface InitialAction { module_id: number; done_at: string | null; due_at: string | null }

type QuizState = Record<number, { picked: number; correct: boolean }>
type ActionState = { when: ActionWhen; dueLabel?: string }
type View = { kind: 'fiche' } | { kind: 'lesson'; id: number; step: number } | { kind: 'fin' } | { kind: 'bilan'; step: 0 | 1 }

const WHEN_TEXT: Record<Exclude<ActionWhen, 'done'>, string> = { 'ce-soir': 'ce soir', demain: 'demain', 'week-end': 'ce week-end' }
const BUTS = ['Démarrer sur de bonnes bases', 'Gagner plus avec ce que j\'ai déjà', 'Régler un problème précis']
const NIVEAUX: Array<[string, string]> = [['debut', 'Pas du tout, je découvre'], ['un-peu', 'Un peu'], ['bien', 'Bien, je veux aller plus loin']]

function dueLabel(iso: string | null): string | undefined {
  if (!iso) return undefined
  return new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

function readView(all: ReturnType<typeof flatLessons>): View {
  const sp = new URLSearchParams(window.location.search)
  if (sp.get('fin') === '1') return { kind: 'fin' }
  const ref = lessonFromParam(all, sp.get('lecon'))
  if (ref) return { kind: 'lesson', id: ref.lessonId, step: Math.max(0, Number(sp.get('etape') ?? '1') - 1) || 0 }
  return { kind: 'fiche' }
}

export default function FormationView({
  formation,
  formationId,
  initialCompletedLessons = [],
  initialNotes = {},
  initialBookmarks = [],
  initialVotes = {},
  initialAnswers = [],
  initialActions = [],
  initialObjectif = null,
  initialFavorite = false,
  firstLogementId = null,
  formationSlug = '',
  relatedArticles = [],
  recommendedNext = [],
  currentUserId,
  currentUserName,
}: {
  formation: Formation
  formationId?: string | null
  initialProgress?: number | null
  initialCompletedLessons?: number[]
  initialNotes?: Record<string, string>
  initialBookmarks?: number[]
  initialVotes?: Record<string, 1 | -1>
  initialAnswers?: InitialAnswer[]
  initialActions?: InitialAction[]
  initialObjectif?: string | null
  initialFavorite?: boolean
  firstLogementId?: string | null
  formationSlug?: string
  relatedArticles?: Array<{ label: string; slug: string }>
  recommendedNext?: Array<{ slug: string; title: string; reason?: string }>
  currentUserId?: string | null
  currentUserName?: string | null
}) {
  const all = useMemo(() => flatLessons(formation.modules), [formation.modules])
  const total = all.length
  const lessonById = useMemo(() => {
    const m = new Map<number, { lesson: Lesson; module: Module }>()
    formation.modules.forEach(mod => mod.lessons.forEach(l => m.set(l.id, { lesson: l, module: mod })))
    return m
  }, [formation.modules])
  const blocksById = useMemo(() => {
    const m = new Map<number, Block[]>()
    formation.modules.forEach(mod => mod.lessons.forEach(l => m.set(l.id, parseLesson(l.content))))
    return m
  }, [formation.modules])
  const stepsById = useMemo(() => {
    const m = new Map<number, Step[]>()
    blocksById.forEach((b, id) => m.set(id, avecExercice(lessonSteps(b), formationSlug, id)))
    return m
  }, [blocksById, formationSlug])
  const quizCount = useCallback((id: number) => (blocksById.get(id) ?? []).filter(b => b.type === 'quiz').length, [blocksById])
  const actionsTotal = useMemo(() => {
    let n = 0
    blocksById.forEach(bs => { n += bs.filter(b => b.type === 'action').length })
    return n
  }, [blocksById])

  const [view, setView] = useState<View>({ kind: 'fiche' })
  const [completed, setCompleted] = useState<number[]>(initialCompletedLessons)
  const [justFinished, setJustFinished] = useState(false)
  const [objectif, setObjectif] = useState<string | null>(initialObjectif)
  const [notes, setNotes] = useState(initialNotes)
  const [favorite, setFavorite] = useState(initialFavorite)
  const [answers, setAnswers] = useState<Record<number, QuizState>>(() => {
    const out: Record<number, QuizState> = {}
    for (const a of initialAnswers) {
      const q = (blocksById.get(a.lesson_id) ?? []).find(b => b.type === 'quiz' && b.index === a.question)
      const correctIdx = q && q.type === 'quiz' ? q.options.findIndex(o => o.correct) : -1
      out[a.lesson_id] = { ...(out[a.lesson_id] ?? {}), [a.question]: { picked: a.correct ? correctIdx : -1, correct: a.correct } }
    }
    return out
  })
  const [actions, setActions] = useState<Record<number, ActionState>>(() => {
    const out: Record<number, ActionState> = {}
    for (const a of initialActions) out[a.module_id] = a.done_at ? { when: 'done' } : { when: 'demain', dueLabel: dueLabel(a.due_at) }
    return out
  })

  // ─── Adresse ──────────────────────────────────────────────────────
  useEffect(() => {
    const read = () => setView(readView(all))
    read()
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [all])

  const go = useCallback((v: View, replace = false) => {
    const url = new URL(window.location.href)
    url.searchParams.delete('lecon'); url.searchParams.delete('etape'); url.searchParams.delete('fin')
    if (v.kind === 'lesson') {
      url.searchParams.set('lecon', String(v.id))
      if (v.step > 0) url.searchParams.set('etape', String(v.step + 1))
    }
    if (v.kind === 'fin') url.searchParams.set('fin', '1')
    const href = url.pathname + url.search
    if (replace) window.history.replaceState({}, '', href)
    else window.history.pushState({}, '', href)
    setView(v)
    window.scrollTo({ top: 0 })
  }, [])

  const progress = percent(completed, total)
  const finished = progress === 100
  const resume = firstIncomplete(all, completed)

  function markComplete(lessonId: number) {
    if (completed.includes(lessonId)) return
    const updated = [...completed, lessonId]
    setCompleted(updated)
    const pct = percent(updated, total)
    if (pct === 100) setJustFinished(true)
    if (formationId) updateFormationProgress(formationId, pct, updated, lessonId)
  }

  function onAnswer(lessonId: number, index: number, picked: number, correct: boolean) {
    if (answers[lessonId]?.[index]) return
    const next = { ...(answers[lessonId] ?? {}), [index]: { picked, correct } }
    setAnswers(prev => ({ ...prev, [lessonId]: next }))
    if (formationId) answerLessonQuestion({ formationId, lessonId, question: index, correct }).catch(() => null)
    if (Object.keys(next).length >= quizCount(lessonId)) markComplete(lessonId)
  }

  function onAction(moduleId: number, title: string, href: string | null, when: ActionWhen) {
    setActions(prev => ({ ...prev, [moduleId]: when === 'done' ? { when } : { when, dueLabel: WHEN_TEXT[when] } }))
    if (formationId) {
      planModuleAction({ formationId, moduleId, title, href, when })
        .then(r => { if (r?.dueAt) setActions(prev => ({ ...prev, [moduleId]: { when, dueLabel: dueLabel(r.dueAt!) } })) })
        .catch(() => null)
    }
  }

  function startOrResume() {
    if (formationId && completed.length === 0) enrollInFormation(formationId)
    if (!objectif && completed.length === 0) { go({ kind: 'bilan', step: 0 }); return }
    const target = resume ?? all[0]
    if (target) go({ kind: 'lesson', id: target.lessonId, step: 0 })
  }

  function toggleFav() {
    const add = !favorite
    setFavorite(add)
    if (formationId) toggleFormationFavorite({ formationId, formationSlug, formationTitle: formation.title, add }).catch(() => setFavorite(!add))
  }

  const score = quizScore(Object.values(answers).flatMap(q => Object.values(q)))
  const actionsDone = Object.values(actions).filter(a => a.when === 'done').length
  const cover = coverBackground(formationSlug)

  return (
    <div className="fv">
      <InlineStyle css={CSS + BOOK_CSS + PM_CSS + MP_CSS} />
      {view.kind === 'fiche' && (
        <Fiche
          formation={formation} slug={formationSlug} cover={cover} completed={completed} progress={progress} finished={finished}
          objectif={objectif} favorite={favorite} onFav={toggleFav} resume={resume} total={total} actionsTotal={actionsTotal}
          actionsDone={actionsDone} score={score} actions={actions} onStart={startOrResume}
          onLesson={id => go({ kind: 'lesson', id, step: 0 })} onFin={() => go({ kind: 'fin' })}
          recommendedNext={recommendedNext}
        />
      )}
      {view.kind === 'bilan' && (
        <Bilan
          step={view.step}
          onClose={() => go({ kind: 'fiche' })}
          onDone={(obj, lvl) => {
            setObjectif(obj)
            if (formationId) saveFormationBilan({ formationId, objectif: obj, bilan: { niveau: lvl } }).catch(() => null)
            if (all[0]) go({ kind: 'lesson', id: all[0].lessonId, step: 0 }, true)
          }}
          onSkip={() => all[0] && go({ kind: 'lesson', id: all[0].lessonId, step: 0 }, true)}
        />
      )}
      {view.kind === 'lesson' && lessonById.get(view.id) && (
        <LessonPlayer
          key={view.id}
          formationTitle={formation.title}
          entry={lessonById.get(view.id)!}
          steps={stepsById.get(view.id) ?? []}
          step={Math.min(view.step, Math.max(0, (stepsById.get(view.id) ?? []).length - 1))}
          setStep={s => go({ kind: 'lesson', id: view.id, step: s }, true)}
          lessonIndex={all.findIndex(l => l.lessonId === view.id)}
          totalLessons={total}
          done={completed.includes(view.id)}
          quizCount={quizCount(view.id)}
          quiz={answers[view.id] ?? {}}
          onAnswer={(i, p, c) => onAnswer(view.id, i, p, c)}
          action={actions[lessonById.get(view.id)!.module.id] ?? null}
          onAction={(t, h, w) => onAction(lessonById.get(view.id)!.module.id, t, h, w)}
          logementId={firstLogementId}
          onComplete={() => markComplete(view.id)}
          onClose={() => go({ kind: 'fiche' })}
          onNext={() => {
            // La leçon courante compte comme faite (le bouton ou la dernière réponse vient de la terminer)
            const doneNow = completed.includes(view.id) ? completed : [...completed, view.id]
            if (percent(doneNow, total) === 100) { go({ kind: 'fin' }); return }
            const after = all.slice(all.findIndex(l => l.lessonId === view.id) + 1).find(l => !doneNow.includes(l.lessonId))
              ?? all.find(l => !doneNow.includes(l.lessonId))
            if (after) go({ kind: 'lesson', id: after.lessonId, step: 0 })
            else go({ kind: 'fiche' })
          }}
          notes={notes}
          onNote={(id, v) => setNotes(prev => ({ ...prev, [String(id)]: v }))}
          bookmarked={initialBookmarks.includes(view.id)}
          vote={initialVotes[String(view.id)] ?? null}
          formationId={formationId ?? null}
          formationSlug={formationSlug}
          relatedArticles={relatedArticles}
          currentUserId={currentUserId ?? null}
          currentUserName={currentUserName ?? null}
        />
      )}
      {view.kind === 'fin' && (
        <Fin
          title={formation.title} objectifs={formation.objectifs} objectif={objectif} celebrate={justFinished} slug={formationSlug} firstName={currentUserName ?? null} lessons={total}
          prix={formationSlug === 'mettre-le-bon-prix-lcd' ? prixDepuisNote(notes['1']) : null}
          score={score} actionsDone={actionsDone} actionsTotal={actionsTotal} finished={finished}
          attestationHref={formationSlug ? `/dashboard/formations/attestation/${formationSlug}` : null}
          next={recommendedNext[0] ?? null} onClose={() => go({ kind: 'fiche' })}
        />
      )}
    </div>
  )
}

/* ─────────────────────────── Fiche ─────────────────────────── */

function Fiche(p: {
  formation: Formation; slug: string; cover: string; completed: number[]; progress: number; finished: boolean
  objectif: string | null; favorite: boolean; onFav: () => void; resume: ReturnType<typeof firstIncomplete>
  total: number; actionsTotal: number; actionsDone: number; score: { good: number; total: number }
  actions: Record<number, ActionState>; onStart: () => void; onLesson: (id: number) => void; onFin: () => void
  recommendedNext: Array<{ slug: string; title: string; reason?: string }>
}) {
  const { formation: f } = p
  const [open, setOpen] = useState<number | null>(null)
  const started = p.completed.length > 0
  const ctaLabel = p.finished ? 'Revoir les leçons' : started ? 'Reprendre' : 'Commencer'
  const ctaSub = p.finished ? null : p.resume ? (started ? p.resume.title : `Première leçon : ${p.resume.title}`) : null
  const nextDur = p.resume ? f.modules.flatMap(m => m.lessons).find(l => l.id === p.resume!.lessonId)?.duration : null
  const curModule = p.resume && started ? f.modules.find(m => m.lessons.some(l => l.id === p.resume!.lessonId))?.id : null

  // Ce que contient la formation (questions, actions par module, aperçu de la 1re leçon)
  const info = useMemo(() => {
    let quiz = 0
    const moduleAction: Record<number, string> = {}
    const moduleQuiz: Record<number, number> = {}
    let bref: string[] = []
    let firstQuiz: { question: string; options: string[] } | null = null
    f.modules.forEach((m, mi) => m.lessons.forEach((l, li) => {
      const bs = parseLesson(l.content)
      for (const x of bs) {
        if (x.type === 'quiz') {
          quiz++
          moduleQuiz[m.id] = (moduleQuiz[m.id] ?? 0) + 1
          if (!firstQuiz && mi === 0 && li === 0) firstQuiz = { question: x.question, options: [x.options.find(o => o.correct)!.text, ...x.options.filter(o => !o.correct).map(o => o.text)].slice(0, 2) }
        }
        if (x.type === 'action') moduleAction[m.id] = x.title
        if (x.type === 'bref' && mi === 0 && li === 0) bref = x.items.slice(0, 3)
      }
    }))
    return { quiz, moduleAction, moduleQuiz, bref, firstQuiz: firstQuiz as { question: string; options: string[] } | null }
  }, [f])
  const first = f.modules[0]?.lessons[0]
  const lecons = f.modules.flatMap(m => m.lessons).map((l, i) => ({
    id: l.id, titre: l.title, duree: l.duration, numero: i + 1, faite: p.completed.includes(l.id), encours: started && p.resume?.lessonId === l.id,
  }))
  const pages = marquePagesDe(p.slug, lecons.map(l => l.id))

  const start = () => (p.finished ? p.onLesson(f.modules[0].lessons[0].id) : p.onStart())
  const cta = (
    <button type="button" className="fv-btn" onClick={start}>
      {ctaLabel}{nextDur && !p.finished ? ` · ${nextDur}` : ''}
    </button>
  )
  const strip = (t: string) => t.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1')

  return (
    <div className="fv-fiche fx">
      <InlineStyle css={FX_CSS} />
      <section className="fx-hero" style={{ background: p.cover }}>
        <div className="fx-hero-shade" aria-hidden="true" />
        <div className="fx-hero-in">
          <div className="fx-hero-l">
            <div className="fv-cover-nav">
              <Link href="/dashboard/formations" className="fv-round" aria-label="Toutes les formations"><ArrowLeft size={17} weight="bold" /></Link>
              <button type="button" className={`fv-round fx-mob-only${p.favorite ? ' on' : ''}`} onClick={p.onFav} aria-label={p.favorite ? 'Retirer des favoris' : 'Garder en favori'} aria-pressed={p.favorite}>
                <BookmarkSimple size={17} weight={p.favorite ? 'fill' : 'bold'} />
              </button>
            </div>
            <span className="fv-cover-tag">{objectifLabel(p.slug)}<i> · {f.level}</i></span>
            <h1 className="fx-title">{f.title}</h1>
            <p className="fx-lead">{f.description}</p>
            <p className="fx-mline">{f.duration.replace(/(\d)h(\d)/, '$1 h $2')}, {p.total} leçons, une attestation</p>
            <div className="fx-chips">
              <span><Clock size={14} weight="bold" /> {f.duration}</span>
              <span><BookOpen size={14} weight="bold" /> {p.total} leçons</span>
              {info.quiz > 0 && <span><Target size={14} weight="bold" /> {info.quiz} questions</span>}
              {p.actionsTotal > 0 && <span><Lightning size={14} weight="fill" /> {p.actionsTotal} actions</span>}
              <span><Certificate size={14} weight="fill" /> Attestation</span>
            </div>
            <div className="fx-cta">
              <button type="button" className="fx-ybtn" onClick={start}>
                {started && !p.finished ? <ArrowRight size={17} weight="bold" /> : <Play size={16} weight="fill" />}
                {ctaLabel}{nextDur && !p.finished ? ` · ${nextDur}` : ''}
              </button>
              <a href="#programme" className="fx-ghost">Voir le programme</a>
            </div>
            {started && (
              <div className="fx-prog">
                <span className="fx-prog-bar"><i style={{ width: `${p.progress}%` }} /></span>
                <b>{p.progress} %</b>
              </div>
            )}
          </div>

          {first && (
            <div className="fx-preview" aria-hidden="true">
              <div className="fx-pv-top"><i className="d" /><i className="n" /><i /><i /><i /></div>
              <span className="fx-pv-k">Leçon 1 · {first.duration}</span>
              <b className="fx-pv-t">{first.title}</b>
              {info.bref.length > 0 && (
                <div className="fx-pv-bref">
                  <span>En bref</span>
                  <ol>{info.bref.map((x, i) => <li key={i}>{strip(x)}</li>)}</ol>
                </div>
              )}
              {info.firstQuiz && (
                <div className="fx-pv-quiz">
                  <span><Target size={11} weight="fill" /> Vérifie</span>
                  <b>{info.firstQuiz.question}</b>
                  {info.firstQuiz.options.map((o, i) => <em key={i} className={i === 0 ? 'on' : ''}>{o}</em>)}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="fx-grid">
        <div className="fx-main">
          {p.finished && (
            <button type="button" className="fv-done-banner" onClick={p.onFin}>
              <span className="fv-medal-s"><Trophy size={18} weight="fill" /></span>
              <span><b>Formation terminée</b><small>{p.score.total > 0 ? `${p.score.good}/${p.score.total} bonnes réponses. ` : ''}Voir le bilan et l&apos;attestation</small></span>
              <ArrowRight size={16} weight="bold" />
            </button>
          )}

          <section className="fx-box fx-sauras">
            <h2 className="fx-h">Ce que tu sauras faire</h2>
            {pages.length > 0
              ? <MarquePages pages={pages} lecons={lecons} onLecon={p.onLesson} />
              : <ul className="fx-ul">{f.objectifs.map((o, i) => <li key={i}>{o}</li>)}</ul>}
          </section>

          <section id="programme" className="fx-box fx-anchor">
            <h2 className="fx-h">Programme <small>{p.total} leçons</small></h2>
            <div className="fx-som">
              {f.modules.map((m, mi) => {
                const doneN = m.lessons.filter(l => p.completed.includes(l.id)).length
                const allDone = doneN === m.lessons.length
                const isCur = m.id === curModule && !p.finished
                const isOpen = open === m.id || (open === null && (isCur || (!started && mi === 0)))
                const act = info.moduleAction[m.id]
                const nq = info.moduleQuiz[m.id] ?? 0
                return (
                  <div key={m.id} className={`fx-ch${isCur ? ' cur' : ''}`}>
                    <button type="button" className="fx-ch-h" onClick={() => setOpen(isOpen ? -1 : m.id)} aria-expanded={isOpen}>
                      <span className="fx-ch-n">{mi + 1}</span>
                      <span className="fx-ch-m">
                        <span className="fx-ch-l"><b>{m.title}</b><i /><small>{m.duration}</small></span>
                        <small className="fx-ch-s">{[
                          `${m.lessons.length} leçon${m.lessons.length > 1 ? 's' : ''}`,
                          nq ? `${nq} question${nq > 1 ? 's' : ''}` : '',
                          act ? '1 action' : '',
                        ].filter(Boolean).join(', ')}</small>
                      </span>
                    </button>
                    {allDone && <span className="fx-ch-t">Terminé</span>}
                    {isOpen && (
                      <div className="fx-ch-o">
                        {m.lessons.map(l => {
                          const d = p.completed.includes(l.id)
                          return (
                            <button key={l.id} type="button" onClick={() => p.onLesson(l.id)} className={`fx-ch-l${isCur && p.resume?.lessonId === l.id ? ' on' : ''}`}>
                              <b>{l.title}{d && <Check size={13} weight="bold" aria-label="faite" />}</b><i /><small>{l.duration}</small>
                            </button>
                          )
                        })}
                        {act && <p>{p.actions[m.id]?.when === 'done' ? 'Action faite' : 'Ton action'} : {act}</p>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {p.recommendedNext.length > 0 && (
            <section className="fx-box">
              <h2 className="fx-h">{p.finished ? 'Pour aller plus loin' : 'Va bien avec'}</h2>
              <div className="fx-next">
                {p.recommendedNext.slice(0, 3).map(r => (
                  <Link key={r.slug} href={`/dashboard/formations/${r.slug}`} title={r.title}>
                    <BookCover slug={r.slug} titre={r.title} />
                    <b>{couvertureDe(r.slug).resultat || r.title}</b>
                    {r.reason && <small>{r.reason}</small>}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="fx-side">
          <div className="fx-panel">
            <div className="fx-ring" style={{ ['--p' as string]: `${p.progress}` }}>
              <b>{p.progress} %</b><small>{p.finished ? 'terminée' : started ? 'fait' : 'à découvrir'}</small>
            </div>
            {p.objectif && <div className="fx-obj"><Target size={14} weight="fill" /> {p.objectif}</div>}
            {cta}
            {ctaSub && <small className="fv-muted" style={{ textAlign: 'center' }}>{ctaSub}</small>}
            <div className="fx-side-stats">
              <span><b>{p.completed.length}/{p.total}</b><small>leçons</small></span>
              <span><b>{p.actionsDone}/{p.actionsTotal}</b><small>actions</small></span>
              <span><b>{p.score.total > 0 ? `${Math.round((p.score.good / p.score.total) * 100)} %` : '-'}</b><small>réussite</small></span>
            </div>
            <button type="button" className={`fx-fav${p.favorite ? ' on' : ''}`} onClick={p.onFav} aria-pressed={p.favorite}>
              <BookmarkSimple size={15} weight={p.favorite ? 'fill' : 'regular'} /> {p.favorite ? 'Dans tes favoris' : 'Garder en favori'}
            </button>
          </div>
          <div className="fx-cert" aria-hidden="true">
            <span className="fx-cert-k">Attestation de suivi</span>
            <b>{f.title}</b>
            <small>Délivrée à ton nom quand tu termines la formation</small>
            <span className="fx-cert-seal"><Certificate size={20} weight="fill" /></span>
          </div>
        </aside>
      </div>

    </div>
  )
}

const FX_CSS = `
.fx { gap: 10px; }
.fx-hero { position: relative; border-radius: 20px; overflow: hidden; min-height: 400px; display: flex; }
.fx-hero-shade { position: absolute; inset: 0; background: linear-gradient(100deg, rgba(0,30,24,.78) 0%, rgba(0,30,24,.55) 45%, rgba(0,30,24,.10) 100%); }
.fx-hero-in { position: relative; flex: 1; display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(280px, .75fr); gap: 32px; align-items: center; padding: 22px clamp(22px, 3vw, 40px) clamp(26px, 3vw, 40px); }
.fx-hero-l { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.fx-hero-l .fv-cover-nav { margin-bottom: 4px; }
.fx-title { font-family: var(--font-fraunces), serif; font-weight: 400; font-size: clamp(32px, 3.6vw, 52px); line-height: 1.05; letter-spacing: -.5px; color: #fff; margin: 0; max-width: 20ch; }
.fx-lead { margin: 0; font-size: 16px; line-height: 1.6; color: rgba(255,255,255,.88); max-width: 58ch; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.fx-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.fx-chips span { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 99px; background: rgba(255,255,255,.14); color: #fff; font-size: 12.5px; font-weight: 600; box-shadow: inset 0 0 0 1px rgba(255,255,255,.18); }
.fx-cta { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 6px; }
.fx-ybtn { display: inline-flex; align-items: center; gap: 9px; padding: 15px 26px; border-radius: 16px; border: 0; background: #FFD56B; color: #2A2100; font: inherit; font-weight: 700; font-size: 15.5px; cursor: pointer; box-shadow: 0 14px 30px -14px rgba(255,213,107,.8); transition: transform .15s, box-shadow .15s; }
.fx-ybtn:hover { transform: translateY(-2px); box-shadow: 0 18px 36px -14px rgba(255,213,107,.9); }
.fx-ghost { display: inline-flex; align-items: center; padding: 14px 20px; border-radius: 16px; color: #fff; font-weight: 600; font-size: 14.5px; text-decoration: none; box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.45); }
.fx-ghost:hover { background: rgba(255,255,255,.1); }
.fx-prog { display: flex; align-items: center; gap: 12px; max-width: 420px; }
.fx-prog-bar { flex: 1; height: 8px; border-radius: 99px; background: rgba(255,255,255,.22); overflow: hidden; }
.fx-prog-bar i { display: block; height: 100%; background: #FFD56B; border-radius: 99px; }
.fx-prog b { color: #fff; font-size: 14px; }
.fx-preview { justify-self: end; width: 100%; max-width: 340px; border-radius: 22px; padding: 16px; background: var(--bg); color: var(--text); box-shadow: 0 30px 60px -28px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.12); transform: rotate(2deg); animation: fxFloat 6s ease-in-out infinite; display: flex; flex-direction: column; gap: 10px; }
@keyframes fxFloat { 0%, 100% { transform: rotate(2deg) translateY(0); } 50% { transform: rotate(2deg) translateY(-8px); } }
.fx-pv-top { display: flex; gap: 4px; }
.fx-pv-top i { flex: 1; height: 5px; border-radius: 99px; background: var(--surface-2); }
.fx-pv-top i.d { background: var(--accent-text); }
.fx-pv-top i.n { background: linear-gradient(90deg, var(--accent-text) 50%, var(--surface-2) 50%); }
.fx-pv-k { font-size: 10.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--accent-text); }
.fx-pv-t { font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 19px; line-height: 1.2; }
.fx-pv-bref { border-radius: 14px; padding: 11px 13px; background: var(--accent-bg); border: 1px solid var(--accent-border); }
.fx-pv-bref span { display: block; font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--accent-text); margin-bottom: 6px; }
.fx-pv-bref ol { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; line-height: 1.45; color: var(--text); }
.fx-pv-quiz { display: flex; flex-direction: column; gap: 6px; border-radius: 14px; padding: 11px 13px; border: 1.5px solid var(--accent-border); }
.fx-pv-quiz span { display: inline-flex; align-items: center; gap: 5px; font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--accent-text); }
.fx-pv-quiz b { font-size: 13px; line-height: 1.35; }
.fx-pv-quiz em { font-style: normal; font-size: 12px; padding: 7px 10px; border-radius: 10px; background: var(--surface); border: 1px solid var(--border); color: var(--text-2); }
.fx-pv-quiz em.on { border: 1.5px solid var(--success-1); background: var(--success-bg); color: var(--text); }
.fx-grid { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 10px; align-items: start; }
.fx-main { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.fx-box { position: relative; padding: 30px 34px 32px; border-radius: 20px; background: var(--panel-bg); border: 1px solid var(--panel-border); min-width: 0; }
.fx-h { margin: 0; font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 28px; line-height: 1.15; letter-spacing: -.01em; color: var(--text); display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.fx-h small { font-family: var(--font-outfit), sans-serif; font-size: 14px; letter-spacing: 0; color: var(--text-3); white-space: nowrap; }
.fx-mline { display: none; }
.fv-cover-tag i { font-style: normal; }
.fx-anchor { scroll-margin-top: calc(var(--header-h) + 16px); }
.fx-ul { list-style: none; margin: 14px 0 0; padding: 0; }
.fx-ul li { padding: 12px 0; border-top: 1px solid var(--line-soft); font-size: 16px; line-height: 1.45; }
.fx-ul li:first-child { border-top: 0; }
#programme { padding-bottom: 14px; }
.fx-som { margin-top: 8px; }
.fx-ch { position: relative; padding: 17px 0; border-top: 1px solid var(--line-soft); }
.fx-ch:first-child { border-top: 0; }
.fx-ch.cur::before { content: ""; position: absolute; left: -35px; top: 20px; width: 22px; height: 26px; background: #FFD56B; clip-path: polygon(0 0, 100% 0, 74% 50%, 100% 100%, 0 100%); }
.fx-ch button { width: 100%; padding: 0; border: 0; background: none; font: inherit; color: var(--text); text-align: left; cursor: pointer; }
.fx-ch-h { display: grid; grid-template-columns: 30px minmax(0, 1fr); align-items: baseline; }
.fx-ch-n { font-family: var(--font-fraunces), serif; font-size: 19px; color: var(--accent-text); }
.fx-ch-l { display: flex; align-items: baseline; gap: 10px; }
.fx-ch-l b { min-width: 0; font-weight: 400; }
.fx-ch-l i { flex: 1; min-width: 14px; border-bottom: 2px dotted var(--border); transform: translateY(-4px); }
.fx-ch-l small { font-size: 14px; color: var(--text-3); white-space: nowrap; }
.fx-ch-h b { font-family: var(--font-fraunces), serif; font-size: 20px; line-height: 1.3; }
.fx-ch-h:hover b, .fx-ch-o button:hover b { color: var(--accent-text); }
.fx-ch-s { display: block; margin-top: 3px; padding-right: 96px; font-size: 14px; color: var(--text-3); }
.fx-ch-t { position: absolute; right: 0; bottom: 14px; transform: rotate(-5deg); padding: 1px 9px; border: 1.5px solid var(--accent-text); border-radius: 5px; color: var(--accent-text); font-size: 13px; font-weight: 600; pointer-events: none; }
.fx-ch-o { margin: 12px 0 2px 30px; }
.fx-ch-o button { padding: 8px 0; font-size: 16px; }
.fx-ch-o .on b { font-weight: 600; color: var(--accent-text); }
.fx-ch-o svg { margin-left: 7px; color: var(--accent-text); vertical-align: -1px; }
.fx-ch-o p { margin: 8px 0 0; padding-right: 96px; font-size: 14px; line-height: 1.5; color: var(--text-3); }
.fx-next { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 190px)); gap: 24px 22px; margin-top: 20px; }
.fx-next a { display: block; min-width: 0; color: var(--text); text-decoration: none; }
.fx-next a > b { display: block; margin-top: 16px; font-size: 14.5px; font-weight: 600; line-height: 1.35; }
.fx-next small { display: block; margin-top: 3px; font-size: 14px; line-height: 1.4; color: var(--text-3); }
.fx-side { position: sticky; top: calc(var(--header-h) + 20px); display: flex; flex-direction: column; gap: 14px; }
.fx-panel { display: flex; flex-direction: column; align-items: stretch; gap: 12px; padding: 20px; border-radius: 20px; background: var(--panel-bg); border: 1px solid var(--panel-border); }
.fx-ring { --p: 0; position: relative; align-self: center; width: 118px; height: 118px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.fx-ring::before { content: ""; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(var(--accent-text) calc(var(--p) * 1%), var(--surface-2) 0); -webkit-mask: radial-gradient(closest-side, transparent 80%, #000 81%); mask: radial-gradient(closest-side, transparent 80%, #000 81%); }
.fx-ring b { font-family: var(--font-fraunces), serif; font-weight: 500; font-size: 26px; color: var(--text); line-height: 1; }
.fx-ring small { font-size: 11.5px; color: var(--text-3); margin-top: 3px; }
.fx-obj { display: flex; gap: 7px; align-items: flex-start; font-size: 13px; line-height: 1.4; color: var(--text-2); padding: 9px 11px; border-radius: 12px; background: var(--accent-bg); }
.fx-obj svg { color: var(--accent-text); flex-shrink: 0; margin-top: 2px; }
.fx-side-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.fx-side-stats span { display: flex; flex-direction: column; align-items: center; padding: 9px 4px; border-radius: 12px; background: var(--surface-2); }
.fx-side-stats b { font-size: 15px; color: var(--text); }
.fx-side-stats small { font-size: 11px; color: var(--text-3); }
.fx-fav { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 10px; border-radius: 12px; border: 1px solid var(--border); background: none; font: inherit; font-size: 13.5px; font-weight: 600; color: var(--text-2); cursor: pointer; }
.fx-fav.on { color: var(--accent-text); border: 1px solid var(--accent-border); background: var(--accent-bg); }
.fx-cert { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 18px 18px 20px; border-radius: 10px; background: #FBFAF6; color: #14201C; box-shadow: inset 0 0 0 2px #004C3F, inset 0 0 0 7px #FBFAF6, inset 0 0 0 8px rgba(0,76,63,.35), 0 20px 40px -30px rgba(0,0,0,.6); transform: rotate(-1.2deg); }
.fx-cert-k { font-size: 9.5px; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; color: #8A6A10; }
.fx-cert b { font-family: var(--font-fraunces), serif; font-weight: 500; font-size: 17px; line-height: 1.2; padding-right: 34px; }
.fx-cert small { font-size: 11.5px; color: #4A5A54; }
.fx-cert-seal { position: absolute; right: 14px; bottom: 14px; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; color: #3A2A00; background: radial-gradient(circle at 35% 30%, #FFF1C4, #FFD56B 55%, #E5B53F); }
.fx-mob-only { display: none; }
@media (max-width: 1180px) { .fx-hero-in { grid-template-columns: minmax(0, 1fr); } .fx-preview { display: none; } }
@media (max-width: 1000px) { .fx-grid { grid-template-columns: minmax(0, 1fr); } .fx-side { position: static; } }
@media (max-width: 767px) {
  .fx-hero { border-radius: 0; min-height: 0; background: linear-gradient(155deg, #0A5A4A 0%, #004C3F 45%, #00261F 100%) !important; }
  .fx-hero-shade, .fx-lead, .fx-chips, .fx-ghost, .fx-pv-bref, .fx-pv-quiz span, .fv-cover-tag i { display: none; }
  .fx-hero-in { padding: 18px 20px 0; gap: 0; }
  .fx-hero-l { gap: 0; }
  .fx-hero-l .fv-cover-nav { margin-bottom: 22px; }
  .fx .fv-cover-tag { padding: 0; background: none; font-size: 14px; font-weight: 400; letter-spacing: 0; text-transform: none; color: rgba(255,255,255,.82); }
  .fx-title { font-size: 31px; line-height: 1.16; margin-top: 6px; max-width: none; overflow-wrap: break-word; }
  .fx-mline { display: block; margin: 12px 0 0; font-size: 15px; color: rgba(255,255,255,.88); }
  .fx-cta { margin-top: 24px; }
  .fx-ybtn { width: 100%; height: 52px; justify-content: center; padding: 0 20px; box-shadow: none; }
  .fx-ybtn svg { display: none; }
  .fx-prog { max-width: none; margin-top: 16px; }
  .fx-prog-bar { height: 6px; }
  .fx-preview { display: flex; justify-self: stretch; width: auto; max-width: none; margin: 30px 6px -34px; padding: 18px 18px 56px; gap: 0; border-radius: 20px 20px 0 0; background: var(--panel-bg); animation: none; transform: rotate(1.6deg); box-shadow: 0 -8px 30px rgba(0,0,0,.28); }
  .fx-pv-k { margin-top: 12px; font-size: 14px; font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--text-3); }
  .fx-pv-t { margin-top: 2px; font-size: 20px; }
  .fx-pv-quiz { padding: 0; margin-top: 12px; border: 0; border-radius: 0; gap: 8px; }
  .fx-pv-quiz b { font-size: 14.5px; font-weight: 400; line-height: 1.5; color: var(--text-2); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .fx-pv-quiz em { font-size: 15px; padding: 9px 14px; border-radius: 12px; background: none; }
  .fx-mob-only { display: grid; }
  .fx-grid { padding: 16px 16px 0; }
  .fx-box { padding: 24px 20px 26px; }
  .fx-h { font-size: 25px; }
  .fx-panel { display: none; }
  .fx-cert { margin-top: 6px; }
  .fx-ch { padding: 16px 0; }
  .fx-ch.cur::before { left: -21px; width: 12px; clip-path: polygon(0 0, 100% 0, 65% 50%, 100% 100%, 0 100%); }
  .fx-ch-h { grid-template-columns: 22px minmax(0, 1fr); }
  .fx-ch-h b { font-size: 18px; }
  .fx-ch-o { margin-left: 22px; }
  .fx-next { display: flex; gap: 14px; overflow-x: auto; margin-right: -20px; padding: 6px 20px 14px 0; scrollbar-width: none; }
  .fx-next::-webkit-scrollbar { display: none; }
  .fx-next a { flex: 0 0 150px; }
}
@media (prefers-reduced-motion: reduce) { .fx-preview { animation: none; } .fx-ybtn { transition: none; } }
`

/* ─────────────────────────── Bilan de départ ─────────────────────────── */

function Bilan({ step, onClose, onDone, onSkip }: { step: 0 | 1; onClose: () => void; onDone: (o: string, n: string) => void; onSkip: () => void }) {
  const [s, setS] = useState<0 | 1>(step)
  const [but, setBut] = useState<string | null>(null)
  const [libre, setLibre] = useState('')
  const [autre, setAutre] = useState(false)
  const [lvl, setLvl] = useState<string | null>(null)
  const obj = autre ? libre.trim() : but
  return (
    <div className="fv-full">
      <div className="fv-top">
        <button type="button" className="fv-x" onClick={onClose} aria-label="Fermer"><X size={20} /></button>
        <span className="fv-prog"><i className="d" /><i className={s === 1 ? 'd' : ''} /></span>
        <span className="fv-count">{s + 1}/2</span>
      </div>
      <div className="fv-stage">
        <div className="fv-stage-in">
          <span className="fv-k">Avant de commencer</span>
          {s === 0 ? (
            <>
              <h2 className="fv-h">Qu&apos;est-ce que tu veux réussir avec cette formation ?</h2>
              <div className="fv-opts">
                {BUTS.map(b => (
                  <button key={b} type="button" className={`fv-opt${!autre && but === b ? ' sel' : ''}`} onClick={() => { setBut(b); setAutre(false) }}>{b}</button>
                ))}
                <button type="button" className={`fv-opt${autre ? ' sel' : ''}`} onClick={() => setAutre(true)}>Autre, je l&apos;écris</button>
                {autre && <input id="bilan-libre" className="fv-input" autoFocus value={libre} maxLength={200} onChange={e => setLibre(e.target.value)} placeholder="En une phrase" />}
              </div>
              <p className="fv-muted">Ton objectif s&apos;affichera sur la fiche et à la fin, pour mesurer le chemin parcouru.</p>
            </>
          ) : (
            <>
              <h2 className="fv-h">Tu connais déjà ce sujet ?</h2>
              <div className="fv-opts">
                {NIVEAUX.map(([k, l]) => <button key={k} type="button" className={`fv-opt${lvl === k ? ' sel' : ''}`} onClick={() => setLvl(k)}>{l}</button>)}
              </div>
              {lvl === 'bien' && <p className="fv-muted">Tu pourras ouvrir directement les leçons qui t&apos;intéressent depuis le programme : les questions te diront ce que tu sais déjà.</p>}
            </>
          )}
        </div>
      </div>
      <div className="fv-foot">
        <div className="fv-foot-in">
          <button type="button" className="fv-ghost" onClick={onSkip}>Passer</button>
          {s === 0
            ? <button type="button" className="fv-btn" disabled={!obj} onClick={() => setS(1)}>Continuer</button>
            : <button type="button" className="fv-btn" disabled={!lvl} onClick={() => obj && lvl && onDone(obj, lvl)}>C&apos;est parti</button>}
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────── Leçon en étapes ─────────────────────────── */

function LessonPlayer(p: {
  formationTitle: string; entry: { lesson: Lesson; module: Module }; steps: Step[]; step: number; setStep: (s: number) => void
  lessonIndex: number; totalLessons: number; done: boolean; quizCount: number; quiz: QuizState
  onAnswer: (i: number, picked: number, correct: boolean) => void; action: ActionState | null
  onAction: (title: string, href: string | null, when: ActionWhen) => void; logementId: string | null
  onComplete: () => void; onClose: () => void; onNext: () => void
  notes: Record<string, string>; onNote: (lessonId: number, v: string) => void; bookmarked: boolean; vote: 1 | -1 | null; formationId: string | null; formationSlug: string
  relatedArticles: Array<{ label: string; slug: string }>; currentUserId: string | null; currentUserName: string | null
}) {
  const { lesson, module } = p.entry
  const steps = p.steps.length ? p.steps : [{ kind: 'content', title: null, blocks: [] } as Step]
  const s = steps[p.step]
  const last = p.step === steps.length - 1
  const [tools, setTools] = useState<null | 'notes' | 'question'>(null)
  const [note, setNote] = useState(p.notes[String(lesson.id)] ?? '')
  const [saved, setSaved] = useState(false)
  const [bm, setBm] = useState(p.bookmarked)
  const [vote, setVote] = useState<1 | -1 | null>(p.vote)
  const timer = useRef<NodeJS.Timeout | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const answerRef = useRef<HTMLDivElement>(null)
  const [calc, setCalc] = useState(PRIX_DEPART)

  // Nouvelle étape : tout remonter en haut, y compris le conteneur qui défile
  // (sinon le début de l'étape restait caché sous la barre de progression
  // collée en haut, 23/11/2026).
  useEffect(() => {
    let el: HTMLElement | null = stageRef.current
    while (el) { if (el.scrollTop > 0) el.scrollTop = 0; el = el.parentElement }
    window.scrollTo({ top: 0 })
  }, [p.step])

  // Lien d'action vers Mes prix : le logement de l'hôte déjà choisi
  const actionHref = (href: string | null) => {
    if (!href || !p.logementId || !href.startsWith('/dashboard/calculateurs')) return href
    const [path, hash] = href.split('#')
    return `${path}${path.includes('?') ? '&' : '?'}logement=${p.logementId}${hash ? `#${hash}` : ''}`
  }

  function updateNote(v: string) {
    setNote(v); setSaved(false); p.onNote(lesson.id, v)
    if (timer.current) clearTimeout(timer.current)
    if (!p.formationId) return
    timer.current = setTimeout(async () => {
      await saveLessonNote({ formationId: p.formationId!, moduleId: module.id, lessonId: lesson.id, content: v })
      setSaved(true)
    }, 700)
  }
  function toggleBm() {
    const add = !bm
    setBm(add)
    if (p.formationId) toggleLessonBookmark({ formationId: p.formationId, formationSlug: p.formationSlug, formationTitle: p.formationTitle, moduleId: module.id, lessonId: lesson.id, lessonTitle: lesson.title, add }).catch(() => setBm(!add))
  }
  function setV(v: 1 | -1) {
    const next = vote === v ? null : v
    setVote(next)
    if (p.formationId) voteLesson({ formationId: p.formationId, lessonId: lesson.id, vote: next ?? 0 }).catch(() => null)
  }

  const answered = s.kind === 'quiz' ? p.quiz[s.quiz.index] : undefined
  const canContinue = s.kind !== 'quiz' || !!answered

  function choisir(index: number, j: number, correct: boolean) {
    p.onAnswer(index, j, correct)
    // L'explication s'ouvre sous les réponses : l'amener à l'écran sur téléphone
    setTimeout(() => answerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60)
  }

  function next() {
    if (s.kind === 'calcul' && p.formationId) {
      const v = noteAvecPrix(note, prixMinimum(calc).total)
      if (timer.current) clearTimeout(timer.current)
      setNote(v); p.onNote(lesson.id, v)
      saveLessonNote({ formationId: p.formationId, moduleId: module.id, lessonId: lesson.id, content: v }).catch(() => null)
    }
    if (!last) { p.setStep(p.step + 1); return }
    if (p.quizCount === 0) p.onComplete()
    p.onNext()
  }

  const couv = couvertureDe(p.formationSlug, p.formationTitle)
  const gauche = s.kind === 'content'
    ? { k: p.step === 0 ? `Leçon ${p.lessonIndex + 1} sur ${p.totalLessons}, ${lesson.duration}` : lesson.title, t: p.step === 0 ? lesson.title : (s.title ?? lesson.title) }
    : s.kind === 'quiz' ? { k: 'Une question', t: s.quiz.question }
    : s.kind === 'calcul' ? { k: 'À toi de jouer', t: 'Trouve ton prix minimum' }
    : { k: lesson.title, t: 'À toi de jouer' }

  const nextLabel = last ? (p.lessonIndex + 1 >= p.totalLessons ? 'Terminer la formation' : 'Leçon suivante') : s.kind === 'calcul' ? 'Garder ce prix' : 'Continuer'

  return (
    <div className="fv-full fv-lesson">
      <article className="lb">
      <header className="lb-top">
        <button type="button" className="fv-x" onClick={p.onClose} aria-label="Fermer la leçon"><X size={18} /></button>
        <b>{couv.titre}</b>
        <span className="fv-prog" role="img" aria-label={`Étape ${p.step + 1} sur ${steps.length}`}>
          {steps.map((_, i) => <i key={i} className={i <= p.step ? 'd' : ''} />)}
        </span>
        <span className="lb-n" aria-hidden="true">{p.step + 1} sur {steps.length}</span>
        <button type="button" className={`fv-x${bm ? ' on' : ''}`} onClick={toggleBm} aria-label={bm ? 'Retirer des leçons gardées' : 'Garder pour plus tard'} aria-pressed={bm}>
          <BookmarkSimple size={18} weight={bm ? 'fill' : 'regular'} />
        </button>
      </header>

      <div className="lb-in">
        <div className="lb-g" style={{ background: couv.fond, color: couv.encre }}>
          <div className="lb-gi">
            <div className="lb-gt" key={p.step}>
              <p>{gauche.k}</p>
              <h1 className={gauche.t.length > 90 ? 'xl' : gauche.t.length > 45 ? 'l' : ''}>{gauche.t}</h1>
              {s.kind === 'calcul' && <output aria-live="polite">{prixMinimum(calc).total.toLocaleString('fr-FR')} €</output>}
            </div>
            <svg viewBox="0 130 300 270" aria-hidden="true" dangerouslySetInnerHTML={{ __html: couv.scene }} />
            <span className="lb-mini"><BookCover slug={p.formationSlug} titre="" /></span>
          </div>
        </div>
        <i className="lb-pli" aria-hidden="true" />
        <div className="lb-d">
        <div className="lb-s" ref={stageRef}>
          <div className="fv-stage-in" key={p.step}>
            {s.kind === 'content' && (
              <>
                <LessonContent blocks={s.blocks} quiz={{}} onAnswer={() => {}} action={null} onAction={() => {}} />
              </>
            )}

            {s.kind === 'calcul' && (
              <>
                <PrixMinimumExercice value={calc} onChange={setCalc} />
              </>
            )}

            {s.kind === 'quiz' && (
              <>
                <div className="fv-opts">
                  {s.quiz.options.map((o, j) => {
                    const cls = !answered ? '' : o.correct ? ' good' : answered.picked === j ? ' bad' : ' dim'
                    return (
                      <button key={j} type="button" className={`fv-opt${cls}`} disabled={!!answered} onClick={() => choisir(s.quiz.index, j, o.correct)}>
                        <span>{o.text}</span>
                      </button>
                    )
                  })}
                </div>
                <div ref={answerRef} role="status" aria-live="polite" className="fv-rep">
                  {answered && (
                    <>
                      <h2 className={answered.correct ? 'ok' : ''}>{answered.correct ? 'Exact' : 'Pas tout à fait'}</h2>
                      {s.quiz.explanation && <p dangerouslySetInnerHTML={{ __html: formatInline(s.quiz.explanation) }} />}
                      {!answered.correct && <small>Cette question reviendra dans ta révision, dans 7 jours.</small>}
                    </>
                  )}
                </div>
              </>
            )}

            {s.kind === 'action' && (
              <>
                <LessonContent
                  blocks={[{ ...s.action, href: actionHref(s.action.href) }]}
                  quiz={{}} onAnswer={() => {}}
                  action={p.action}
                  onAction={(t, h, w) => p.onAction(t, h, w)}
                  returnLabel={`${p.formationTitle} · ${lesson.title}`}
                />
              </>
            )}

            {last && (
              <div className="fv-tools">
                {p.done && <span className="fv-done"><CheckCircle size={18} weight="fill" /> Leçon terminée</span>}
                <div className="fv-tools-row">
                  <span className="fv-muted">Cette leçon était claire ?</span>
                  <button type="button" className={`fv-chip${vote === 1 ? ' on' : ''}`} onClick={() => setV(1)}>Oui</button>
                  <button type="button" className={`fv-chip${vote === -1 ? ' on' : ''}`} onClick={() => setV(-1)}>Pas assez</button>
                </div>
                <div className="fv-tools-row">
                  <button type="button" className={`fv-chip${tools === 'notes' ? ' on' : ''}`} onClick={() => setTools(tools === 'notes' ? null : 'notes')}><NotePencil size={14} /> Mes notes</button>
                  <button type="button" className={`fv-chip${tools === 'question' ? ' on' : ''}`} onClick={() => setTools(tools === 'question' ? null : 'question')}><ChatCircle size={14} /> Poser une question</button>
                </div>
                {p.relatedArticles.length > 0 && (
                  <div className="fv-art-l">
                    <span className="fv-muted">Pour aller plus loin</span>
                    {p.relatedArticles.map(a => <a key={a.slug} href={`https://guidhote.fr/blog/${a.slug}`} target="_blank" rel="noopener noreferrer">{a.label}</a>)}
                  </div>
                )}
                {tools === 'notes' && (
                  <div className="fv-notes">
                    <textarea id={`note-${lesson.id}`} value={note} onChange={e => updateNote(e.target.value)} rows={4} placeholder="Une idée à retenir, une chose à faire pour ton logement…" />
                    {saved && <small className="fv-saved"><Check size={12} weight="bold" /> Enregistré</small>}
                  </div>
                )}
                {tools === 'question' && p.formationId && (
                  <LessonComments formationId={p.formationId} lessonId={lesson.id} currentUserId={p.currentUserId} defaultDisplayName={p.currentUserName ?? undefined} />
                )}
              </div>
            )}
          </div>
        </div>

        <footer className="lb-f">
          <div>
            {p.step > 0 ? <button type="button" className="fv-back" onClick={() => p.setStep(p.step - 1)}>Retour</button> : <span />}
            <button type="button" className="fv-go" disabled={!canContinue} onClick={next}>{canContinue ? nextLabel : 'Choisis une réponse'}</button>
          </div>
        </footer>
        </div>
      </div>
      </article>
    </div>
  )
}

/* ─────────────────────────── Fin ─────────────────────────── */

function Fin(p: {
  title: string; slug: string; firstName: string | null; lessons: number; prix: number | null
  objectifs: string[]; objectif: string | null; celebrate: boolean; finished: boolean
  score: { good: number; total: number }; actionsDone: number; actionsTotal: number
  attestationHref: string | null; next: { slug: string; title: string } | null; onClose: () => void
}) {
  if (!p.finished) {
    return (
      <div className="fv-full">
        <div className="fv-top"><button type="button" className="fv-x" onClick={p.onClose} aria-label="Fermer"><X size={20} /></button></div>
        <div className="fv-stage"><div className="fv-stage-in"><h2 className="fv-h">Termine toutes les leçons pour voir ton bilan.</h2></div></div>
      </div>
    )
  }
  const chiffres = [
    p.prix ? { v: `${p.prix} €`, l: 'ton prix minimum' } : null,
    { v: String(p.lessons), l: p.lessons > 1 ? 'leçons terminées' : 'leçon terminée' },
    p.score.good > 0 ? { v: `${p.score.good} sur ${p.score.total}`, l: 'bonnes réponses' } : null,
    p.actionsDone > 0 ? { v: String(p.actionsDone), l: p.actionsDone > 1 ? 'actions faites' : 'action faite' } : null,
  ].filter((x): x is { v: string; l: string } => !!x)
  return (
    <div className="fv-end">
      <button type="button" className="fv-back" onClick={p.onClose}>Revenir à la formation</button>
      <section className={`fv-end-h${p.celebrate ? ' go' : ''}`}>
        <div className="fv-end-b">
          <div>
            <p>Formation terminée</p>
            <h1>Bravo{p.firstName ? ` ${p.firstName}` : ''}, un livre de plus sur ton <em>étagère</em></h1>
          </div>
          <div className="fv-end-n">{chiffres.map(c => <div key={c.l}><b>{c.v}</b><span>{c.l}</span></div>)}</div>
          <div className="fv-end-a">
            {p.attestationHref && <Link prefetch={false} href={p.attestationHref} className="fv-end-y">Voir mon attestation</Link>}
            <button type="button" onClick={p.onClose}>Revenir à la formation</button>
          </div>
        </div>
        <div className="fv-end-c"><BookCover slug={p.slug} titre={p.title} big /></div>
      </section>
      <div className="fv-end-g">
        <section className="fv-end-p">
          <h2>Ce que tu sais faire maintenant</h2>
          {p.objectif && <p className="fv-muted">Tu voulais : {p.objectif}</p>}
          <ul>{p.objectifs.map((o, i) => <li key={i}>{o}</li>)}</ul>
        </section>
        {p.next && (
          <Link href={`/dashboard/formations/${p.next.slug}`} className="fv-end-p fv-end-s">
            <BookCover slug={p.next.slug} titre={p.next.title} />
            <span>
              <span className="fv-muted">Ton prochain livre</span>
              <b>{couvertureDe(p.next.slug).resultat || p.next.title}</b>
              <span className="fv-end-o">Ouvrir</span>
            </span>
          </Link>
        )}
      </div>
    </div>
  )
}

const CSS = `
.fv { min-height: calc(100svh - var(--header-h)); }
.fv-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: 100%; padding: 14px 20px; border-radius: 15px; border: 0; background: var(--accent-text); color: var(--bg); font: inherit; font-size: 15.5px; font-weight: 700; cursor: pointer; text-decoration: none; transition: transform .12s, opacity .15s; }
.fv-btn:active { transform: scale(.98); }
.fv-btn:disabled { opacity: .45; cursor: default; }
.fv-ghost { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 13px 16px; border-radius: 15px; border: 1px solid var(--border); background: var(--surface); color: var(--text-2); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: none; }
.fv-ghost.wide { width: 100%; }
.fv-muted { font-size: 13px; color: var(--text-3); line-height: 1.5; margin: 0; }
.fv-mini { display: block; height: 7px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
.fv-mini i { display: block; height: 100%; border-radius: 99px; background: var(--accent-text); transition: width .4s; }
.fv a:focus-visible, .fv button:focus-visible, .fv input:focus-visible, .fv textarea:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }

/* Fiche */
.fv-fiche { padding: 20px var(--dash-page-px) 48px; display: flex; flex-direction: column; gap: 20px; }
.fv-cover { position: relative; border-radius: 26px; min-height: 230px; padding: 18px 26px 26px; display: flex; flex-direction: column; justify-content: space-between; gap: 14px; overflow: hidden; }
.fv-cover-nav { display: flex; justify-content: space-between; }
.fv-round { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.92); color: #13201B; border: 0; cursor: pointer; text-decoration: none; }
.fv-round.on { background: #FFD56B; }
.fv-cover-tag { align-self: flex-start; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #fff; background: rgba(0,0,0,.24); padding: 5px 11px; border-radius: 99px; }
.fv-cover-t { font-family: var(--font-fraunces), serif; font-weight: 400; font-size: clamp(30px, 3.6vw, 42px); line-height: 1.08; color: #fff; margin: 0; max-width: 18ch; text-shadow: 0 2px 18px rgba(0,0,0,.18); }
.fv-fiche-grid { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.fv-fiche-side { position: sticky; top: calc(var(--header-h) + 16px); }
.fv-metas { display: flex; gap: 14px; flex-wrap: wrap; font-size: 13px; color: var(--text-3); }
.fv-metas span { display: inline-flex; align-items: center; gap: 5px; }
.fv-metas.small { font-size: 12px; gap: 10px; }
.fv-goalrow { display: flex; justify-content: space-between; gap: 10px; font-size: 13.5px; color: var(--text-2); }
.fv-goalrow b { color: var(--text); }
.fv-done-banner { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 18px; border: 1px solid var(--accent-border); background: var(--accent-bg); color: var(--text); font: inherit; text-align: left; cursor: pointer; }
.fv-done-banner b { display: block; font-size: 15px; }
.fv-done-banner small { display: block; font-size: 12.5px; color: var(--text-2); }
.fv-done-banner > span:nth-child(2) { flex: 1; }
.fv-medal-s { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; color: #3A2A00; background: radial-gradient(circle at 35% 30%, #FFF1C4, #FFD56B 55%, #E5B53F); }
.fv-can { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 9px; }
.fv-can li { display: flex; gap: 10px; align-items: flex-start; font-size: 15px; color: var(--text-2); line-height: 1.45; }
.fv-can li svg { flex-shrink: 0; margin-top: 1px; color: var(--success-1); }
.fv-mod { border-bottom: 1px solid var(--border); }
.fv-mod:last-child { border-bottom: 0; }
.fv-mod.cur { background: var(--accent-bg); }
.fv-mod-m { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.fv-mod-m b { font-size: 14.5px; color: var(--text); line-height: 1.3; }
.fv-mod-m small { font-size: 12px; color: var(--text-3); }
.fv-nd { width: 30px; height: 30px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; font-weight: 700; font-size: 12.5px; color: var(--text-3); box-shadow: inset 0 0 0 2px var(--border); }
.fv-nd.d { background: var(--accent-text); color: var(--bg); box-shadow: none; }
.fv-nd.n { color: var(--accent-text); box-shadow: inset 0 0 0 2px var(--accent-text); }
.fv-mod-lesson { display: flex; gap: 10px; align-items: center; padding: 9px 4px; border: 0; background: none; font: inherit; font-size: 13.5px; color: var(--text-2); text-align: left; cursor: pointer; border-radius: 9px; }
.fv-mod-lesson small { font-size: 11.5px; color: var(--text-muted); }
.fv-dot { width: 16px; height: 16px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px var(--border); color: var(--bg); }
.fv-dot.d { background: var(--success-1); box-shadow: none; }

/* Plein écran (bilan, leçon) : un seul axe de 680 px pour la barre d'étapes, le texte et le pied (22/12/2026) */
.fv-full { display: flex; flex-direction: column; min-height: calc(100svh - var(--header-h) + 10px); background: var(--frame-bg); }
@supports (overflow: clip) { .dash-main:has(.fv-full) { overflow: clip !important; } }
.fv-top { position: sticky; top: var(--header-h); z-index: 5; display: grid; grid-template-columns: minmax(44px, 1fr) minmax(0, 680px) minmax(44px, 1fr); align-items: center; padding: 12px 0; background: var(--frame-bg); }
.fv-top > :nth-child(3) { justify-self: end; }
.fv-prog { display: flex; gap: 5px; }
.fv-prog i { flex: 1; height: 5px; border-radius: 9px; background: var(--border); transition: background .3s; }
.fv-prog i.d { background: var(--accent-text); }
.fv-count { justify-self: end; font-size: 13px; color: var(--text-3); }
.fv-stage { flex: 1; display: flex; justify-content: center; padding: 40px 20px 44px; }
.fv-stage-in { width: 100%; max-width: 680px; min-width: 0; display: flex; flex-direction: column; gap: 26px; animation: fvStep .3s ease both; }
.fv-lesson .lc { font-size: 17px; line-height: 1.68; }
.fv-k { font-size: 14px; color: var(--text-3); }
.fv-h { font-family: var(--font-fraunces), serif; font-weight: 300; font-size: clamp(30px, 3.4vw, 42px); line-height: 1.1; letter-spacing: -.02em; color: var(--text); margin: 0; text-wrap: balance; overflow-wrap: break-word; }
.fv-opt { display: block; width: 100%; text-align: left; padding: 17px 20px; border-radius: 16px; border: 1.5px solid var(--border); background: var(--panel-bg); color: var(--text); font: inherit; font-size: 17px; line-height: 1.4; cursor: pointer; transition: border .15s, background .15s; }
.fv-opt:hover:not(:disabled) { border: 1.5px solid var(--accent-text); }
.fv-opt:disabled { cursor: default; }
.fv-opt.sel, .fv-opt.good { border: 1.5px solid var(--accent-text); background: var(--accent-bg); font-weight: 600; box-shadow: inset 0 0 0 1px var(--accent-text); }
.fv-opt.bad { border: 1.5px solid #C99A2E; background: rgba(255,213,107,.16); box-shadow: inset 0 0 0 1px #C99A2E; }
.fv-opt.dim { opacity: .5; }
.fv-rep:empty { display: none; }
.fv-rep h2 { margin: 0 0 6px; font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 24px; color: var(--text); }
.fv-rep h2.ok { color: var(--accent-text); }
.fv-rep p { margin: 0; font-size: 17px; line-height: 1.6; color: var(--text-2); }
.fv-rep small { display: block; margin-top: 8px; font-size: 14px; color: var(--text-3); }
.fv-foot { position: sticky; bottom: 0; z-index: 5; padding: 14px 20px calc(14px + env(safe-area-inset-bottom)); background: var(--frame-bg); border-top: 1px solid var(--border); }
.fv-foot-in { max-width: 680px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.fv-back { padding: 12px 0; border: 0; background: none; font: inherit; font-size: 14.5px; font-weight: 600; color: var(--accent-text); cursor: pointer; }
.fv-go, .fv-end-y { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 26px; border: 0; border-radius: 99px; background: #004C3F; color: #fff; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; text-decoration: none; }
[data-theme=dark] .fv-go, .fv-end-y { background: #FFD56B; color: #3A2C00; }
.fv-go:disabled { background: var(--surface-2); color: var(--text-3); cursor: default; }
.fv-art-l { display: flex; flex-direction: column; gap: 6px; font-size: 14.5px; }
.fv-art-l a { color: var(--accent-text); font-weight: 600; text-decoration: none; }

/* Leçon en livre ouvert (23/12/2026) : à gauche le titre ou la question sur la
   couverture, à droite le texte ou les réponses. La page de gauche reste à
   l'écran quand le texte est long. */
.fv-lesson { padding: 20px var(--dash-page-px); }
.lb { --lb-h: calc(100svh - var(--header-h) - 30px); flex: 1; display: flex; flex-direction: column; min-height: var(--lb-h); border-radius: 20px; background: var(--panel-bg); box-shadow: 0 0 0 1px var(--panel-border); overflow: clip; }
.lb-top { position: sticky; top: var(--header-h); z-index: 6; display: flex; align-items: center; gap: 16px; height: 64px; padding: 0 12px; background: var(--panel-bg); border-bottom: 1px solid var(--line-soft); }
.lb-top > b { font-weight: 600; font-size: 15px; white-space: nowrap; }
.lb-top .fv-prog { flex: 1; margin: 0 12px; }
.lb-n { font-size: 14px; color: var(--text-3); white-space: nowrap; }
.lb-in { position: relative; flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.18fr); }
.lb-g { min-width: 0; }
.lb-gi { position: sticky; top: calc(var(--header-h) + 65px); display: flex; flex-direction: column; height: calc(var(--lb-h) - 62px); max-height: 100%; overflow: hidden; }
.lb-gt { flex-shrink: 0; padding: 44px 40px 28px; animation: fvStep .3s ease both; }
.lb-gt p { margin: 0; font-size: 14.5px; opacity: .78; }
.lb-gt h1 { margin: 10px 0 0; font-family: var(--font-fraunces), serif; font-weight: 300; font-size: clamp(32px, 3.3vw, 46px); line-height: 1.1; letter-spacing: -.02em; text-wrap: balance; overflow-wrap: break-word; }
.lb-gt h1.l { font-size: clamp(28px, 2.7vw, 38px); line-height: 1.14; }
.lb-gt h1.xl { font-size: clamp(24px, 2.1vw, 30px); line-height: 1.2; }
.lb-gt output { display: block; margin-top: 22px; font-family: var(--font-fraunces), serif; font-weight: 300; font-size: clamp(72px, 7.6vw, 104px); line-height: 1; letter-spacing: -.02em; white-space: nowrap; font-variant-numeric: tabular-nums; }
.lb-gi > svg { display: block; flex-shrink: 0; width: 100%; height: auto; aspect-ratio: 300/270; margin: auto 0 -2px; overflow: visible; }
.lb-gi > svg > * { filter: drop-shadow(0 -1px 5px rgba(0,20,15,.28)); }
.lb-mini { display: none; }
.lb-mini .bk-t { display: none; }
.lb-pli { position: absolute; top: 0; bottom: 0; left: calc(100% / 2.18 - 27px); width: 54px; pointer-events: none; z-index: 3; background: linear-gradient(90deg, rgba(0,20,14,0), rgba(0,20,14,.13) 50%, rgba(0,20,14,0)); }
.lb-d { display: flex; flex-direction: column; min-width: 0; }
.lb-s { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 44px 46px 28px; }
.lb-s .fv-stage-in { max-width: 700px; margin: 0 auto; }
.lb-f { position: sticky; bottom: 0; z-index: 2; padding: 14px 46px 22px; background: var(--panel-bg); }
.lb-f > div { max-width: 700px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
@media (max-width: 1000px) {
  .lb-in { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; }
  .lb-pli, .lb-gi > svg { display: none; }
  .lb-gi { position: static; height: auto; max-height: none; display: grid; grid-template-columns: minmax(0, 1fr) 88px; gap: 18px; padding: 24px 30px; align-items: start; }
  .lb-gt { padding: 0; }
  .lb-mini { display: block; }
  .lb-s { justify-content: flex-start; padding: 30px 30px 24px; }
  .lb-f { padding: 14px 30px 22px; }
}

/* Fin */
.fv-end { padding: 20px var(--dash-page-px) 48px; display: flex; flex-direction: column; gap: 10px; color: var(--text); }
.fv-end-a { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 24px; }
.fv-end-a button { padding: 10px 0; border: 0; background: none; color: rgba(255,255,255,.88); font: inherit; font-size: 14.5px; cursor: pointer; }
.fv-end-h { display: grid; grid-template-columns: minmax(0, 1fr) clamp(200px, 24vw, 290px); gap: 44px; padding: 36px 40px; border-radius: 20px; color: #fff; background: linear-gradient(155deg, #0A5A4A 0%, #004C3F 45%, #00261F 100%); overflow: hidden; }
.fv-end-h.go .fv-end-c { animation: fvPose .8s cubic-bezier(.2,1.2,.4,1) both; }
@keyframes fvPose { from { opacity: 0; transform: translateY(-40px) rotate(-6deg); } to { opacity: 1; transform: none; } }
.fv-end-b { display: flex; flex-direction: column; justify-content: space-between; gap: 28px; min-width: 0; }
.fv-end-b p { margin: 0; color: rgba(255,255,255,.76); }
.fv-end-b h1 { margin: 12px 0 0; font-family: var(--font-fraunces), serif; font-weight: 300; font-size: clamp(35px, 4vw, 54px); line-height: 1.07; letter-spacing: -.015em; max-width: 17ch; text-wrap: balance; }
.fv-end-b h1 em { color: #FFD56B; }
.fv-end-n { display: flex; flex-wrap: wrap; gap: 18px 44px; }
.fv-end-n b { display: block; font-family: var(--font-fraunces), serif; font-weight: 300; font-size: 40px; line-height: 1.1; white-space: nowrap; }
.fv-end-n span { font-size: 14px; color: rgba(255,255,255,.8); }
.fv-end-y { align-self: flex-start; }
.fv-end-g { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: 10px; }
.fv-end-p { padding: 30px 32px; border-radius: 20px; background: var(--panel-bg); border: 1px solid var(--panel-border); color: var(--text); text-decoration: none; min-width: 0; }
.fv-end-p h2, .fv-end-s > span:not(.bk) > b { display: block; margin: 0; font-family: var(--font-fraunces), serif; font-weight: 400; font-size: 24px; line-height: 1.2; }
.fv-end-p ul { list-style: none; margin: 12px 0 0; padding: 0; }
.fv-end-p li { padding: 11px 0; border-top: 1px solid var(--line-soft); font-size: 15px; line-height: 1.45; }
.fv-end-p li:first-child { border-top: 0; }
.fv-end-s { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 26px; align-items: center; }
.fv-end-s > span:not(.bk) > b { margin: 8px 0 14px; }
.fv-end-o { color: var(--accent-text); font-weight: 600; font-size: 14px; }
.fv-x { width: 40px; height: 40px; padding: 0; flex-shrink: 0; border-radius: 50%; display: grid; place-items: center; border: 0; background: var(--tile-bg); color: var(--text); cursor: pointer; }
.fv-x.on { color: var(--accent-text); }
@keyframes fvStep { from { opacity: 0; transform: translateX(14px); } to { opacity: 1; transform: none; } }
.fv-opts { display: flex; flex-direction: column; gap: 10px; }
.fv-input { width: 100%; padding: 14px 16px; border-radius: 14px; border: 1.5px solid var(--border); background: var(--surface); color: var(--text); font: inherit; font-size: 15px; }
.fv-tools { margin-top: 12px; padding-top: 16px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
.fv-tools-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.fv-done { display: inline-flex; align-items: center; gap: 7px; font-size: 14px; font-weight: 600; color: var(--success-1); }
.fv-chip { display: inline-flex; align-items: center; gap: 6px; padding: 7px 13px; border-radius: 99px; border: 1px solid var(--border); background: var(--surface); color: var(--text-2); font: inherit; font-size: 13px; cursor: pointer; }
.fv-chip.on { border: 1px solid var(--accent-border); background: var(--accent-bg); color: var(--accent-text); font-weight: 600; }
.fv-notes { display: flex; flex-direction: column; gap: 6px; }
.fv-notes textarea { width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 14px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font: inherit; font-size: 14px; line-height: 1.55; resize: vertical; }
.fv-saved { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--success-1); font-weight: 600; }


@media (max-width: 1000px) {
  .fv-fiche-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 767px) {
  .fv-fiche { padding: 0 0 calc(32px + env(safe-area-inset-bottom)); gap: 0; }
  .fv-cover { border-radius: 0; min-height: 200px; padding: 14px 16px 34px; }
  .fv-cover-t { display: none; }
  .fv-fiche-grid { display: block; margin-top: -20px; position: relative; background: var(--bg); border-radius: 22px 22px 0 0; padding: 18px 16px 0; }
  .fv-fiche-side { display: none; }
  .fv-full { position: fixed; inset: 0; z-index: 120; min-height: 0; overflow-y: auto; }
  .fv-top { top: 0; grid-template-columns: 44px minmax(0, 1fr) 44px; gap: 6px; padding: calc(8px + env(safe-area-inset-top)) 10px 8px; }
  .fv-stage { padding: 22px 20px 32px; }
  .fv-lesson .lc { font-size: 16.5px; }
  .fv-foot { margin-top: auto; }
  .fv-full, .fv-top, .fv-foot { background: var(--bg); }
  .fv-lesson { padding: 0; background: var(--panel-bg); }
  .lb { min-height: 100%; border-radius: 0; box-shadow: none; overflow: visible; }
  .lb-top { top: 0; height: auto; gap: 10px; padding: calc(10px + env(safe-area-inset-top)) 14px 10px; }
  .lb-top > b { display: none; }
  .lb-top .fv-prog { margin: 0 4px; }
  .lb-gi { padding: 24px 20px; }
  .lb-gt h1 { font-size: 30px; }
  .lb-gt h1.l { font-size: 25px; }
  .lb-gt h1.xl { font-size: 21px; }
  .lb-gt output { margin-top: 14px; font-size: 68px; }
  .lb-s { padding: 24px 20px; }
  .lb-f { padding: 12px 20px calc(14px + env(safe-area-inset-bottom)); }
  .fv-end { padding: 10px 16px 32px; }
  .fv-end-h { grid-template-columns: minmax(0, 1fr); gap: 22px; padding: 22px 20px 26px; }
  .fv-end-c { order: -1; width: 150px; }
  .fv-end-p { padding: 24px 20px; }
  .fv-end-s { grid-template-columns: 120px minmax(0, 1fr); gap: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .fv-stage-in, .lb-gt, .fv-end-h.go .fv-end-c { animation: none; }
}
`
