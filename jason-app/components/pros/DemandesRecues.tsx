'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { Envelope, Tray, CaretDown, CaretUp, NotePencil, Check, Copy, Trash, AddressBook, Receipt, Phone, LockSimple, LockSimpleOpen } from '@phosphor-icons/react/dist/ssr'
import HubHero, { HeroEm, heroCard } from '@/components/dashboard/HubHero'
import { useConfirm } from '@/components/ui/ConfirmDialog'

export interface ProContact {
  id: string
  contact_name: string | null
  /** Vide pour une demande verrouillée (pro gratuit, 06/12/2026) */
  contact_email: string | null
  /** Facultatif, depuis le 26/10/2026 (migration 164) */
  contact_phone?: string | null
  message: string | null
  status: 'nouvelle' | 'repondue' | 'devis_envoye' | 'gagnee' | 'perdue' | string
  pro_notes: string | null
  created_at: string
  /** Aperçu sans coordonnées, à débloquer avec l'abonnement (offre des pros) */
  verrouillee?: boolean
  apercu?: { ville: string; besoin: string; type: string | null; logement: string | null; quand: string | null } | null
  /** Encore déblocable : moins de 30 jours, demande pas fermée par l'hôte */
  deblocable?: boolean
}

// Couleurs de la marque (DA 28/09/2026) : plus de bleu, violet ni vert menthe
const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`
const tone = (c: string) => ({ color: c, bg: mix(c, 12), border: mix(c, 30) })
const STATUS_META: Record<string, { label: string; color: string; bg: string; border: string }> = {
  nouvelle:     { label: 'Nouvelle',      ...tone('#B83A7C') },
  repondue:     { label: 'Répondue',      ...tone('#B7791F') },
  devis_envoye: { label: 'Devis envoyé',  ...tone('#6E5446') },
  gagnee:       { label: 'Gagnée',        ...tone('var(--accent-text)') },
  perdue:       { label: 'Perdue',        ...tone('var(--text-3)') },
}
const STATUS_ORDER = ['nouvelle', 'repondue', 'devis_envoye', 'gagnee', 'perdue'] as const

interface Props {
  contacts: ProContact[]
  /** Server actions injectées par l'espace (photographe ou ménage) */
  onUpdateStatus: (contactId: string, status: string) => Promise<{ error?: string }>
  onUpdateNotes: (contactId: string, notes: string) => Promise<{ error?: string }>
  onDelete: (contactId: string) => Promise<{ error?: string }>
  onAddToClients: (contactId: string) => Promise<{ id?: string; already?: boolean; error?: string }>
  /** "photographe" | "équipe" — pour les libellés */
  metier: string
  /** Base des devis du pro (bouton « Faire un devis ») */
  quoteBase?: string
  /** true = page dédiée (titre plein format, pas de marge haute) */
  standalone?: boolean
  /** Fiche en formule gratuite (aperçus verrouillés possibles) */
  gratuit?: boolean
  /** Ouvre le paiement de l'abonnement Standard (79,98 € TTC par an) */
  onDebloquer?: () => Promise<{ checkoutUrl?: string; info?: string; error?: string }>
  /** Retour du paiement : les demandes se débloquent à l'arrivée du webhook */
  debloque?: boolean
}

export default function DemandesRecues({ contacts: initial, onUpdateStatus, onUpdateNotes, onDelete, onAddToClients, metier, standalone = false, quoteBase, gratuit = false, onDebloquer, debloque = false }: Props) {
  const [contacts, setContacts] = useState(initial)
  const [openId, setOpenId] = useState<string | null>(null)
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({})
  const [notesSaved, setNotesSaved] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<Record<string, 'ok' | 'deja'>>({})
  const { confirm, dialog } = useConfirm()
  const [payMsg, setPayMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [paying, setPaying] = useState(false)

  async function debloquer() {
    if (!onDebloquer || paying) return
    setPaying(true); setPayMsg(null)
    const res = await onDebloquer().catch(() => ({ error: 'Connexion impossible. Réessaie.' } as { error: string; checkoutUrl?: string; info?: string }))
    if (res.checkoutUrl) { window.location.assign(res.checkoutUrl); return }
    setPaying(false)
    setPayMsg(res.info ? { ok: true, text: res.info } : { ok: false, text: res.error ?? 'Paiement indisponible. Réessaie.' })
  }
  const verrouillees = contacts.filter(c => c.verrouillee)
  const aDebloquer = verrouillees.filter(c => c.deblocable).length

  async function removeDemande(id: string) {
    if (!(await confirm({ message: 'Supprimer cette demande ? Elle disparaîtra définitivement de ta liste.', confirmLabel: 'Supprimer', danger: true }))) return
    const prev = contacts
    setContacts(cs => cs.filter(c => c.id !== id))
    setOpenId(null)
    startTransition(async () => {
      const res = await onDelete(id)
      if (res?.error) setContacts(prev)
    })
  }

  function addToClients(id: string) {
    startTransition(async () => {
      const res = await onAddToClients(id)
      if (!res?.error) setAddedIds(a => ({ ...a, [id]: res.already ? 'deja' : 'ok' }))
    })
  }

  const nouvelles = contacts.filter(c => c.status === 'nouvelle' && !c.verrouillee).length
  const countOf = (st: string) => contacts.filter(c => c.status === st && !c.verrouillee).length

  function changeStatus(id: string, status: string) {
    const prev = contacts
    setContacts(cs => cs.map(c => (c.id === id ? { ...c, status } : c)))
    startTransition(async () => {
      const res = await onUpdateStatus(id, status)
      if (res?.error) setContacts(prev)
    })
  }

  function saveNotes(id: string) {
    const notes = notesDraft[id] ?? ''
    setContacts(cs => cs.map(c => (c.id === id ? { ...c, pro_notes: notes } : c)))
    startTransition(async () => {
      const res = await onUpdateNotes(id, notes)
      if (!res?.error) {
        setNotesSaved(id)
        setTimeout(() => setNotesSaved(s => (s === id ? null : s)), 2000)
      }
    })
  }

  return (
    <section style={{ ...s.wrap, ...(standalone ? { marginTop: 0 } : {}) }}>
      {dialog}
      {standalone ? (
        <HubHero
          eyebrowIcon={<Tray size={14} weight="fill" />}
          eyebrow="Demandes reçues"
          title={<>Les hôtes qui <HeroEm>te contactent</HeroEm></>}
          desc="Chaque message envoyé depuis ta fiche arrive ici et par email. Réponds, note où tu en es, puis marque le résultat : tu sais toujours qui relancer."
          steps={[['Réponds', 'par email'], ['Note', 'le devis envoyé'], ['Marque', 'gagnée ou perdue']]}
          aside={
            <div style={{ ...heroCard, flex: '1 1 100%', minWidth: 0 }}>
              <div style={s.asideTitle}>{nouvelles > 0 ? `${nouvelles} nouvelle${nouvelles > 1 ? 's' : ''} demande${nouvelles > 1 ? 's' : ''}` : 'Aucune demande en attente'}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {STATUS_ORDER.map(st => (
                  <span key={st} style={s.asideRow}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: STATUS_META[st].color, flexShrink: 0 }} />
                    <span style={{ flex: 1 }}>{STATUS_META[st].label}</span>
                    <strong style={{ color: 'var(--text)' }}>{countOf(st)}</strong>
                  </span>
                ))}
              </div>
            </div>
          }
        />
      ) : (
      <div style={s.head} className="fade-up">
        <div>
          <h2 style={{ ...s.title, ...(standalone ? { fontSize: 'clamp(26px,3vw,38px)' } : {}) }}>
            Demandes <em style={{ color: 'var(--accent-text)', fontStyle: 'italic' }}>reçues</em>
          </h2>
          <p style={s.sub}>
            Les hôtes qui te contactent via ta fiche arrivent ici (et par email). Suis chaque demande jusqu&apos;au devis&nbsp;: réponds par email, note où tu en es, marque le résultat.
          </p>
        </div>
        {nouvelles > 0 && (
          <span style={s.newPill}>{nouvelles} nouvelle{nouvelles > 1 ? 's' : ''}</span>
        )}
      </div>
      )}

      {debloque && (
        <div style={s.payOk}>
          <LockSimpleOpen size={18} weight="bold" style={{ flexShrink: 0 }} />
          <span>Paiement reçu, merci. Tes demandes se débloquent dans quelques instants : recharge la page si elles sont encore verrouillées.</span>
        </div>
      )}
      {gratuit && !debloque && (
        <div style={s.offre}>
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <div style={s.offreTitle}>{aDebloquer ? `${aDebloquer} demande${aDebloquer > 1 ? 's' : ''} à débloquer` : 'Formule gratuite'}</div>
            <p style={s.offreText}>
              Ta demande offerte arrive en entier, coordonnées comprises. Ensuite, tu reçois un aperçu des demandes de ta zone. Avec l’abonnement à 79,98&nbsp;€ TTC par an, tu débloques les demandes de moins de 30 jours et tu reçois toutes les suivantes en entier.
            </p>
            {payMsg && <p style={{ ...s.offreText, marginTop: 6, color: payMsg.ok ? 'var(--accent-text)' : 'var(--danger-text)', fontWeight: 600 }}>{payMsg.text}</p>}
          </div>
          {onDebloquer && (
            <button onClick={debloquer} disabled={paying} style={{ ...s.replyBtn, border: 'none', cursor: paying ? 'wait' : 'pointer', fontFamily: 'inherit' }}>
              <LockSimpleOpen size={14} weight="bold" />
              {paying ? 'Ouverture du paiement…' : 'Débloquer pour 79,98 € / an'}
            </button>
          )}
        </div>
      )}

      {contacts.length === 0 ? (
        <div style={s.empty} className="fade-up">
          <Tray size={30} color="var(--text-muted)" />
          <p style={s.emptyTitle}>Aucune demande pour le moment</p>
          <p style={s.emptyDesc}>
            Quand un hôte t&apos;écrira depuis ta fiche publique, sa demande apparaîtra ici avec son email et son message, en plus de la notification que tu reçois par email.
          </p>
        </div>
      ) : (
        <div style={s.list} className="fade-up">
          {contacts.map(c => {
            const date = new Date(c.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Paris' })
            if (c.verrouillee) {
              const a = c.apercu
              return (
                <div key={c.id} style={{ ...s.row, border: '1px dashed var(--border-2)' }}>
                  <div style={{ ...s.rowHead, cursor: 'default' }}>
                    <div style={{ flex: 1, minWidth: 0, textAlign: 'left' as const }}>
                      <div style={s.rowName}>
                        <LockSimple size={14} weight="bold" color="var(--text-3)" />
                        {a ? `${a.besoin} à ${a.ville}` : 'Demande verrouillée'}
                        <span style={{ ...s.statusPill, color: 'var(--text-3)', background: 'var(--bg-2)', border: '1px solid var(--border)' }}>Verrouillée</span>
                      </div>
                      <div style={s.rowMeta}>{[a?.type, a?.logement, a?.quand, `reçue le ${date}`].filter(Boolean).join(' · ')}</div>
                    </div>
                  </div>
                  <div style={s.rowBody}>
                    <p style={s.lockText}>
                      {/* message : vide pour le pro, rempli seulement en vue admin (masque.ts) */}
                      {c.message ? c.message : c.deblocable
                        ? 'Les coordonnées et le message de l’hôte s’affichent ici dès que tu prends l’abonnement.'
                        : 'Cette demande ne peut plus être débloquée : elle a plus de 30 jours, ou l’hôte a trouvé son pro.'}
                    </p>
                    {c.deblocable && onDebloquer && (
                      <div><button onClick={debloquer} disabled={paying} style={{ ...s.copyBtn, cursor: paying ? 'wait' : 'pointer' }}>
                        <LockSimpleOpen size={14} weight="bold" /> Débloquer
                      </button></div>
                    )}
                  </div>
                </div>
              )
            }
            const meta = STATUS_META[c.status] ?? STATUS_META.nouvelle
            const open = openId === c.id
            const email = c.contact_email ?? ''
            return (
              <div key={c.id} style={{ ...s.row, border: `1px solid ${c.status === 'nouvelle' ? STATUS_META.nouvelle.border : 'var(--border)'}` }}>
                <button data-apercu-ok onClick={() => setOpenId(open ? null : c.id)} style={s.rowHead}>
                  <div style={{ flex: 1, minWidth: 0, textAlign: 'left' as const }}>
                    <div style={s.rowName}>
                      {c.contact_name || 'Hôte'}
                      <span style={{ ...s.statusPill, color: meta.color, background: meta.bg, borderColor: meta.border }}>{meta.label}</span>
                    </div>
                    <div style={s.rowMeta}>{email}{c.contact_phone ? ` · ${c.contact_phone}` : ''} · {date}</div>
                  </div>
                  {open ? <CaretUp size={15} color="var(--text-muted)" /> : <CaretDown size={15} color="var(--text-muted)" />}
                </button>

                {open && (
                  <div style={s.rowBody}>
                    {c.message && <div style={s.message}>{c.message}</div>}

                    <div style={s.actionsRow}>
                      <a
                        href={`mailto:${email}?subject=${encodeURIComponent('Re : ta demande via l\'annuaire Guidhôte')}`}
                        style={s.replyBtn}
                        onClick={() => { if (c.status === 'nouvelle') changeStatus(c.id, 'repondue') }}
                      >
                        <Envelope size={14} weight="bold" />
                        Répondre par email
                      </a>
                      {/* mailto: dépend d'un client mail configuré sur l'appareil —
                          sur un poste sans app mail il ne se passe RIEN. Le bouton
                          copier garantit qu'on peut toujours répondre (webmail). */}
                      <button
                        onClick={async () => {
                          try { await navigator.clipboard.writeText(email) } catch { /* http/vieux navigateurs */ }
                          setCopiedId(c.id)
                          setTimeout(() => setCopiedId(id => (id === c.id ? null : id)), 2000)
                          if (c.status === 'nouvelle') changeStatus(c.id, 'repondue')
                        }}
                        style={s.copyBtn}
                      >
                        {copiedId === c.id ? <><Check size={14} weight="bold" /> Adresse copiée !</> : <><Copy size={14} weight="bold" /> Copier l&apos;adresse</>}
                      </button>
                      {c.contact_phone && (
                        <a
                          href={`tel:${c.contact_phone.replace(/\s/g, '')}`}
                          style={s.copyBtn}
                          onClick={() => { if (c.status === 'nouvelle') changeStatus(c.id, 'repondue') }}
                        >
                          <Phone size={14} weight="bold" /> Appeler
                        </a>
                      )}
                      {quoteBase && (
                        <Link prefetch={false} href={`${quoteBase}/nouveau?contact=${c.id}`} style={s.copyBtn}>
                          <Receipt size={14} weight="bold" /> Faire un devis
                        </Link>
                      )}
                      <button onClick={() => addToClients(c.id)} style={s.copyBtn} disabled={!!addedIds[c.id]}>
                        {addedIds[c.id]
                          ? <><Check size={14} weight="bold" /> {addedIds[c.id] === 'deja' ? 'Déjà dans le carnet' : 'Ajouté au carnet !'}</>
                          : <><AddressBook size={14} weight="bold" /> Ajouter à mes clients</>}
                      </button>
                      <div style={s.statusGroup}>
                        {STATUS_ORDER.map(st => {
                          const m = STATUS_META[st]
                          const active = c.status === st
                          return (
                            <button
                              key={st}
                              onClick={() => changeStatus(c.id, st)}
                              style={{
                                ...s.statusBtn,
                                ...(active ? { color: m.color, background: m.bg, border: `1px solid ${m.border}`, fontWeight: 700 } : {}),
                              }}
                            >
                              {m.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div style={s.notesWrap}>
                      <label style={s.notesLabel}>
                        <NotePencil size={13} weight="bold" />
                        Notes privées (devis, montant, relance…)
                      </label>
                      <textarea
                        value={notesDraft[c.id] ?? c.pro_notes ?? ''}
                        onChange={e => setNotesDraft(d => ({ ...d, [c.id]: e.target.value }))}
                        placeholder="Ex : devis 450 € envoyé le 12/07, relancer l'hôte lundi…"
                        rows={2}
                        style={s.notesInput}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' as const }}>
                        <button onClick={() => saveNotes(c.id)} style={s.notesSave}>
                          {notesSaved === c.id ? <><Check size={13} weight="bold" /> Enregistré</> : 'Enregistrer la note'}
                        </button>
                        <button onClick={() => removeDemande(c.id)} style={s.deleteBtn}>
                          <Trash size={13} weight="bold" />
                          Supprimer la demande
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { marginTop: 28 },
  head: {
    display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
    gap: 14, flexWrap: 'wrap' as const, marginBottom: 16,
  },
  title: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: 'clamp(20px,2.2vw,26px)',
    fontWeight: 400, color: 'var(--text)', marginBottom: 4,
  },
  sub: { fontSize: 13, color: 'var(--text-3)', lineHeight: 1.6, maxWidth: 560 },
  newPill: {
    display: 'inline-flex', alignItems: 'center',
    padding: '5px 12px', borderRadius: 999, flexShrink: 0,
    background: STATUS_META.nouvelle.bg, border: `1px solid ${STATUS_META.nouvelle.border}`,
    color: STATUS_META.nouvelle.color, fontSize: 12, fontWeight: 700,
  },
  asideTitle: { fontFamily: 'var(--font-fraunces), serif', fontSize: 18, color: 'var(--text)', marginBottom: 2 },
  asideRow: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-2)' },
  empty: {
    padding: '36px 24px', textAlign: 'center' as const,
    background: 'var(--surface)', border: '1px dashed var(--border-2)',
    borderRadius: 14, display: 'flex', flexDirection: 'column' as const,
    alignItems: 'center', gap: 8,
  },
  emptyTitle: { fontSize: 14.5, fontWeight: 600, color: 'var(--text-2)' },
  emptyDesc: { fontSize: 12.5, color: 'var(--text-3)', lineHeight: 1.65, maxWidth: 440 },
  list: { display: 'flex', flexDirection: 'column' as const, gap: 10 },
  row: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 13, overflow: 'hidden',
  },
  rowHead: {
    width: '100%', display: 'flex', alignItems: 'center', gap: 12,
    padding: '14px 16px', background: 'transparent', border: 'none',
    cursor: 'pointer', fontFamily: 'inherit',
  },
  rowName: {
    display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' as const,
    fontSize: 14, fontWeight: 600, color: 'var(--text)',
  },
  statusPill: {
    padding: '2px 9px', borderRadius: 999, border: '1px solid',
    fontSize: 10.5, fontWeight: 700, letterSpacing: 0.3,
  },
  rowMeta: { fontSize: 12, color: 'var(--text-3)', marginTop: 3 },
  rowBody: {
    padding: '0 16px 16px',
    display: 'flex', flexDirection: 'column' as const, gap: 12,
  },
  message: {
    padding: '12px 14px', background: 'var(--bg-2)',
    border: '1px solid var(--border)', borderRadius: 10,
    fontSize: 13.5, lineHeight: 1.7, color: 'var(--text-2)',
    whiteSpace: 'pre-wrap' as const,
  },
  actionsRow: { display: 'flex', gap: 10, flexWrap: 'wrap' as const, alignItems: 'center' },
  replyBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    padding: '9px 14px', borderRadius: 9,
    background: 'var(--accent-text)', color: 'var(--bg)',
    fontSize: 12.5, fontWeight: 700, textDecoration: 'none',
  },
  copyBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    padding: '9px 14px', borderRadius: 9,
    background: 'var(--surface)', border: '1px solid var(--border-2)',
    color: 'var(--text)', fontSize: 12.5, fontWeight: 600,
    cursor: 'pointer', fontFamily: 'inherit',
  },
  statusGroup: {
    display: 'inline-flex', flexWrap: 'wrap' as const, gap: 4,
    padding: 4, background: 'var(--bg-2)',
    border: '1px solid var(--border)', borderRadius: 10,
  },
  statusBtn: {
    padding: '5px 10px', borderRadius: 7,
    background: 'transparent', border: '1px solid transparent',
    color: 'var(--text-3)', fontSize: 11.5, fontWeight: 500,
    cursor: 'pointer', fontFamily: 'inherit',
  },
  notesWrap: { display: 'flex', flexDirection: 'column' as const, gap: 6 },
  notesLabel: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)',
  },
  notesInput: {
    width: '100%', padding: '9px 12px', borderRadius: 9,
    background: 'var(--bg-2)', border: '1px solid var(--border)',
    color: 'var(--text)', fontSize: 13, fontFamily: 'inherit',
    resize: 'vertical' as const, boxSizing: 'border-box' as const,
  },
  deleteBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '7px 12px', borderRadius: 8,
    background: 'var(--danger-bg)', border: '1px solid var(--danger-border)',
    color: 'var(--danger-text)', fontSize: 12, fontWeight: 600,
    cursor: 'pointer', fontFamily: 'inherit',
  },
  offre: {
    display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' as const,
    padding: '16px 18px', marginBottom: 14, borderRadius: 13,
    background: 'color-mix(in srgb, #FFD56B 14%, var(--surface))', border: '1px solid color-mix(in srgb, #FFD56B 45%, transparent)',
  },
  offreTitle: { fontFamily: 'var(--font-fraunces), serif', fontSize: 18, color: 'var(--text)', marginBottom: 4 },
  offreText: { fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6, margin: 0 },
  payOk: {
    display: 'flex', alignItems: 'center', gap: 10, padding: '13px 16px', marginBottom: 14, borderRadius: 12,
    background: 'color-mix(in srgb, var(--accent-text) 10%, var(--surface))', border: '1px solid color-mix(in srgb, var(--accent-text) 30%, transparent)',
    color: 'var(--text)', fontSize: 13.5, lineHeight: 1.55,
  },
  lockText: { fontSize: 13, color: 'var(--text-3)', lineHeight: 1.6, margin: 0 },
  notesSave: {
    alignSelf: 'flex-start',
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '7px 12px', borderRadius: 8,
    background: 'var(--surface)', border: '1px solid var(--border)',
    color: 'var(--text-2)', fontSize: 12, fontWeight: 600,
    cursor: 'pointer', fontFamily: 'inherit',
  },
}
