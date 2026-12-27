'use client'

// Boîtes secondaires du QG (?onglet=driing, reports, suggestions) : l'historique
// complet. Ce qui attend une réponse est sur la page principale (QgView.tsx).

import { useMemo, useState, useTransition } from 'react'
import {
  Check, X, EnvelopeSimple, Trash, MagnifyingGlass,
  Crown, CheckCircle, Lightbulb, GraduationCap, Handshake,
  ArrowLeft,
} from '@phosphor-icons/react/dist/ssr'
import { AMBER, BROWN, tint } from '../_ui/theme'
import Link from 'next/link'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import {
  confirmDriingMember, rejectDriingMember,
  deleteSuggestion,
  setSuggestionTreated,
} from '../actions'
import SignalementsAdmin from '../signalements/SignalementsAdmin'

// ─── Types ────────────────────────────────────────────────────────────
interface DriingMember {
  id: string; email: string; full_name: string | null
  created_at: string
  driing_status: 'none' | 'pending' | 'confirmed' | null
  plan: string | null
  stripe_customer_id: string | null
}
interface Report {
  id: string; identifier: string; identifier_type: string
  name: string | null; incident_type: string | null
  is_validated: boolean
  reporter_city: string | null; reporter_id: string | null
  reported_at: string; description: string | null
  created_at?: string | null
}
interface Suggestion {
  id: string; type: string; message: string
  user_email: string | null; user_id: string | null
  created_at: string
  /** Traitée (migration 165) : reste dans l'historique, hors compteur */
  treated_at?: string | null
}

export type QGTab = 'driing' | 'reports' | 'suggestions'
type Tab = QGTab

interface Props {
  initialDriing: DriingMember[]
  initialReports: Report[]
  initialSuggestions: Suggestion[]
  tab: QGTab
}

// ─── Helpers ──────────────────────────────────────────────────────────
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}
function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 3600 * 1000))
}

