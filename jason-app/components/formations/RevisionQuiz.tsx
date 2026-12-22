'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Brain, CheckCircle, XCircle, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { reviewLessonQuestion } from '@/app/dashboard/formations/actions'
import type { RevisionQuestion } from '@/lib/formations/revision'

function dueLabel(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
}

export default function RevisionQuiz({ questions, variant = 'card', next = null, nextDue = null }: {
  questions: RevisionQuestion[]
  variant?: 'card' | 'hub'
  next?: { title: string; href: string } | null
  nextDue?: string | null
}) {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [good, setGood] = useState(0)
  const done = i >= questions.length
  const q = questions[Math.max(0, Math.min(i, questions.length - 1))]

  function answer(j: number) {
    if (picked !== null) return
    setPicked(j)
    const correct = q.options[j].correct
    if (correct) setGood(g => g + 1)
    reviewLessonQuestion({ formationId: q.formationId, lessonId: q.lessonId, question: q.question, correct }).catch(() => null)
  }

  return (
    <section style={variant === 'hub' ? s.hub : s.card} className={variant === 'hub' ? undefined : 'jm-card'} aria-label="Révision de tes formations">
      {variant === 'hub' ? (
        <span style={s.sub}>{done ? (questions.length > 0 ? 'Révision terminée' : 'Rien à revoir aujourd\u2019hui') : `Question ${i + 1} sur ${questions.length} · ${q.formationTitle}`}</span>
      ) : <div style={s.head}>
        <span style={s.ico}><Brain size={18} weight="duotone" /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={s.title}>{done ? 'Révision terminée' : 'Pour ne pas oublier'}</span>
          <span style={s.sub}>{done ? `${good} bonne${good > 1 ? 's' : ''} réponse${good > 1 ? 's' : ''} sur ${questions.length}` : `Question ${i + 1} sur ${questions.length} · ${q.formationTitle}`}</span>
        </span>
      </div>}
      {done ? (
        variant === 'hub' ? <HubIdle answered={questions.length} good={good} next={next} nextDue={nextDue} /> :
        <p style={s.p}>Se reposer une question quelques jours plus tard est l&apos;un des moyens les plus sûrs de retenir. Prochaine révision quand tu auras avancé dans tes formations.</p>
      ) : (
        <>
          <div style={variant === 'hub' ? s.qHub : s.q}>{q.text}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {q.options.map((o, j) => {
              const show = picked !== null
              const style = !show ? s.opt : o.correct ? { ...s.opt, ...s.good } : picked === j ? { ...s.opt, ...s.bad } : { ...s.opt, opacity: 0.55 }
              return (
                <button key={j} type="button" onClick={() => answer(j)} disabled={show} style={style}>
                  {show && o.correct && <CheckCircle size={16} weight="fill" color="var(--success-1)" style={{ flexShrink: 0 }} />}
                  {show && !o.correct && picked === j && <XCircle size={16} weight="fill" color="var(--danger)" style={{ flexShrink: 0 }} />}
                  <span>{o.text}</span>
                </button>
              )
            })}
          </div>
          {picked !== null && (
            <div style={s.why} aria-live="polite">
              <b style={{ color: 'var(--text)' }}>{q.options[picked].correct ? 'Bien retenu.' : 'À revoir.'}</b> {q.explanation}
              <span style={{ display: 'flex', gap: '12px', marginTop: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button type="button" className="btn-primary" onClick={() => { setI(n => n + 1); setPicked(null) }} style={{ fontSize: '13px', padding: '8px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {i + 1 < questions.length ? 'Question suivante' : 'Terminer'} <ArrowRight size={13} />
                </button>
                {(variant === 'hub' || !q.options[picked].correct) && (
                  <Link prefetch={false} href={`/dashboard/formations/${q.slug}?lecon=${q.lessonId}`} style={{ fontSize: '13px', color: 'var(--accent-text)', fontWeight: 600 }}>Relire la leçon</Link>
                )}
              </span>
            </div>
          )}
        </>
      )}
    </section>
  )
}

// Suite du bloc une fois les questions faites (ou sans question à revoir) :
// le score, la date des prochaines questions et la leçon à reprendre.
function HubIdle({ answered, good, next, nextDue }: { answered: number; good: number; next: { title: string; href: string } | null; nextDue: string | null }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {answered > 0 ? (
        <p style={s.big}>{good} bonne{good > 1 ? 's' : ''} réponse{good > 1 ? 's' : ''} sur {answered}{good === answered ? ', bien retenu.' : '.'}</p>
      ) : (
        <p style={s.big}>Les petites questions de tes leçons reviennent ici 7 jours plus tard.</p>
      )}
      <p style={s.p}>
        {nextDue
          ? <>Tes prochaines questions arrivent <b style={{ color: 'var(--text)' }}>{dueLabel(nextDue)}</b>. Se les reposer quelques jours après est l&apos;un des moyens les plus sûrs de retenir.</>
          : <>Réponds aux questions à la fin de tes leçons : elles reviendront ici pour t&apos;aider à les retenir.</>}
      </p>
      {next && (
        <Link prefetch={false} href={next.href} style={s.next}>
          <span style={{ minWidth: 0 }}><span style={{ display: 'block', fontSize: 12, color: 'var(--text-3)' }}>En attendant</span>{next.title}</span>
          <ArrowRight size={14} weight="bold" style={{ flexShrink: 0 }} />
        </Link>
      )}
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  hub: { display: 'flex', flexDirection: 'column', gap: '12px', marginTop: 4 },
  big: { fontFamily: 'var(--font-fraunces), serif', fontSize: 19, lineHeight: 1.3, color: 'var(--text)', margin: 0 },
  next: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '11px 14px', borderRadius: 12, background: 'var(--tile-bg)', color: 'var(--text)', textDecoration: 'none', fontSize: 14, fontWeight: 600 },
  card: { background: 'var(--surface)', border: '1px solid var(--line-soft)', borderRadius: 'var(--card-radius)', padding: 'var(--card-pad)', display: 'flex', flexDirection: 'column', gap: '12px' },
  head: { display: 'flex', gap: '12px', alignItems: 'center' },
  ico: { width: '36px', height: '36px', borderRadius: '11px', background: 'var(--accent-bg)', color: 'var(--accent-text)', display: 'grid', placeItems: 'center', flexShrink: 0 },
  title: { display: 'block', fontSize: '15px', fontWeight: 700, color: 'var(--text)' },
  sub: { display: 'block', fontSize: '12.5px', color: 'var(--text-3)', marginTop: '1px' },
  q: { fontSize: '15px', fontWeight: 600, color: 'var(--text)', lineHeight: 1.5 },
  qHub: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 18, color: 'var(--text)', lineHeight: 1.35 },
  opt: { display: 'flex', gap: '8px', alignItems: 'center', textAlign: 'left', width: '100%', padding: '9px 12px', borderRadius: '11px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-2)', fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit', lineHeight: 1.4 },
  good: { border: '1.5px solid var(--success-1)', background: 'var(--success-bg)', color: 'var(--text)' },
  bad: { border: '1.5px solid var(--danger)', background: 'var(--danger-bg)' },
  why: { fontSize: '13.5px', color: 'var(--text-2)', lineHeight: 1.55, background: 'var(--surface-2)', borderRadius: '11px', padding: '10px 12px' },
  p: { fontSize: '13.5px', color: 'var(--text-2)', lineHeight: 1.55, margin: 0 },
}
