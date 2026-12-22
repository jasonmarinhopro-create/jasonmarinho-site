'use client'

// Éditeur d'un devis (04/10/2026) : saisie à gauche, feuille à droite (au-delà
// de 1100 px ; bascule Modifier / Aperçu sur téléphone). Depuis le 31/10/2026
// (Jason : « le visuel est très bien, change la manière de le remplir ») : un
// pas à pas en 3 écrans (pour qui, quoi, dernières infos) et la feuille
// elle-même modifiable d'un clic (DocumentPaper edit). Un brouillon déjà
// rempli s'ouvre directement sur la feuille.
// Enregistrement automatique du brouillon. Une fois envoyé, le devis ne se
// modifie plus : place au suivi (envoi, acceptation, relance), puis la
// facture se fait dans l'outil de facturation du pro (InvoicingCard).

import { CalendarInput } from '@/components/ui/CalendarInput'
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Plus, Trash, PaperPlaneTilt, Check, Copy, DownloadSimple,
  FileText, Eye, PencilSimple, CopySimple, Bell, X,
  ListBullets, CheckCircle, Clock, Gear,
} from '@phosphor-icons/react/dist/ssr'
import DocumentPaper from './DocumentPaper'
import BillingSettings from './BillingSettings'
import InvoicingCard from './InvoicingCard'
import { statusLabel, statusStyle } from './status'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import {
  addDays, computeTotals, displayStatus, eur, frDate, lineAmount, missingDocFields,
  missingProfileFields, SUGGESTIONS, UNITS,
  type BillingProfile, type DocLine, type ProDocument, type ProKind,
} from '@/lib/pros/billing'
import {
  deleteDraft, duplicateDocument, finalizeDocument, saveDocument, sendDocument, setDocStatus,
} from '@/lib/pros/billing-actions'

export interface EditorClient { id: string; nom: string; email: string | null; ville: string | null; logement: string | null }

interface Form {
  client_id: string | null
  client_name: string
  client_email: string
  client_address: string
  client_is_pro: boolean
  client_siren: string
  title: string
  service_date: string
  valid_until: string
  lines: DocLine[]
  vat_rate: number
  notes: string
}

const STEPS = ['Pour qui', 'Prestations', 'Envoi'] as const
const OBJET_PH: Record<ProKind, string> = {
  photographer: 'Ex. Shooting photo, Villa Les Pins',
  cleaner: 'Ex. Ménages d\'octobre, Appartement Vieux-Port',
  depannage: 'Ex. Fuite sous l\'évier, Appartement Les Halles',
}

const emptyLine = (): DocLine => ({ label: '', detail: null, qty: 1, unit: 'forfait', unit_price: 0 })

// Clé stable par ligne (31/10/2026) : avec l'index comme clé, supprimer ou
// déplacer une ligne laissait les champs afficher la valeur de la voisine.
let lineSeq = 0
const newKey = () => `l${++lineSeq}`

