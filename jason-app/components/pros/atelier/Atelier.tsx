'use client'

// Ma fiche des pros (atelier du 27/10/2026, refait le 23/12/2026 d'après les
// maquettes validées par Jason). Commun aux trois métiers :
// - la fiche elle-même sert de menu : chaque partie a son bouton « Modifier » ;
// - ordinateur : les parties en haut, la fiche à gauche, la partie ouverte à
//   droite ; téléphone et tablette : la fiche se descend, une partie s'ouvre en
//   plein écran avec « précédente / suivante » en toutes lettres. Rien à faire
//   glisser sur le côté (beaucoup de pros ne le devinent pas) ;
// - tout est enregistré tout seul, la fiche publique change au clic « Mettre en
//   ligne » (une reconstruction du site, pas dix) ;
// - « Revoir » liste ce qui va changer, avec « Annuler » par partie.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, ArrowLeft, ArrowSquareOut, CheckCircle, Check, PaperPlaneTilt, Warning, CircleNotch, Lightbulb } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { HH_CSS } from '@/app/dashboard/hub-css'
import { listeFr, pendingLabel } from '@/lib/pros/fiche-draft'
import { completude, type CompletudeInput } from '@/lib/pros/completude'
import type { ProMetier } from '@/lib/pros/fiche-vitrine'
import type { SaveStatus } from './useFicheDraft'
import FicheVivante, { VueHote, type PreviewData } from './FicheVivante'
import { AT_CSS } from './atelier-css'
import { ui } from './ui'

export interface AtelierSection {
  id: string
  group: string
  label: string
  /** Nom court : parties en haut (ordinateur) et bouton « partie précédente » */
  court?: string
  icon: ReactNode
  /** Une ligne : « 3 formules, dès 230 € » */
  summary: string
  /** À reprendre (texte ambre dans la liste) */
  attention?: string | null
  /** Rien à faire de plus */
  done?: boolean
  title: ReactNode
  desc?: ReactNode
  content: ReactNode
  /** Déjà écrit en base (photos, logo) : pas d'« Annuler » dans Revoir */
  noRevert?: boolean
}

export type PublishState =
  | { kind: 'idle' }
  | { kind: 'publishing' }
  | { kind: 'done'; live: boolean; warning?: string; rebuildFailed?: boolean }
  | { kind: 'error'; message: string; section?: string }

export interface AtelierProps {
  statusLabel: string
  isActive: boolean
  publicUrl: string | null
  headerActions?: ReactNode
  banners?: ReactNode
  /** Suivi d'activité (aperçu admin) */
  overview?: ReactNode
  sections: AtelierSection[]
  active: string
  onActive: (id: string) => void
  pending: string[]
  saveStatus: SaveStatus
  saveError?: string | null
  publish: PublishState
  onPublish: () => void
  onRevert: (ids: string[]) => void
  preview: PreviewData
  completude: { input: CompletudeInput; metier: ProMetier; /** Ancre d'un point → partie */ anchors: Record<string, string> }
}

/** Téléphone et tablette : sous 1 100 px, la fiche et l'éditeur ne tiennent pas côte à côte */
function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1099px)')
    const on = () => setNarrow(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return narrow
}

const HORS_SUITE = 'abonnement'