// ─── Component ────────────────────────────────────────────────────────
export default function AdminQG({ initialDriing, initialReports, initialSuggestions, tab }: Props) {
  const [driing, setDriing] = useState(initialDriing)
  const [suggestions, setSuggestions] = useState(initialSuggestions)
  const [search, setSearch] = useState('')
  const [feedback, setFeedback] = useState<{ id: string; type: 'ok' | 'err'; msg: string } | null>(null)
  const [isPending, startT] = useTransition()
  const { confirm, dialog } = useConfirm()

  const TITRES: Record<Tab, string> = { driing: 'Membres Driing', reports: 'Signalements', suggestions: 'Suggestions' }
  const SECTION_DESC: Record<Tab, string> = {
    driing: 'Les membres qui se sont inscrits par Driing : confirme leur accès (gratuit, promis) ou refuse.',
    reports: 'Signalements publics à modérer, demandes de retrait, puis la console des signalements privés.',
    suggestions: 'Formations et partenaires proposés par les membres.',
  }

  function notify(id: string, type: 'ok' | 'err', msg: string) {
    setFeedback({ id, type, msg })
    setTimeout(() => setFeedback(null), 2400)
  }

  // ── Driing actions ──
  function driingConfirm(id: string) {
    setDriing(prev => prev.map(m => m.id === id ? { ...m, driing_status: 'confirmed' } : m))
    startT(async () => {
      const res = await confirmDriingMember(id)
      if (res?.error) {
        setDriing(prev => prev.map(m => m.id === id ? { ...m, driing_status: 'pending' } : m))
        notify(id, 'err', `Erreur : ${res.error}`)
      } else {
        notify(id, 'ok', 'Confirmé')
      }
    })
  }
  async function driingReject(id: string, retirer = false) {
    if (!(await confirm({
      message: retirer ? 'Retirer ce membre de Driing ? Il repassera en formule Découverte.' : 'Refuser cette demande Driing ?',
      confirmLabel: retirer ? 'Retirer' : 'Refuser', danger: true,
    }))) return
    const snap = driing
    setDriing(prev => prev.filter(m => m.id !== id))
    startT(async () => {
      const res = await rejectDriingMember(id)
      if (res?.error) { setDriing(snap); notify(id, 'err', `Erreur : ${res.error}`) }
      else notify(id, 'ok', 'Rejeté')
    })
  }

  // ── Reports : actions gérées en interne par SignalementsAdmin embedded
  //    (on lui passe juste initialReports). On garde `reports` ici pour le
  //    count du badge tab uniquement.

  // ── Suggestions actions ──
  async function suggestionDelete(id: string) {
    if (!(await confirm({ message: 'Supprimer cette suggestion ?', confirmLabel: 'Supprimer', danger: true }))) return
    const snap = suggestions
    setSuggestions(prev => prev.filter(s => s.id !== id))
    startT(async () => {
      const res = await deleteSuggestion(id)
      if (res?.error) { setSuggestions(snap); notify(id, 'err', `Erreur : ${res.error}`) }
      else notify(id, 'ok', 'Supprimée')
    })
  }

  async function suggestionTreated(id: string, treated: boolean) {
    const snap = suggestions
    setSuggestions(prev => prev.map(sg => sg.id === id ? { ...sg, treated_at: treated ? new Date().toISOString() : null } : sg))
    startT(async () => {
      const res = await setSuggestionTreated(id, treated)
      if (res?.error) { setSuggestions(snap); notify(id, 'err', `Erreur : ${res.error}`) }
      else notify(id, 'ok', treated ? 'Marquée traitée' : 'Remise à traiter')
    })
  }
  const [showTreated, setShowTreated] = useState(false)

  // ── Filtrage recherche ──
  const q = search.trim().toLowerCase()
  const filteredDriing = useMemo(() => driing.filter(m => {
    if (!q) return true
    return (m.email ?? '').toLowerCase().includes(q) || (m.full_name ?? '').toLowerCase().includes(q)
  }), [driing, q])
  // Reports : filtrage géré dans SignalementsAdmin embedded
  const treatedCount = suggestions.filter(sg => sg.treated_at).length
  const filteredSuggestions = useMemo(() => suggestions.filter(s => {
    if (s.treated_at && !showTreated) return false
    if (!q) return true
    return (s.message ?? '').toLowerCase().includes(q) ||
           (s.user_email ?? '').toLowerCase().includes(q)
  }), [suggestions, q, showTreated])

  return (
    <div style={s.root}>
      {dialog}
      <Link href="/dashboard/admin/qg" prefetch={false} style={s.retour}><ArrowLeft size={15} /> Retour au QG</Link>
        <main style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <header style={s.sectionHead}>
            <div style={{ flex: '1 1 320px', minWidth: 0 }}>
              <h2 style={s.sectionTitle}>{TITRES[tab]}</h2>
              <p style={s.sectionDesc}>{SECTION_DESC[tab]}</p>
            </div>
            {(tab === 'driing' || tab === 'suggestions') && (
              <div style={s.searchWrap}>
                <MagnifyingGlass size={14} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={tab === 'driing' ? 'E-mail ou nom…' : 'Message, e-mail…'}
                  style={s.searchInput}
                />
              </div>
            )}
          </header>

      {/* ── DRIING ── */}
      {tab === 'driing' && (
        <div style={s.list}>
          {filteredDriing.length === 0 ? (
            <Empty label="Aucune demande Driing." />
          ) : filteredDriing.map(m => {
            const isPendingItem = m.driing_status === 'pending'
            const fb = feedback?.id === m.id ? feedback : null
            const days = daysSince(m.created_at)
            const isOld = isPendingItem && days > 7
            return (
              <div key={m.id} style={s.row}>
                <div style={s.rowMain}>
                  <div style={{ ...s.avatar, background: isPendingItem ? tint(AMBER) : 'var(--accent-bg)', color: isPendingItem ? AMBER : 'var(--accent-text)' }}>
                    {(m.full_name || m.email).slice(0, 1).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={s.cellTitle}>{m.full_name || m.email.split('@')[0]}</div>
                    <div style={s.cellSub}>
                      <EnvelopeSimple size={11} weight="fill" /> {m.email}
                    </div>
                    <div style={s.cellMeta}>
                      Inscrit {fmtDate(m.created_at)}
                      {isOld && <span style={{ color: AMBER, fontWeight: 600, marginLeft: '6px' }}>· attend depuis {days} j</span>}
                      {m.stripe_customer_id && <span style={{ color: 'var(--accent-text)', fontWeight: 600, marginLeft: '6px' }}>· client Stripe</span>}
                    </div>
                  </div>
                  {isPendingItem ? (
                    <span style={{ ...s.badge, background: tint(AMBER), color: AMBER, border: `1px solid ${tint(AMBER, 30)}` }}>En attente</span>
                  ) : (
                    <span style={{ ...s.badge, background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' }}>
                      <Crown size={11} weight="fill" /> Driing
                    </span>
                  )}
                </div>
                <div style={s.rowActions}>
                  {fb ? (
                    <FbPill fb={fb} />
                  ) : isPendingItem ? (
                    <>
                      <button onClick={() => driingConfirm(m.id)} disabled={isPending} style={{ ...s.btn, ...s.btnConfirm }}>
                        <Check size={13} weight="bold" /> Confirmer
                      </button>
                      <button onClick={() => driingReject(m.id)} disabled={isPending} style={{ ...s.btn, ...s.btnReject }}>
                        <X size={13} weight="bold" /> Refuser
                      </button>
                    </>
                  ) : (
                    <button onClick={() => driingReject(m.id, true)} disabled={isPending} style={{ ...s.btn, ...s.btnReject }}>
                      <X size={13} weight="bold" /> Retirer
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── REPORTS ── console des signalements (validation avant d'apparaître dans la base) */}
      {tab === 'reports' && <SignalementsAdmin initialReports={initialReports} embedded />}

      {/* ── SUGGESTIONS ── */}
      {tab === 'suggestions' && (
        <div style={s.list}>
          {treatedCount > 0 && (
            <button onClick={() => setShowTreated(v => !v)} style={{ ...s.btn, alignSelf: 'flex-start', background: 'transparent', borderColor: 'var(--border)', color: 'var(--text-2)' }}>
              {showTreated ? 'Masquer les traitées' : `Voir les traitées (${treatedCount})`}
            </button>
          )}
          {filteredSuggestions.length === 0 ? (
            <Empty label={treatedCount > 0 && !showTreated ? 'Tout est traité.' : 'Aucune suggestion.'} />
          ) : filteredSuggestions.map(sg => {
            const fb = feedback?.id === sg.id ? feedback : null
            const isFormation = sg.type === 'formation'
            return (
              <div key={sg.id} style={{ ...s.row, ...(sg.treated_at ? { opacity: 0.6 } : {}) }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' as const, justifyContent: 'space-between' }}>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                    padding: '3px 10px', borderRadius: '999px',
                    fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.3px', textTransform: 'uppercase' as const,
                    ...(isFormation
                      ? { background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' }
                      : { background: tint(BROWN), color: BROWN, border: `1px solid ${tint(BROWN, 30)}` }),
                  }}>
                    {isFormation ? <GraduationCap size={11} weight="fill" /> : <Handshake size={11} weight="fill" />}
                    {isFormation ? 'Formation' : 'Partenaire'}
                  </span>
                  <span style={{ fontSize: '11.5px', color: 'var(--text-3)' }}>
                    {sg.user_email ?? 'anonyme'} · {fmtDate(sg.created_at)}
                  </span>
                </div>
                <p style={{ fontSize: '13.5px', color: 'var(--text)', lineHeight: 1.6, margin: '8px 0', whiteSpace: 'pre-wrap' as const, wordBreak: 'break-word' as const }}>
                  {sg.message}
                </p>
                <div style={s.rowActions}>
                  {fb ? <FbPill fb={fb} /> : (
                    <>
                      {sg.treated_at
                        ? <button onClick={() => suggestionTreated(sg.id, false)} disabled={isPending} style={{ ...s.btn, background: 'transparent', borderColor: 'var(--border)', color: 'var(--text-2)' }}>
                            Traitée le {fmtDate(sg.treated_at)} · Remettre à traiter
                          </button>
                        : <button onClick={() => suggestionTreated(sg.id, true)} disabled={isPending} style={{ ...s.btn, ...s.btnConfirm }}>
                            <Check size={13} weight="bold" /> Marquer traitée
                          </button>}
                      <button onClick={() => suggestionDelete(sg.id)} disabled={isPending} style={{ ...s.btn, ...s.btnReject }}>
                        <Trash size={13} weight="bold" /> Supprimer
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
        </main>
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────
function Empty({ label }: { label: string }) {
  return (
    <div style={s.empty}>
      <CheckCircle size={26} weight="duotone" style={{ color: 'var(--accent-text)' }} />
      <p style={{ margin: 0 }}>{label}</p>
    </div>
  )
}

function FbPill({ fb }: { fb: { type: 'ok' | 'err'; msg: string } }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '6px',
      padding: '7px 12px', borderRadius: '8px',
      fontSize: '12.5px', fontWeight: 600,
      background: 'var(--bg-2)', border: '1px solid var(--border)',
      color: fb.type === 'ok' ? 'var(--accent-text)' : 'var(--danger-text)',
    }}>
      {fb.type === 'ok' ? <Check size={13} weight="bold" /> : <X size={13} weight="bold" />}
      {fb.msg}
    </span>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────
const s: Record<string, React.CSSProperties> = {
  root: { width: '100%', padding: '20px var(--dash-page-px) 48px', display: 'flex', flexDirection: 'column' as const, gap: '16px' },
  retour: { display: 'inline-flex', alignItems: 'center', gap: '7px', alignSelf: 'flex-start', padding: '10px 0', fontSize: '14px', fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none' },
  asideTitle: { fontFamily: 'var(--font-fraunces), serif', fontSize: '18px', color: 'var(--text)' },
  asideRow: {
    display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderRadius: '10px', width: '100%',
    background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-2)',
    fontSize: '13px', fontFamily: 'inherit', cursor: 'pointer',
  },
  asideRowOn: { border: '1px solid var(--accent-border)', background: 'var(--accent-bg)', color: 'var(--text)' },

  tabCount: {
    fontSize: '11px', fontWeight: 700,
    padding: '1px 7px', borderRadius: '999px',
    minWidth: '20px', textAlign: 'center' as const,
  },

  nav: { display: 'flex', gap: '8px' },
  navItem: {
    display: 'flex', alignItems: 'center', gap: '10px', width: '100%', textAlign: 'left' as const,
    padding: '10px 12px', borderRadius: '12px', background: 'var(--surface)', border: '1px solid var(--border)',
    cursor: 'pointer', fontFamily: 'inherit', transition: 'border-color .15s', flexShrink: 0,
  },
  navIcon: { width: '32px', height: '32px', borderRadius: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  sectionHead: { display: 'flex', flexWrap: 'wrap' as const, gap: '12px', alignItems: 'flex-end', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: 'var(--font-fraunces), serif', fontSize: '24px', fontWeight: 400, margin: '0 0 4px', color: 'var(--text)', letterSpacing: '-.2px' },
  sectionDesc: { fontSize: '13.5px', color: 'var(--text-2)', margin: 0, lineHeight: 1.55, maxWidth: '640px' },
  searchWrap: { position: 'relative', width: '100%', maxWidth: '320px' },
  searchInput: { width: '100%', padding: '9px 12px 9px 36px', borderRadius: '10px', background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: '13px', fontFamily: 'inherit', outline: 'none' },

  list: { display: 'flex', flexDirection: 'column' as const, gap: '10px' },
  empty: { padding: '40px 20px', textAlign: 'center' as const, color: 'var(--text-muted)', display: 'flex', flexDirection: 'column' as const, alignItems: 'center', gap: '10px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px' },

  row: { display: 'flex', flexDirection: 'column' as const, padding: '14px 16px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', gap: '10px' },
  rowMain: { display: 'flex', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' as const },
  avatar: { width: '38px', height: '38px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '15px', flexShrink: 0 },
  cellTitle: { fontSize: '14px', fontWeight: 600, color: 'var(--text)', marginBottom: '2px', wordBreak: 'break-word' as const },
  cellSub: { fontSize: '12px', color: 'var(--text-2)', wordBreak: 'break-word' as const, display: 'inline-flex', alignItems: 'center', gap: '4px' },
  cellMeta: { fontSize: '11px', color: 'var(--text-3)', marginTop: '4px' },
  badge: { display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '999px', fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.3px', textTransform: 'uppercase' as const, flexShrink: 0, alignSelf: 'flex-start' },

  rowActions: { display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' as const },
  btn: { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 14px', borderRadius: '8px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', border: '1px solid', fontFamily: 'inherit' },
  btnConfirm: { background: 'var(--accent-text)', borderColor: 'var(--accent-text)', color: 'var(--bg)' },
  btnReject: { background: 'transparent', borderColor: 'var(--danger-border)', color: 'var(--danger-text)' },
}