export default function DocumentEditor({
  kind, base, guideHref, doc, profile: initialProfile, profileSaved, logoUrl, clients, prefill, recent, today, appUrl,
}: {
  kind: ProKind
  base: string
  guideHref: string
  doc: ProDocument | null
  profile: BillingProfile
  profileSaved: boolean
  logoUrl: string | null
  clients: EditorClient[]
  prefill: Partial<Form> | null
  recent: DocLine[]
  today: string
  appUrl: string
}) {
  const router = useRouter()
  const { confirm, dialog } = useConfirm()
  const [profile, setProfile] = useState(initialProfile)
  const [saved, setSaved] = useState(profileSaved)
  const [showSettings, setShowSettings] = useState(false)
  const [id, setId] = useState<string | null>(doc?.id ?? null)
  const [view, setView] = useState<'form' | 'preview'>('form')
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [pending, start] = useTransition()
  const [copied, setCopied] = useState(false)

  const isDraft = !doc || doc.status === 'brouillon'
  const [f, setF] = useState<Form>(() => ({
    client_id: doc?.client_id ?? null,
    client_name: doc?.client_name ?? '',
    client_email: doc?.client_email ?? '',
    client_address: doc?.client_address ?? '',
    client_is_pro: doc?.client_is_pro ?? false,
    client_siren: doc?.client_siren ?? '',
    title: doc?.title ?? '',
    service_date: doc?.service_date ?? '',
    valid_until: doc?.valid_until ?? addDays(today, profile.quote_validity_days),
    lines: doc?.lines?.length ? doc.lines : [emptyLine()],
    vat_rate: doc?.vat_rate || profile.default_vat_rate,
    notes: doc?.notes ?? '',
    ...(prefill ?? {}),
  }))

  const [keys, setKeys] = useState<string[]>(() => f.lines.map(newKey))
  // Brouillon déjà rempli : on l'ouvre sur la feuille ; nouveau devis : pas à pas
  const [mode, setMode] = useState<'steps' | 'sheet'>(() => (doc && f.client_name.trim() && f.lines.some(l => l.label.trim()) ? 'sheet' : 'steps'))
  const [step, setStep] = useState(() => (f.client_name.trim() ? 1 : 0))
  const [who, setWho] = useState('')
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const vatMode = doc && !isDraft ? doc.vat_mode : profile.vat_mode
  const totals = useMemo(() => computeTotals(f.lines, vatMode, vatMode === 'tva' ? f.vat_rate : 0), [f.lines, f.vat_rate, vatMode])

  // ─── Enregistrement automatique du brouillon ──────────────────────
  const dirty = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef(f)
  latest.current = f
  const idRef = useRef(id)
  idRef.current = id

  // Un seul enregistrement à la fois (31/10/2026) : quand la base répondait
  // lentement, un 2e enregistrement partait avant le retour du 1er et créait
  // un 2e brouillon. Les changements faits pendant l'envoi repartent après.
  const inFlight = useRef<Promise<string | null> | null>(null)
  const again = useRef(false)
  const persist = useCallback(async (): Promise<string | null> => {
    if (inFlight.current) { again.current = true; return inFlight.current }
    const run = async (): Promise<string | null> => {
      const cur = latest.current
      const meaningful = cur.client_name.trim() || cur.lines.some(l => l.label.trim() || l.unit_price)
      if (!idRef.current && !meaningful) return null
      setSaveState('saving')
      const r = await saveDocument(kind, { ...cur, id: idRef.current })
      if (!r.ok) { setSaveState('error'); setMsg({ tone: 'err', text: r.error }); return null }
      if (!again.current) dirty.current = false
      setSaveState('saved')
      if (!idRef.current) {
        setId(r.id)
        idRef.current = r.id
        window.history.replaceState(window.history.state, '', `${base}/${r.id}`)
      }
      return r.id
    }
    inFlight.current = run()
    try {
      return await inFlight.current
    } finally {
      inFlight.current = null
      if (again.current) { again.current = false; void persist() }
    }
  }, [kind, base])

  const update = useCallback((patch: Partial<Form>) => {
    setF(x => ({ ...x, ...patch }))
    if (!isDraft) return
    dirty.current = true
    setSaveState('idle')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => { void persist() }, 1200)
  }, [isDraft, persist])

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  const setLine = (i: number, patch: Partial<DocLine>) => update({ lines: f.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) })
  const addLine = (l?: Partial<DocLine>) => {
    const blank = f.lines.length === 1 && !f.lines[0].label && !f.lines[0].unit_price
    const next = { ...emptyLine(), ...l }
    const k = newKey()
    setKeys(ks => (blank ? [k] : [...ks, k]))
    // Ligne vide : le curseur va dans sa désignation
    if (!l) setFocusKey(k)
    update({ lines: blank ? [next] : [...f.lines, next] })
  }
  const removeLine = (i: number) => {
    setKeys(ks => (f.lines.length > 1 ? ks.filter((_, j) => j !== i) : [newKey()]))
    update({ lines: f.lines.length > 1 ? f.lines.filter((_, j) => j !== i) : [emptyLine()] })
  }

  function pickClient(cid: string) {
    if (!cid) { update({ client_id: null }); return }
    const c = clients.find(x => x.id === cid)
    if (!c) return
    update({ client_id: c.id, client_name: c.nom, client_email: c.email ?? '', client_address: f.client_address || (c.ville ?? '') })
  }

  // ─── Actions ──────────────────────────────────────────────────────
  const flash = (tone: 'ok' | 'err', text: string) => { setMsg({ tone, text }); if (tone === 'ok') setTimeout(() => setMsg(m => (m?.text === text ? null : m)), 4000) }

  const missingP = missingProfileFields(saved ? profile : null)
  const missingD = missingDocFields({ client_name: f.client_name, lines: f.lines })

  async function finalize(send: boolean) {
    if (missingP.length) { setShowSettings(true); return }
    if (missingD.length) { flash('err', `Il manque ${missingD.join(' et ')}.`); return }
    if (send && !f.client_email.trim()) { flash('err', 'Ajoute l\'e-mail du client pour lui envoyer le devis.'); return }
    const ok = await confirm({
      title: send ? 'Envoyer le devis ?' : 'Finaliser le devis sans l\'envoyer ?',
      message: send
        ? `Le devis reçoit son numéro. ${f.client_name} le reçoit par e-mail et peut l'accepter en ligne.`
        : 'Le devis reçoit son numéro. Tu pourras copier le lien ou télécharger le PDF pour l\'envoyer toi-même.',
      confirmLabel: send ? 'Envoyer' : 'Finaliser',
    })
    if (!ok) return
    start(async () => {
      if (timer.current) clearTimeout(timer.current)
      const docId = (await persist()) ?? idRef.current
      if (!docId) { flash('err', 'Ajoute un client et une prestation.'); return }
      const r = await finalizeDocument(kind, docId, send)
      if (!r.ok) { flash('err', r.error); return }
      dirty.current = false
      router.replace(`${base}/${docId}?ok=${send && !r.emailError ? 'envoye' : 'finalise'}`)
      router.refresh()
      if (r.emailError) flash('err', `Devis ${r.number} finalisé, mais l'e-mail n'est pas parti : ${r.emailError}`)
    })
  }

  function act(fn: () => Promise<{ ok: true } | { ok: false; error: string }>, okText: string) {
    start(async () => {
      const r = await fn()
      if (!r.ok) { flash('err', r.error); return }
      flash('ok', okText)
      router.refresh()
    })
  }

  function go(fn: () => Promise<({ ok: true; id: string } & object) | { ok: false; error: string }>) {
    start(async () => {
      const r = await fn()
      if (!r.ok) { flash('err', r.error); return }
      router.push(`${base}/${r.id}`)
    })
  }

  async function remove() {
    if (!id) { router.push(base); return }
    if (!(await confirm({ message: `Supprimer ce ${isDraft ? 'brouillon' : 'devis'} ?`, confirmLabel: 'Supprimer', danger: true }))) return
    start(async () => {
      const r = await deleteDraft(kind, id)
      if (!r.ok) { flash('err', r.error); return }
      dirty.current = false
      router.push(base)
    })
  }

  const publicUrl = doc ? `${appUrl}/doc/${doc.public_token}` : ''
  async function copyLink() {
    try { await navigator.clipboard.writeText(publicUrl) } catch { /* navigateur ancien */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Message après finalisation (paramètre ok=)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('ok')
    if (p === 'envoye') flash('ok', `Devis envoyé à ${f.client_email || 'ton client'}.`)
    if (p === 'finalise') flash('ok', 'Devis finalisé. Tu peux le télécharger ou copier le lien.')
    if (p) window.history.replaceState(null, '', window.location.pathname)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ─── Aperçu ───────────────────────────────────────────────────────
  const paperDoc = doc && !isDraft
    ? doc
    : {
        ...f, number: null, status: 'brouillon', issue_date: null,
        vat_mode: vatMode, vat_rate: vatMode === 'tva' ? f.vat_rate : 0, ...totals,
        client_name: f.client_name || null, client_email: f.client_email || null, client_address: f.client_address || null,
        client_siren: f.client_siren || null, title: f.title || null, service_date: f.service_date || null,
        valid_until: f.valid_until || null,
        notes: f.notes || null, accepted_at: null, accepted_name: null,
      }
  const st = doc ? displayStatus(doc, today) : 'brouillon'
  const shownClients = (who.trim() ? clients.filter(c => `${c.nom} ${c.ville ?? ''} ${c.logement ?? ''}`.toLowerCase().includes(who.trim().toLowerCase())) : clients).slice(0, 9)
  // Touche une prestation proposée : ajoutée, ou retirée si elle y est déjà
  function toggleSuggestion(sg: { label: string; detail?: string | null; unit: string; qty?: number; unit_price?: number }) {
    const k = f.lines.findIndex(l => l.label.trim().toLowerCase() === sg.label.toLowerCase())
    if (k >= 0) removeLine(k)
    else addLine({ label: sg.label, detail: sg.detail ?? null, unit: sg.unit, qty: sg.qty || 1, unit_price: sg.unit_price || 0 })
  }
  const paperEdit = isDraft ? {
    setField: (k: 'client_name' | 'client_email' | 'client_address' | 'title' | 'notes', v: string) => update(k === 'client_name' ? { client_name: v, client_id: null } : { [k]: v }),
    setLine, addLine: () => addLine(), removeLine, units: UNITS,
  } : undefined
  const totalsBlock = (
    <div style={s.totals}>
      {vatMode === 'tva' ? (
        <>
          <div style={s.totRow}><span>Total HT</span><span>{eur(totals.total_ht)}</span></div>
          <div style={s.totRow}>
            <span>TVA <select value={f.vat_rate} onChange={e => update({ vat_rate: Number(e.target.value) })} style={s.vatSel} aria-label="Taux de TVA"><option value={20}>20 %</option><option value={10}>10 %</option><option value={5.5}>5,5 %</option></select></span>
            <span>{eur(totals.total_tva)}</span>
          </div>
        </>
      ) : <div style={s.totNote}>TVA non applicable (franchise en base)</div>}
      <div style={s.totBig}><span>{vatMode === 'tva' ? 'Total TTC' : 'Total'}</span><span>{eur(totals.total_ttc)}</span></div>
    </div>
  )
  const datesBlock = (
    <div style={s.grid2}>
      <Field label="Date de la prestation">
        <CalendarInput value={f.service_date} onChange={v => update({ service_date: v })} ariaLabel="Date de la prestation" />
      </Field>
      <Field label="Valable jusqu'au">
        <CalendarInput value={f.valid_until} onChange={v => update({ valid_until: v })} ariaLabel="Valable jusqu'au" />
        <Chips items={[[15, '15 j'], [30, '30 j'], [60, '60 j']]} onPick={d => update({ valid_until: addDays(today, d) })} />
      </Field>
    </div>
  )
  const suggestions = [...recent.map(l => ({ ...l, recent: true })), ...SUGGESTIONS[kind].filter(sg => !recent.some(r => r.label.toLowerCase() === sg.label.toLowerCase())).map(sg => ({ ...sg, qty: 1, unit_price: 0, recent: false }))].slice(0, 9)

  return (
    <div style={s.wrap}>
      {dialog}

      <div style={s.top}>
        {/* Navigation complète : la liste se recharge avec le brouillon à jour */}
        <a href={base} style={s.back}><ArrowLeft size={15} weight="bold" /> Mes devis</a>
        <div style={s.topMain}>
          <span style={s.kindBadge}><FileText size={18} weight="bold" /></span>
          <div style={{ minWidth: 0 }}>
            <h1 style={s.h1}>{doc?.number ? `Devis ${doc.number}` : 'Nouveau devis'}</h1>
            <div style={s.topSub}>
              <span style={statusStyle(st)}>{statusLabel(st)}</span>
              {isDraft && <span style={s.saveState}>{saveState === 'saving' ? 'Enregistrement…' : saveState === 'saved' ? <><Check size={12} weight="bold" /> Brouillon enregistré</> : saveState === 'error' ? 'Non enregistré' : id ? 'Enregistrement automatique' : ''}</span>}
              {doc?.client_name && !isDraft && <span style={s.topClient}>{doc.client_name} · {eur(doc.total_ttc)}</span>}
            </div>
          </div>
        </div>
        <div className="billing-viewtoggle" style={s.viewToggle}>
          <button onClick={() => setView('form')} style={{ ...s.vt, ...(view === 'form' ? s.vtOn : {}) }}><PencilSimple size={14} weight="bold" /> {isDraft ? 'Modifier' : 'Suivi'}</button>
          <button onClick={() => setView('preview')} style={{ ...s.vt, ...(view === 'preview' ? s.vtOn : {}) }}><Eye size={14} weight="bold" /> Aperçu</button>
        </div>
      </div>

      {msg && (
        <div style={{ ...s.msg, ...(msg.tone === 'err' ? s.msgErr : s.msgOk) }} role="status">
          {msg.tone === 'ok' ? <CheckCircle size={17} weight="fill" /> : <X size={16} weight="bold" />}
          <span style={{ flex: 1 }}>{msg.text}</span>
          <button onClick={() => setMsg(null)} style={s.msgClose} aria-label="Fermer"><X size={14} /></button>
        </div>
      )}

      <div className="billing-editor" data-view={view} style={s.grid}>
        <div className="billing-form" style={s.formCol}>
          {isDraft ? (
            <>
              {mode === 'steps' ? (
                <section style={s.card}>
                  <div style={s.stepsHead}>
                    {STEPS.map((label, i) => (
                      <button key={label} type="button" onClick={() => setStep(i)} style={{ ...s.stepTab, ...(i === step ? s.stepTabOn : {}) }} aria-current={i === step ? 'step' : undefined}>
                        <span style={{ ...s.stepBar, ...(i <= step ? s.stepBarOn : {}) }} />
                        <span>{i + 1}. {label}</span>
                      </button>
                    ))}
                  </div>

                  {step === 0 && (
                    <div style={s.stepBody}>
                      <h2 style={s.stepTitle}>Pour qui ?</h2>
                      <p style={s.muted}>Choisis dans ton carnet ou écris un nouveau client.</p>
                      {clients.length > 0 && (
                        <>
                          {clients.length > 6 && <input className="input-field" style={s.input} value={who} onChange={e => setWho(e.target.value)} placeholder="Chercher dans mon carnet" aria-label="Chercher un client" />}
                          <div style={s.whoGrid}>
                            {shownClients.map(c => (
                              <button key={c.id} type="button" onClick={() => pickClient(c.id)} aria-pressed={f.client_id === c.id} style={{ ...s.whoBtn, ...(f.client_id === c.id ? s.whoBtnOn : {}) }}>
                                <span style={{ fontWeight: 700 }}>{c.nom}</span>
                                {(c.logement || c.ville) && <span style={s.whoSub}>{c.logement || c.ville}</span>}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                      <div style={s.grid2}>
                        <Field label={clients.length ? 'Ou un nouveau client' : 'Nom du client'}>
                          <input className="input-field" style={s.input} value={f.client_name} onChange={e => update({ client_name: e.target.value, client_id: null })} placeholder="Prénom Nom ou société" />
                        </Field>
                        <Field label="E-mail">
                          <input className="input-field" style={s.input} type="email" value={f.client_email} onChange={e => update({ client_email: e.target.value })} placeholder="pour lui envoyer le devis" />
                        </Field>
                      </div>
                      <Field label="Adresse">
                        <textarea className="input-field" style={{ ...s.input, resize: 'vertical' as const }} rows={2} value={f.client_address} onChange={e => update({ client_address: e.target.value })} placeholder="Adresse du client ou du logement" />
                      </Field>
                      <label style={s.check}>
                        <input type="checkbox" checked={f.client_is_pro} onChange={e => update({ client_is_pro: e.target.checked })} />
                        <span>Client professionnel (conciergerie, société, autre entrepreneur)</span>
                      </label>
                      {f.client_is_pro && (
                        <Field label="SIREN du client" hint="Utile pour la facture : il sera obligatoire sur les factures entre pros à partir de septembre 2027.">
                          <input className="input-field" style={s.input} value={f.client_siren} onChange={e => update({ client_siren: e.target.value })} inputMode="numeric" placeholder="9 chiffres" />
                        </Field>
                      )}
                    </div>
                  )}

                  {step === 1 && (
                    <div style={s.stepBody}>
                      <h2 style={s.stepTitle}>Qu&apos;est-ce que tu proposes ?</h2>
                      <p style={s.muted}>Touche une prestation pour l&apos;ajouter, puis règle la quantité et le prix.</p>
                      <div style={s.tiles}>
                        {suggestions.map((sg, i) => {
                          const on = f.lines.some(l => l.label.trim().toLowerCase() === sg.label.toLowerCase())
                          return (
                            <button key={i} type="button" aria-pressed={on} onClick={() => toggleSuggestion(sg)} style={{ ...s.tile, ...(on ? s.tileOn : {}) }}>
                              <span style={{ fontWeight: 700 }}>{on ? <Check size={12} weight="bold" style={{ marginRight: 4 }} /> : <Plus size={12} weight="bold" style={{ marginRight: 4 }} />}{sg.label}</span>
                              <span style={s.whoSub}>{sg.recent && sg.unit_price ? `${eur(sg.unit_price)} / ${sg.unit}` : sg.recent ? 'déjà chiffré' : sg.unit}</span>
                            </button>
                          )
                        })}
                      </div>
                      <div style={s.lines}>
                        {f.lines.map((l, i) => (
                          <div key={keys[i] ?? i} style={s.qRow}>
                            <div style={{ flex: '1 1 200px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <input
                                className="input-field" style={{ ...s.input, fontWeight: 600 }} value={l.label} onChange={e => setLine(i, { label: e.target.value })} placeholder="Désignation de la prestation" aria-label="Désignation"
                                ref={el => { if (el && keys[i] === focusKey) { el.focus(); setFocusKey(null) } }}
                              />
                              <input className="input-field" style={{ ...s.input, fontSize: 13 }} value={l.detail ?? ''} onChange={e => setLine(i, { detail: e.target.value })} placeholder="Détail (facultatif)" aria-label="Détail" />
                            </div>
                            <div style={s.qNums}>
                              <span style={s.stepper}>
                                <button type="button" onClick={() => (l.qty <= 1 ? removeLine(i) : setLine(i, { qty: Math.round((l.qty - 1) * 100) / 100 }))} aria-label="Moins" style={s.stepperBtn}>−</button>
                                <span style={{ width: 52 }}><NumField value={l.qty} onChange={v => setLine(i, { qty: v })} ariaLabel="Quantité" center /></span>
                                <button type="button" onClick={() => setLine(i, { qty: Math.round((l.qty + 1) * 100) / 100 })} aria-label="Plus" style={s.stepperBtn}>+</button>
                              </span>
                              <select className="input-field" style={{ ...s.input, width: 'auto' }} value={l.unit} onChange={e => setLine(i, { unit: e.target.value })} aria-label="Unité">
                                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                              </select>
                              <span style={{ width: 96 }}><NumField value={l.unit_price} onChange={v => setLine(i, { unit_price: v })} ariaLabel={`Prix unitaire${vatMode === 'tva' ? ' HT' : ''}`} placeholder="Prix €" emptyWhenZero /></span>
                              <strong style={s.lineTotal}>{eur(lineAmount(l))}</strong>
                              <button type="button" onClick={() => removeLine(i)} style={s.iconBtn} aria-label="Retirer la ligne"><Trash size={13} /></button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={() => addLine()} style={s.addLine}><Plus size={14} weight="bold" /> Ligne libre</button>
                      {totalsBlock}
                    </div>
                  )}

                  {step === 2 && (
                    <div style={s.stepBody}>
                      <h2 style={s.stepTitle}>Dernières infos</h2>
                      <p style={s.muted}>Tout est déjà sur la feuille. Tu peux encore y corriger un nom ou un prix d&apos;un clic.</p>
                      <Field label="Objet (facultatif)">
                        <input className="input-field" style={s.input} value={f.title} onChange={e => update({ title: e.target.value })} placeholder={OBJET_PH[kind]} />
                      </Field>
                      {datesBlock}
                      <Field label="Message au client (facultatif)">
                        <textarea className="input-field" style={{ ...s.input, resize: 'vertical' as const }} rows={3} value={f.notes} onChange={e => update({ notes: e.target.value })} placeholder="Ex. Merci pour ta confiance ! Le paiement se règle le jour de la prestation." />
                      </Field>
                      {totalsBlock}
                    </div>
                  )}

                  <div style={s.stepNav}>
                    {step > 0 ? <button type="button" onClick={() => setStep(step - 1)} style={s.ghost}><ArrowLeft size={14} weight="bold" /> Retour</button> : <button type="button" onClick={() => setMode('sheet')} style={s.ghost}><PencilSimple size={14} weight="bold" /> Remplir sur la feuille</button>}
                    {step < 2 && <button type="button" onClick={() => setStep(step + 1)} className="btn-primary">Continuer</button>}
                  </div>
                </section>
              ) : (
                <section style={s.card}>
                  <div style={s.cardTitle}><span style={s.cardIcon}><PencilSimple size={17} weight="bold" /></span>Tu remplis directement sur la feuille</div>
                  <p style={s.muted}>Clique sur un texte de la feuille pour le changer : client, prestations, quantités, prix, message. Les dates et la TVA se règlent ici.</p>
                  {datesBlock}
                  <button type="button" onClick={() => { setMode('steps'); setStep(0) }} style={{ ...s.secondary, alignSelf: 'flex-start' }}><ListBullets size={15} weight="bold" /> Reprendre pas à pas</button>
                </section>
              )}

              <div style={s.actionBar}>
                {missingP.length > 0 && (
                  <button onClick={() => setShowSettings(true)} style={s.warnLink}><Gear size={14} weight="bold" /> Complète tes infos ({missingP.join(', ')})</button>
                )}
                <div style={s.actionRow}>
                  <button onClick={remove} style={s.dangerGhost}><Trash size={14} weight="bold" /> {id ? 'Supprimer' : 'Annuler'}</button>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginLeft: 'auto' }}>
                    <button onClick={() => finalize(false)} disabled={pending} style={s.secondary}><Check size={15} weight="bold" /> Finaliser sans envoyer</button>
                    <button onClick={() => finalize(true)} disabled={pending} className="btn-primary"><PaperPlaneTilt size={15} weight="bold" /> Envoyer · {eur(totals.total_ttc)}</button>
                  </div>
                </div>
              </div>
            </>
          ) : doc && (
            <FollowUp
              doc={doc} st={st} pending={pending} copied={copied} publicUrl={publicUrl} copyLink={copyLink}
              onSend={(reminder) => act(() => sendDocument(kind, doc.id, reminder), reminder ? 'Relance envoyée.' : 'Devis renvoyé par e-mail.')}
              onStatus={(status, okText) => act(() => setDocStatus(kind, doc.id, status), okText)}
              onDuplicate={() => go(() => duplicateDocument(kind, doc.id))}
              onDelete={remove}
              invoicing={st === 'accepte' ? (
                <InvoicingCard kind={kind} hasTool={profile.has_invoicing_tool} tool={profile.invoicing_tool} guideHref={guideHref} accepted
                  onChange={has => setProfile(p => ({ ...p, has_invoicing_tool: has }))} />
              ) : null}
            />
          )}
        </div>

        <div className="billing-preview" style={s.previewCol}>
          <div style={s.previewHead}>
            <span>{isDraft ? 'Ta feuille de devis · clique pour modifier' : 'Le devis envoyé'}</span>
            {doc && !isDraft && <a href={`${publicUrl}?print=1`} target="_blank" rel="noopener noreferrer" style={s.previewLink}><DownloadSimple size={14} weight="bold" /> PDF</a>}
          </div>
          <div style={s.previewScroll}>
            <DocumentPaper doc={paperDoc} seller={doc?.seller && !isDraft ? doc.seller : profile} logoUrl={logoUrl} today={today} edit={paperEdit} />
          </div>
        </div>
      </div>

      {showSettings && (
        <BillingSettings kind={kind} initial={profile} onClose={() => setShowSettings(false)} onSaved={p => { setProfile(p); setSaved(true); flash('ok', 'Infos enregistrées.') }} />
      )}

      <style>{`
        @media (min-width: 1100px) {
          .billing-editor { display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); }
          .billing-viewtoggle { display: none !important; }
        }
        @media (max-width: 1099px) {
          .billing-editor[data-view=form] .billing-preview { display: none !important; }
          .billing-editor[data-view=preview] .billing-form { display: none !important; }
        }
      `}</style>
    </div>
  )
}

function FollowUp({ doc, st, pending, copied, publicUrl, copyLink, onSend, onStatus, onDuplicate, onDelete, invoicing }: {
  doc: ProDocument; st: ReturnType<typeof displayStatus>; pending: boolean; copied: boolean; publicUrl: string
  copyLink: () => void
  onSend: (reminder: boolean) => void
  onStatus: (status: 'accepte' | 'refuse' | 'envoye', okText: string) => void
  onDuplicate: () => void; onDelete: () => void
  invoicing: React.ReactNode
}) {
  const steps: Array<{ done: boolean; text: string }> = [
    { done: true, text: `Devis finalisé le ${frDate(doc.issue_date)}` },
    { done: !!doc.sent_at, text: doc.sent_at ? `Envoyé par e-mail le ${frDate(doc.sent_at.slice(0, 10))}` : 'Pas encore envoyé par e-mail' },
    {
      done: !!doc.accepted_at,
      text: doc.accepted_at
        ? `Accepté le ${frDate(doc.accepted_at.slice(0, 10))}${doc.accepted_name ? ` par ${doc.accepted_name}` : ''}`
        : st === 'refuse' ? 'Refusé' : st === 'expire' ? `Expiré le ${frDate(doc.valid_until)}` : `En attente de réponse, valable jusqu'au ${frDate(doc.valid_until)}`,
    },
  ]
  const canMail = !!doc.client_email
  return (
    <>
      <Card icon={<Clock size={17} weight="bold" />} title="Où en est-il ?">
        <ol style={s.timeline}>
          {steps.map((x, i) => (
            <li key={i} style={s.tlItem}>
              <span style={{ ...s.tlDot, ...(x.done ? s.tlDotOn : {}) }}>{x.done && <Check size={10} weight="bold" />}</span>
              <span style={{ color: x.done ? 'var(--text)' : 'var(--text-muted)' }}>{x.text}</span>
            </li>
          ))}
        </ol>
      </Card>

      {invoicing}

      {st !== 'accepte' && st !== 'refuse' && (
        <Card icon={<CheckCircle size={17} weight="bold" />} title="Réponse du client">
          <p style={s.muted}>Ton client peut accepter en ligne depuis le lien. S&apos;il t&apos;a répondu autrement, note-le ici.</p>
          <div style={s.btnRow}>
            <button disabled={pending} onClick={() => onStatus('accepte', 'Devis marqué accepté.')} className="btn-primary"><Check size={15} weight="bold" /> Marquer accepté</button>
            <button disabled={pending} onClick={() => onStatus('refuse', 'Devis marqué refusé.')} style={s.secondary}>Refusé</button>
            {canMail && st === 'en_attente' && <button disabled={pending} onClick={() => onSend(true)} style={s.secondary}><Bell size={15} weight="bold" /> Relancer</button>}
          </div>
        </Card>
      )}

      <Card icon={<PaperPlaneTilt size={17} weight="bold" />} title="Partager">
        <div style={s.linkBox}>
          <input readOnly value={publicUrl} style={s.linkInput} onFocus={e => e.currentTarget.select()} aria-label="Lien du devis" />
          <button onClick={copyLink} style={s.secondary}>{copied ? <><Check size={14} weight="bold" /> Copié</> : <><Copy size={14} weight="bold" /> Copier</>}</button>
        </div>
        <div style={s.btnRow}>
          <a href={`${publicUrl}?print=1`} target="_blank" rel="noopener noreferrer" style={s.secondaryLink}><DownloadSimple size={15} weight="bold" /> Télécharger le PDF</a>
          {canMail && <button disabled={pending} onClick={() => onSend(false)} style={s.secondary}><PaperPlaneTilt size={15} weight="bold" /> Renvoyer par e-mail</button>}
        </div>
        {!canMail && <p style={s.muted}>Pas d&apos;e-mail client enregistré : copie le lien et envoie-le par SMS ou WhatsApp.</p>}
      </Card>

      <div style={s.actionRow}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button disabled={pending} onClick={onDuplicate} style={s.ghost}><CopySimple size={14} weight="bold" /> Dupliquer</button>
          {(st === 'accepte' || st === 'refuse') && <button disabled={pending} onClick={() => onStatus('envoye', 'Devis remis en attente.')} style={s.ghost}>Remettre en attente</button>}
          <button disabled={pending} onClick={onDelete} style={s.dangerGhost}><Trash size={14} weight="bold" /> Supprimer</button>
        </div>
      </div>
    </>
  )
}

// Champ nombre (31/10/2026) : accepte la virgule (clavier français), se vide
// sans afficher 0 pendant la saisie, et garde ce qui est tapé (« 12, » …).
function NumField({ value, onChange, ariaLabel, placeholder, emptyWhenZero = false, center = false }: {
  value: number; onChange: (v: number) => void; ariaLabel: string; placeholder?: string; emptyWhenZero?: boolean; center?: boolean
}) {
  const shown = (n: number) => (emptyWhenZero && !n ? '' : String(n).replace('.', ','))
  const [txt, setTxt] = useState(() => shown(value))
  const editing = useRef(false)
  useEffect(() => { if (!editing.current) setTxt(shown(value)) }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      className="input-field" style={{ ...s.input, ...(center ? { textAlign: 'center' as const, padding: '8px 4px' } : {}) }} inputMode="decimal" value={txt} placeholder={placeholder} aria-label={ariaLabel}
      onFocus={() => { editing.current = true }}
      onBlur={() => { editing.current = false; setTxt(shown(value)) }}
      onChange={e => {
        const t = e.target.value.replace(/[^\d.,]/g, '')
        setTxt(t)
        const n = Number(t.replace(',', '.'))
        onChange(Number.isFinite(n) ? n : 0)
      }}
    />
  )
}

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section style={s.card}>
      <div style={s.cardTitle}><span style={s.cardIcon}>{icon}</span>{title}</div>
      {children}
    </section>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label style={s.field}>
      <span style={s.label}>{label}</span>
      {children}
      {hint && <span style={s.hint}>{hint}</span>}
    </label>
  )
}

function Chips({ items, onPick }: { items: Array<[number, string]>; onPick: (d: number) => void }) {
  return (
    <span style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 2 }}>
      {items.map(([d, l]) => <button type="button" key={l} onClick={() => onPick(d)} style={s.dateChip}>{l}</button>)}
    </span>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { padding: 'clamp(16px, 3vw, 36px)', width: '100%', display: 'flex', flexDirection: 'column', gap: 16 },
  top: { display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  back: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', textDecoration: 'none', width: '100%' },
  topMain: { display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 300px', minWidth: 0 },
  kindBadge: { width: 44, height: 44, borderRadius: 13, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'color-mix(in srgb, #B7791F 12%, transparent)', color: 'var(--ton-ambre)', flexShrink: 0 },
  h1: { fontFamily: 'var(--font-fraunces), serif', fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 500, color: 'var(--text)', margin: 0, lineHeight: 1.15 },
  topSub: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 6 },
  saveState: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)' },
  topClient: { fontSize: 13, color: 'var(--text-2)', fontWeight: 600 },
  viewToggle: { display: 'flex', gap: 4, padding: 4, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)' },
  vt: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 9, border: 'none', background: 'transparent', fontSize: 13, fontWeight: 600, color: 'var(--text-2)', cursor: 'pointer' },
  vtOn: { background: 'var(--accent-bg)', color: 'var(--accent-text)' },
  msg: { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', borderRadius: 12, fontSize: 13.5, fontWeight: 600 },
  msgOk: { background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)' },
  msgErr: { background: 'color-mix(in srgb, #B4462F 10%, var(--surface))', color: '#B4462F', border: '1px solid color-mix(in srgb, #B4462F 30%, transparent)' },
  msgClose: { background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 2 },
  grid: { display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'start' },
  formCol: { display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 },
  previewCol: { position: 'sticky', top: 16, display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0, width: '100%' },
  previewHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--text-muted)' },
  previewLink: { display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--accent-text)', textDecoration: 'none', textTransform: 'none', letterSpacing: 0, fontSize: 13 },
  previewScroll: { maxHeight: 'calc(100vh - 120px)', overflowY: 'auto', padding: '6px 4px 18px', borderRadius: 16, background: 'color-mix(in srgb, var(--accent-text) 6%, var(--bg))' },
  card: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 },
  cardTitle: { display: 'flex', alignItems: 'center', gap: 9, fontSize: 15, fontWeight: 700, color: 'var(--text)' },
  cardIcon: { width: 30, height: 30, borderRadius: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-bg)', color: 'var(--accent-text)' },
  grid2: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 },
  field: { display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 },
  label: { fontSize: 12.5, fontWeight: 600, color: 'var(--text-2)' },
  hint: { fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5 },
  input: { width: '100%', fontSize: 14 },
  check: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-2)', cursor: 'pointer' },
  dateChip: { padding: '3px 9px', borderRadius: 99, border: '1px solid var(--border)', background: 'transparent', fontSize: 11.5, fontWeight: 600, color: 'var(--text-2)', cursor: 'pointer' },
  stepsHead: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 },
  stepTab: { display: 'flex', flexDirection: 'column', gap: 6, padding: 0, border: 'none', background: 'none', textAlign: 'left', fontSize: 12.5, fontWeight: 600, color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'inherit' },
  stepTabOn: { color: 'var(--text)' },
  stepBar: { height: 4, borderRadius: 4, background: 'var(--border)' },
  stepBarOn: { background: 'var(--accent-text)' },
  stepBody: { display: 'flex', flexDirection: 'column', gap: 12 },
  stepTitle: { fontFamily: 'var(--font-fraunces), serif', fontSize: 22, fontWeight: 500, color: 'var(--text)', margin: '4px 0 0' },
  stepNav: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingTop: 4 },
  whoGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 170px), 1fr))', gap: 8 },
  whoBtn: { display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'flex-start', textAlign: 'left', padding: '10px 12px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', minWidth: 0 },
  whoBtnOn: { border: '2px solid var(--accent-text)', padding: '9px 11px', background: 'var(--accent-bg)' },
  whoSub: { fontSize: 12, fontWeight: 400, color: 'var(--text-muted)', overflowWrap: 'anywhere' },
  tiles: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 180px), 1fr))', gap: 8 },
  tile: { display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-start', textAlign: 'left', padding: '10px 12px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 13.5, cursor: 'pointer', fontFamily: 'inherit', minWidth: 0 },
  tileOn: { border: '2px solid var(--accent-text)', padding: '9px 11px', background: 'var(--accent-bg)', color: 'var(--accent-text)' },
  qRow: { display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-start', padding: '12px 0', borderTop: '1px solid var(--border)' },
  qNums: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  stepper: { display: 'inline-flex', alignItems: 'center', gap: 2, border: '1px solid var(--border)', borderRadius: 10, padding: 2, background: 'var(--surface)' },
  stepperBtn: { width: 32, height: 34, border: 'none', borderRadius: 8, background: 'var(--bg)', color: 'var(--text)', fontSize: 18, cursor: 'pointer', fontFamily: 'inherit' },
  sugg: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' },
  suggLabel: { display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: 'var(--ton-ambre)', marginRight: 2 },
  suggChip: { display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 99, border: '1px solid var(--accent-border)', background: 'var(--accent-bg)', color: 'var(--accent-text)', fontSize: 12, fontWeight: 600, cursor: 'pointer' },
  lines: { display: 'flex', flexDirection: 'column', gap: 10 },
  lineCard: { display: 'flex', flexDirection: 'column', gap: 8, padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)' },
  lineTools: { display: 'flex', gap: 4, flexShrink: 0 },
  iconBtn: { width: 30, height: 34, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-muted)', cursor: 'pointer' },
  lineNums: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 },
  mini: { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)', minWidth: 0 },
  lineTotal: { fontSize: 15, color: 'var(--text)', fontVariantNumeric: 'tabular-nums', padding: '8px 0' },
  addLine: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '10px', borderRadius: 12, border: '1.5px dashed var(--accent-border)', background: 'transparent', color: 'var(--accent-text)', fontSize: 13.5, fontWeight: 700, cursor: 'pointer' },
  totals: { display: 'flex', flexDirection: 'column', gap: 6, marginLeft: 'auto', width: 'min(100%, 300px)' },
  totRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5, color: 'var(--text-2)', fontVariantNumeric: 'tabular-nums' },
  totNote: { fontSize: 12, color: 'var(--text-muted)', textAlign: 'right' },
  totBig: { display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 12, background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 700, fontSize: 16, fontVariantNumeric: 'tabular-nums' },
  vatSel: { marginLeft: 6, fontSize: 12.5, padding: '2px 4px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)' },
  actionBar: { position: 'sticky', bottom: 0, zIndex: 5, display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 14px', borderRadius: 16, background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: '0 -8px 24px rgba(0,30,20,.06)' },
  actionRow: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  warnLink: { display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', padding: 0, fontSize: 12.5, fontWeight: 600, color: 'var(--ton-ambre)', cursor: 'pointer', textAlign: 'left' },
  secondary: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 10, border: '1px solid var(--accent-border)', background: 'var(--surface)', color: 'var(--accent-text)', fontSize: 13.5, fontWeight: 700, cursor: 'pointer' },
  secondaryLink: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', borderRadius: 10, border: '1px solid var(--accent-border)', background: 'var(--surface)', color: 'var(--accent-text)', fontSize: 13.5, fontWeight: 700, textDecoration: 'none' },
  ghost: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 10px', borderRadius: 10, border: 'none', background: 'transparent', color: 'var(--text-2)', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  dangerGhost: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 10px', borderRadius: 10, border: 'none', background: 'transparent', color: '#B4462F', fontSize: 13, fontWeight: 600, cursor: 'pointer' },
  btnRow: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  muted: { fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 },
  linkBox: { display: 'flex', gap: 8 },
  linkInput: { flex: 1, minWidth: 0, fontSize: 12.5, padding: '9px 11px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-2)' },
  timeline: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 },
  tlItem: { display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5 },
  tlDot: { width: 18, height: 18, borderRadius: 99, border: '2px solid var(--border)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  tlDotOn: { background: 'var(--accent-text)', border: '2px solid var(--accent-text)', color: 'var(--bg)' },
}