export default function Atelier(p: AtelierProps) {
  const narrow = useNarrow()
  const [plein, setPlein] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const panRef = useRef<HTMLDivElement>(null)
  const current = p.sections.find(s => s.id === p.active) ?? p.sections[0]
  const pendingSet = new Set(p.pending)
  // L'abonnement n'est pas une partie de la fiche : hors de la suite « partie 2 sur 8 »
  const suite = p.sections.filter(s => s.id !== HORS_SUITE)
  const idx = suite.indexOf(current)
  const prev = idx > 0 ? suite[idx - 1] : null
  const next = idx >= 0 ? suite[idx + 1] ?? null : null
  const { next: conseil } = completude(p.completude.input, p.completude.metier)
  const conseilId = conseil ? p.completude.anchors[conseil.anchor] : undefined
  const fullScreen = narrow && plein

  // Retour du téléphone : ferme la partie au lieu de quitter la page
  const pushed = useRef(false)
  const derniere = useRef(p.active)
  derniere.current = p.active
  const revenir = useCallback(() => {
    setPlein(false)
    // La fiche se rouvre là où le pro l'avait laissée
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(`fiche-${derniere.current}`)?.scrollIntoView({ block: 'start' })))
  }, [])
  useEffect(() => {
    const onPop = () => { if (pushed.current) { pushed.current = false; revenir() } }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [revenir])
  function fermer() {
    if (pushed.current) window.history.back()
    else revenir()
  }

  // Une partie en plein écran : la barre du bas de l'app laisse la place
  useEffect(() => {
    document.documentElement.classList.toggle('at-plein', fullScreen)
    return () => document.documentElement.classList.remove('at-plein')
  }, [fullScreen])

  function open(id: string, suivre = true) {
    p.onActive(id)
    if (narrow) {
      if (!pushed.current) { pushed.current = true; window.history.pushState(window.history.state, '') }
      setPlein(true)
      requestAnimationFrame(() => window.scrollTo({ top: 0 }))
    } else requestAnimationFrame(() => {
      panRef.current?.scrollTo({ top: 0 })
      if (suivre) document.getElementById(`fiche-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  }

  // Une erreur à la mise en ligne ouvre la partie concernée
  useEffect(() => {
    if (p.publish.kind === 'error' && p.publish.section) open(p.publish.section)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.publish])

  const corps = (
    <>
      {p.publish.kind === 'error' && <p className="at-err" role="alert">{p.publish.message}</p>}
      {current.desc && <p className="at-dit">{current.desc}</p>}
      <div className="at-corps" key={current.id}>{current.content}</div>
    </>
  )

  return (
    <div className={`at${narrow ? ' tel' : ''}${fullScreen && !prev && !next ? ' seul' : ''}`}>
      <InlineStyle css={HH_CSS} />
      <InlineStyle css={AT_CSS} />
      {fullScreen ? (
        <>
          <div className="at-ph-top">
            <button type="button" className="at-back" onClick={fermer}><ArrowLeft size={18} weight="bold" /> Ma fiche</button>
            <SaveBadge status={p.saveStatus} compact />
          </div>
          <div className="at-ph-hero">
            {idx >= 0 && <small>Partie {idx + 1} sur {suite.length}</small>}
            <h2>{current.title}</h2>
            {idx >= 0 && <div className="at-prog" aria-hidden="true">{suite.map((s, i) => <i key={s.id} className={i <= idx ? 'on' : ''} />)}</div>}
          </div>
          <div className="at-edit">{corps}</div>
          <div className="at-pied">
            {prev && <button type="button" className="at-b l" onClick={() => open(prev.id)}><ArrowLeft size={17} weight="bold" /><span>{prev.court ?? prev.label}</span></button>}
            {!prev && next && <button type="button" className="at-b l" onClick={fermer}><span>Ma fiche</span></button>}
            {next
              ? <button type="button" className="at-b g" onClick={() => open(next.id)}><span>{next.label}</span><ArrowRight size={17} weight="bold" /></button>
              : <button type="button" className="at-b g" onClick={fermer}><Check size={18} weight="bold" /><span>Revoir ma fiche</span></button>}
          </div>
        </>
      ) : (
        <>
          <PublishBar
            narrow={narrow}
            count={p.pending.length}
            names={p.sections.filter(s => pendingSet.has(s.id)).map(s => s.label.toLowerCase())}
            saveStatus={p.saveStatus}
            saveError={p.saveError}
            publish={p.publish}
            isActive={p.isActive}
            publicUrl={p.publicUrl}
            onPublish={p.onPublish}
            onReview={() => setReviewOpen(true)}
          />
          <div className="at-ban">{p.banners}</div>
          {p.overview}
          <div className="at-ha">
            {p.headerActions}
            {narrow && p.isActive && p.publicUrl && (
              <a href={p.publicUrl} target="_blank" rel="noopener noreferrer" className="at-b l">Voir ma fiche en ligne <ArrowSquareOut size={16} weight="bold" /></a>
            )}
          </div>
          {!narrow && (
            <nav className="at-parts" aria-label="Parties de ta fiche">
              {p.sections.map(s => (
                <button key={s.id} type="button" className={s.id === current.id ? 'on' : ''} aria-current={s.id === current.id ? 'page' : undefined} onClick={() => open(s.id)}>
                  {s.attention ? <i role="img" aria-label="À compléter" /> : s.done ? <Check size={13} weight="bold" aria-label="Fait" /> : null}{s.court ?? s.label}
                </button>
              ))}
            </nav>
          )}
          {conseil && conseilId && (
            <div className="at-next">
              <Lightbulb size={24} weight="duotone" />
              <div><b>{conseil.label}</b><span>{conseil.hint}</span></div>
              {(narrow || conseilId !== current.id) && <button type="button" className="at-b y" onClick={() => open(conseilId)}>{ACTION[conseil.key] ?? 'Compléter'}</button>}
            </div>
          )}
          <div className={narrow ? 'at-left' : 'at-cols'}>
            <div className="at-left">
              <FicheVivante data={p.preview} sections={p.sections} active={narrow ? null : current.id} pending={pendingSet}
                statusLabel={p.statusLabel} isActive={p.isActive} onOpen={open} />
              <VueHote data={p.preview} />
            </div>
            {!narrow && (
              <section className="at-pan" aria-labelledby="at-pan-t">
                <div className="at-pan-h"><h2 id="at-pan-t">{current.title}</h2><SaveBadge status={p.saveStatus} /></div>
                <div className="at-pan-c" ref={panRef}>{corps}</div>
                {(prev || next) && (
                  <div className={`at-pan-f${prev && next ? '' : ' un'}`}>
                    {prev ? <button type="button" className="at-b l" onClick={() => open(prev.id)}><ArrowLeft size={16} weight="bold" /><span>{prev.court ?? prev.label}</span></button> : null}
                    {next && <button type="button" className="at-b g" onClick={() => open(next.id)}><span>{next.label}</span><ArrowRight size={16} weight="bold" /></button>}
                  </div>
                )}
              </section>
            )}
          </div>
        </>
      )}

      {reviewOpen && (
        <ReviewDialog
          sections={p.sections.filter(s => pendingSet.has(s.id))}
          onClose={() => setReviewOpen(false)}
          onRevert={ids => p.onRevert(ids)}
          onPublish={() => { setReviewOpen(false); p.onPublish() }}
        />
      )}
    </div>
  )
}

const ACTION: Record<string, string> = { photos: 'Ajouter des photos', bio: 'Répondre', formules: 'Ajouter', prix: 'Ajouter mon prix', logo: 'Ajouter', deroule: 'Écrire' }

export function SaveBadge({ status, compact }: { status: SaveStatus; compact?: boolean }) {
  if (status === 'idle') return null
  const map: Record<Exclude<SaveStatus, 'idle'>, [string, string, string]> = {
    saving: ['Enregistrement…', 'var(--text-3)', 'var(--bg)'],
    saved: ['Enregistré', 'var(--accent-text)', 'var(--accent-bg)'],
    local: ['Gardé sur cet appareil, on réessaie', 'var(--warning-text)', 'var(--warning-bg)'],
    error: ['Non enregistré', 'var(--danger-text)', 'var(--danger-bg)'],
  }
  const [full, color, bg] = map[status]
  const label = compact && status === 'local' ? 'Sur l’appareil' : full
  return (
    <span role="status" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color, background: bg, padding: '6px 11px', borderRadius: 999, whiteSpace: 'nowrap' }}>
      {status === 'saving' ? <CircleNotch size={13} weight="bold" style={{ animation: 'spin 1s linear infinite' }} /> : status === 'saved' ? <Check size={13} weight="bold" /> : <Warning size={13} weight="bold" />}
      {label}
    </span>
  )
}

function PublishBar({ narrow, count, names, saveStatus, saveError, publish, isActive, publicUrl, onPublish, onReview }: {
  narrow: boolean; count: number; names: string[]; saveStatus: SaveStatus; saveError?: string | null
  publish: PublishState; isActive: boolean; publicUrl: string | null; onPublish: () => void; onReview: () => void
}) {
  if (publish.kind === 'publishing') {
    return (
      <div className="at-bar dark" role="status">
        <CircleNotch size={18} weight="bold" color="#FFD56B" style={{ animation: 'spin 1s linear infinite', flexShrink: 0 }} />
        <span className="t"><strong>Mise en ligne en cours…</strong></span>
      </div>
    )
  }
  const voir = !narrow && isActive && publicUrl
    ? <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="at-b l">Voir ma fiche <ArrowSquareOut size={15} weight="bold" /></a>
    : null
  // Fiche pas encore en ligne : pas de message « Enregistré… » (Jason, 29/11/2026 :
  // « pas nécessaire ») ; on retombe sur la barre calme (rien sur téléphone).
  const quietDone = publish.kind === 'done' && !publish.live && !publish.rebuildFailed && !publish.warning
  if (publish.kind === 'done' && count === 0 && !quietDone) {
    return (
      <div className="at-bar calm" role="status">
        <CheckCircle size={22} weight="fill" color="var(--accent-text)" style={{ flexShrink: 0 }} />
        <span className="t">
          {publish.rebuildFailed
            ? <><strong>Enregistré.</strong> La mise à jour du site n’a pas pu partir : réessaie dans quelques minutes.</>
            : publish.live
              ? <><strong>C’est parti.</strong> Ta fiche publique change dans l’heure au plus.</>
              : null}
          {publish.warning && <span style={{ display: 'block', fontSize: 13 }}>{publish.warning}</span>}
        </span>
        {voir}
      </div>
    )
  }
  if (count === 0) {
    if (narrow) return null
    return (
      <div className="at-bar calm">
        <span className="at-pt" style={isActive ? undefined : { background: '#B7791F' }} />
        <span className="t">{isActive && <strong>Tout est en ligne. </strong>}Chaque changement s’enregistre tout seul.</span>
        {voir}
      </div>
    )
  }
  return (
    <div className="at-bar dark">
      <span className="at-pt y" />
      <span className="t">
        <strong>{pendingLabel(count)}</strong>{' '}
        {!narrow && <span className="s">pas encore sur ta fiche publique : {listeFr(names)}</span>}
        {publish.kind === 'error' && <span className="w">{publish.message}</span>}
        {saveStatus === 'local' && <span className="w">{narrow ? 'Gardé sur ce téléphone' : 'Réseau instable : tes modifications sont gardées sur cet appareil.'}</span>}
        {saveStatus === 'error' && saveError && <span className="w">{saveError}</span>}
      </span>
      {!narrow && <button type="button" onClick={onReview} className="at-b v">Revoir</button>}
      <button type="button" onClick={onPublish} className="at-b y">{!narrow && <PaperPlaneTilt size={16} weight="bold" />}Mettre en ligne</button>
    </div>
  )
}

function ReviewDialog({ sections, onClose, onRevert, onPublish }: {
  sections: AtelierSection[]; onClose: () => void; onRevert: (ids: string[]) => void; onPublish: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  useEffect(() => { if (!sections.length) onClose() }, [sections.length, onClose])
  return (
    <dialog ref={ref} onClose={onClose} onCancel={onClose} aria-labelledby="atelier-review-t" style={b.dialog}>
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 id="atelier-review-t" style={{ margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 24 }}>Ce qui va changer sur ta fiche</h2>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
          {sections.map(s => (
            <li key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={b.revIcon}>{s.icon}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 14.5, fontWeight: 600 }}>{s.label}</span>
                <span style={{ display: 'block', fontSize: 12.5, color: 'var(--text-3)' }}>{s.summary}</span>
              </span>
              {s.noRevert
                ? <span style={{ fontSize: 12, color: 'var(--text-3)' }}>Déjà enregistré</span>
                : <button type="button" onClick={() => onRevert([s.id])} style={b.undo}>Annuler</button>}
            </li>
          ))}
        </ul>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
          <button type="button" onClick={onClose} style={ui.btnGhost}>Continuer à modifier</button>
          <button type="button" onClick={onPublish} style={{ ...b.publish, background: 'var(--accent-text)', color: 'var(--bg)' }}>
            <PaperPlaneTilt size={16} weight="bold" /> Tout mettre en ligne
          </button>
        </div>
      </div>
    </dialog>
  )
}

const b: Record<string, React.CSSProperties> = {
  publish: { display: 'inline-flex', alignItems: 'center', gap: 8, border: 'none', background: '#FFD56B', color: '#003329', borderRadius: 12, padding: '11px 18px', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer', minHeight: 44, whiteSpace: 'nowrap' },
  dialog: { border: 'none', borderRadius: 22, padding: 0, margin: 'auto', position: 'fixed', inset: 0, height: 'fit-content', maxHeight: 'calc(100dvh - 32px)', overflow: 'auto', width: 'min(560px, calc(100vw - 32px))', background: 'var(--surface)', color: 'var(--text)', boxShadow: '0 30px 80px rgba(0,20,14,.35)' },
  revIcon: { width: 34, height: 34, borderRadius: 10, background: 'var(--accent-bg)', color: 'var(--accent-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  undo: { border: 'none', background: 'transparent', color: 'var(--text-2)', textDecoration: 'underline', fontFamily: 'inherit', fontSize: 13, cursor: 'pointer', padding: '8px 6px' },
}
