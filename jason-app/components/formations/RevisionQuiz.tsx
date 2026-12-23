'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Brain, CheckCircle, XCircle, ArrowRight, Play } from '@phosphor-icons/react/dist/ssr'
import { reviewLessonQuestion } from '@/app/dashboard/formations/actions'
import type { RevisionQuestion } from '@/lib/formations/revision'

function dueLabel(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
}

export default function RevisionQuiz({ questions, variant = 'card', next = null, nextDue = null }: {
  questions: RevisionQuestion[]
  /** livre : bloc de l'espace Formations, sans icône (22/12/2026) */
  variant?: 'card' | 'hub' | 'livre'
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
    <section style={variant === 'hub' ? s.hub : variant === 'livre' ? s.livre : s.card} className={variant === 'hub' ? undefined : variant === 'livre' ? 'fh-p' : 'jm-card'} aria-label="Révision de tes formations">
      {variant === 'hub' ? (
        <span style={s.sub}>{done ? (questions.length > 0 ? 'Révision terminée' : 'Rien à revoir aujourd\u2019hui') : `Question ${i + 1} sur ${questions.length} · ${q.formationTitle}`}</span>
      ) : variant === 'livre' ? (
        <span style={s.sub}>{done ? `Révision terminée, ${good} bonne${good > 1 ? 's' : ''} réponse${good > 1 ? 's' : ''} sur ${questions.length}` : `À revoir, question ${i + 1} sur ${questions.length} · ${q.formationTitle}`}</span>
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
          <div style={variant === 'hub' ? s.qHub : variant === 'livre' ? { ...s.qHub, fontSize: 22 } : s.q}>{q.text}</div>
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
// le score en anneau, la date des prochaines questions et la leçon à reprendre.
function HubIdle({ answered, good, next, nextDue }: { answered: number; good: number; next: { title: string; href: string } | null; nextDue: string | null }) {
  const R = 30
  const C = 2 * Math.PI * R
  const part = answered > 0 ? good / answered : 1
  const due = nextDue ? new Date(nextDue) : null
  const fmt = (o: Intl.DateTimeFormatOptions) => due!.toLocaleDateString('fr-FR', { ...o, timeZone: 'Europe/Paris' })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span style={{ position: 'relative', width: 72, height: 72, flexShrink: 0 }}>
          <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
            <circle cx="36" cy="36" r={R} fill="none" stroke="var(--tile-bg)" strokeWidth="7" />
            <circle cx="36" cy="36" r={R} fill="none" stroke={answered > 0 ? 'var(--accent-text)' : '#FFD56B'} strokeWidth="7" strokeLinecap="round"
              strokeDasharray={`${C * (answered > 0 ? part : 0.25)} ${C}`} transform="rotate(-90 36 36)" />
          </svg>
          <span style={s.ringTxt}>{answered > 0 ? `${good}/${answered}` : <Brain size={24} weight="duotone" />}</span>
        </span>
        <span style={{ minWidth: 0 }}>
          <span style={s.big}>{answered === 0 ? 'Ta mémoire travaille' : good === answered ? 'Sans faute, bravo !' : good > 0 ? 'Bien joué, on continue' : 'On les reverra ensemble'}</span>
          <span style={{ ...s.p, display: 'block', marginTop: 4 }}>
            {answered > 0 ? 'Se reposer une question quelques jours après aide à la retenir.' : 'Les questions de tes leçons reviennent ici 7 jours plus tard.'}
          </span>
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {due && (
          <span style={s.due}>
            <span style={s.dueDate}><b style={s.dueDay}>{fmt({ day: 'numeric' })}</b>{fmt({ month: 'short' }).replace('.', '')}</span>
            <span><span style={s.sub}>Prochaines questions</span><b style={{ fontSize: 13.5, color: 'var(--text)' }}>{dueLabel(nextDue!)}</b></span>
          </span>
        )}
        {next && (
          <Link prefetch={false} href={next.href} style={s.next}>
            <span style={s.play}><Play size={14} weight="fill" /></span>
            <span style={{ minWidth: 0, flex: 1 }}><span style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,.65)', fontWeight: 400 }}>En attendant</span>{next.title}</span>
            <ArrowRight size={14} weight="bold" style={{ flexShrink: 0 }} />
          </Link>
        )}
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  hub: { display: 'flex', flexDirection: 'column', gap: '12px', marginTop: 4 },
  livre: { display: 'flex', flexDirection: 'column', gap: 14 },
  big: { display: 'block', fontFamily: 'var(--font-fraunces), serif', fontSize: 19, lineHeight: 1.3, color: 'var(--text)', margin: 0 },
  next: { flex: '2 1 220px', display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', borderRadius: 14, background: 'linear-gradient(150deg,#0A5A4A,#00332A)', color: '#fff', textDecoration: 'none', fontSize: 14, fontWeight: 600 },
  play: { width: 32, height: 32, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#FFD56B', color: '#3A2C00' },
  due: { flex: '1 1 180px', display: 'flex', alignItems: 'center', gap: 11, padding: '11px 14px', borderRadius: 14, background: 'var(--tile-bg)' },
  dueDate: { width: 42, flexShrink: 0, textAlign: 'center', borderRadius: 10, padding: '4px 0', background: 'var(--surface)', fontSize: 10.5, color: 'var(--accent-text)' },
  dueDay: { display: 'block', fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 18, lineHeight: 1.1 },
  ringTxt: { position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: 'var(--font-fraunces), serif', fontSize: 19, color: 'var(--accent-text)' },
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
