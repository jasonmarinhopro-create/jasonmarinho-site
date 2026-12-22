'use client'

// Carnet clients des pros (photographes, ménage, dépannage).
// Refait le 29/11/2026 (Jason : « la fiche d'un client est horrible, rends-la
// comme une card, comme dans l'espace admin ») : grille de cartes (initiales,
// statut, ville, logement, extrait des notes, boutons Appeler / E-mail /
// Devis), filtre par statut et recherche ; détail, modification et ajout dans
// un panneau à droite (plein écran sur téléphone) au lieu du long formulaire
// déplié dans la liste. Mêmes actions serveur qu'avant (onCreate, onUpdate,
// onDelete), optimistes avec retour en arrière si erreur.

import { useOpenFromUrl } from '@/lib/nav/use-open-from-url'
import Link from 'next/link'
import { useEffect, useMemo, useState, useTransition } from 'react'
import {
  AddressBook, Plus, X, Phone, Envelope, MapPin, House, Trash, Check, NotePencil, Receipt,
  MagnifyingGlass, PencilSimple,
} from '@phosphor-icons/react/dist/ssr'
import HubHero, { HeroEm, heroCard, heroCta } from '@/components/dashboard/HubHero'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import InlineStyle from '@/components/ui/InlineStyle'

export interface ProClient {
  id: string
  nom: string
  email: string | null
  telephone: string | null
  ville: string | null
  logement: string | null
  statut: 'prospect' | 'client' | 'fidele' | string
  notes: string | null
  created_at: string
}

export interface ProClientInput {
  nom: string
  email?: string
  telephone?: string
  ville?: string
  logement?: string
  statut?: string
  notes?: string
}

// Couleurs de la marque (DA 28/09/2026) : plus de bleu ni de vert menthe
const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`
const tone = (c: string) => ({ color: c, bg: mix(c, 12), border: mix(c, 30) })
const STATUT_META: Record<string, { label: string; plural: string; color: string; bg: string; border: string }> = {
  prospect: { label: 'Prospect', plural: 'Prospects', ...tone('#6E5446') },
  client: { label: 'Client', plural: 'Clients', ...tone('var(--accent-text)') },
  fidele: { label: 'Client fidèle', plural: 'Fidèles', ...tone('#B7791F') },
}
const STATUT_ORDER = ['prospect', 'client', 'fidele'] as const
const metaOf = (st: string) => STATUT_META[st] ?? STATUT_META.prospect

const EMPTY_FORM: ProClientInput = { nom: '', email: '', telephone: '', ville: '', logement: '', statut: 'prospect', notes: '' }
const toForm = (c: ProClient): ProClientInput => ({
  nom: c.nom, email: c.email ?? '', telephone: c.telephone ?? '', ville: c.ville ?? '',
  logement: c.logement ?? '', statut: c.statut, notes: c.notes ?? '',
})
const initials = (nom: string) => nom.split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'
const telHref = (t: string) => `tel:${t.replace(/[^\d+]/g, '')}`

interface Props {
  clients: ProClient[]
  onCreate: (data: ProClientInput) => Promise<{ id?: string; error?: string }>
  onUpdate: (clientId: string, data: ProClientInput) => Promise<{ error?: string }>
  onDelete: (clientId: string) => Promise<{ error?: string }>
  /** "photographe" | "équipe" | "pro" : pour les libellés */
  metier: string
  /** Base des devis du pro (bouton « Faire un devis ») */
  quoteBase?: string
}

/** Panneau : un client (lecture ou modification) ou un nouveau client */
type PanelState = { mode: 'view' | 'edit'; id: string } | { mode: 'new' } | null

export default function ClientsCrm({ clients: initial, onCreate, onUpdate, onDelete, metier, quoteBase }: Props) {
  const [clients, setClients] = useState(initial)
  const [panel, setPanel] = useState<PanelState>(null)
  const [filtre, setFiltre] = useState<'tous' | typeof STATUT_ORDER[number]>('tous')
  const [q, setQ] = useState('')
  const [form, setForm] = useState<ProClientInput>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [savedId, setSavedId] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const { confirm, dialog } = useConfirm()

  const openNew = () => { setForm(EMPTY_FORM); setFormError(''); setPanel({ mode: 'new' }) }
  // « Ajouter un client » du bouton + de la barre du bas (?new=1)
  useOpenFromUrl('1', openNew)

  const counts = useMemo(() => ({
    prospect: clients.filter(c => c.statut === 'prospect').length,
    client: clients.filter(c => c.statut === 'client').length,
    fidele: clients.filter(c => c.statut === 'fidele').length,
  }), [clients])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return clients.filter(c =>
      (filtre === 'tous' || c.statut === filtre) &&
      (!needle || [c.nom, c.email ?? '', c.telephone ?? '', c.ville ?? '', c.logement ?? ''].some(v => v.toLowerCase().includes(needle))))
  }, [clients, filtre, q])

  const current = panel && panel.mode !== 'new' ? clients.find(c => c.id === panel.id) ?? null : null

  function save(e?: React.FormEvent) {
    e?.preventDefault()
    if (!form.nom?.trim()) { setFormError('Le nom est obligatoire.'); return }
    setFormError('')
    const data = { ...form, nom: form.nom.trim() }
    if (panel?.mode === 'new') {
      startTransition(async () => {
        const res = await onCreate(data)
        if (res?.error) { setFormError(res.error); return }
        const id = res.id ?? `tmp-${Date.now()}`
        setClients(cs => [{
          id, nom: data.nom, email: data.email || null, telephone: data.telephone || null, ville: data.ville || null,
          logement: data.logement || null, statut: data.statut || 'prospect', notes: data.notes || null, created_at: new Date().toISOString(),
        }, ...cs])
        setPanel({ mode: 'view', id })
      })
      return
    }
    if (panel?.mode === 'edit') {
      const id = panel.id
      const prev = clients
      // Optimiste d'abord, retour en arrière si erreur
      setClients(cs => cs.map(c => (c.id === id ? {
        ...c, nom: data.nom, email: data.email || null, telephone: data.telephone || null, ville: data.ville || null,
        logement: data.logement || null, statut: data.statut || c.statut, notes: data.notes || null,
      } : c)))
      setPanel({ mode: 'view', id })
      startTransition(async () => {
        const res = await onUpdate(id, data)
        if (res?.error) { setClients(prev); setPanel({ mode: 'edit', id }); setFormError(res.error); return }
        setSavedId(id)
        setTimeout(() => setSavedId(x => (x === id ? null : x)), 2000)
      })
    }
  }

  async function remove(id: string) {
    if (!(await confirm({ message: 'Supprimer ce client de ton carnet ? Les demandes reçues ne sont pas touchées.', confirmLabel: 'Supprimer', danger: true }))) return
    const prev = clients
    setClients(cs => cs.filter(c => c.id !== id))
    setPanel(null)
    startTransition(async () => {
      const res = await onDelete(id)
      if (res?.error) setClients(prev)
    })
  }

  // Changement rapide de statut depuis le panneau (sans passer par Modifier)
  function setStatut(c: ProClient, statut: string) {
    if (c.statut === statut) return
    const prev = clients
    setClients(cs => cs.map(x => (x.id === c.id ? { ...x, statut } : x)))
    startTransition(async () => {
      const res = await onUpdate(c.id, { ...toForm(c), statut })
      if (res?.error) setClients(prev)
    })
  }

  return (
    <section>
      {dialog}
      <InlineStyle css={CSS} />
      <HubHero
        eyebrowIcon={<AddressBook size={14} weight="fill" />}
        eyebrow="Mes clients"
        title={<>Ton carnet <HeroEm>d&apos;hôtes</HeroEm></>}
        desc="Coordonnées, logement concerné, statut et notes de chaque hôte. Ajoute un client à la main ou convertis une demande reçue en un clic."
        aside={
          <div style={{ ...heroCard, flex: '1 1 100%', minWidth: 0 }}>
            <div style={s.asideTitle}>{clients.length} contact{clients.length > 1 ? 's' : ''} dans ton carnet</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {STATUT_ORDER.map(st => (
                <span key={st} style={s.asideRow}>
                  <span style={{ width: 8, height: 8, borderRadius: 999, background: STATUT_META[st].color, flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{counts[st] > 1 ? STATUT_META[st].plural : STATUT_META[st].label}</span>
                  <strong style={{ color: 'var(--text)' }}>{counts[st]}</strong>
                </span>
              ))}
            </div>
          </div>
        }
      >
        <button onClick={openNew} style={{ ...heroCta, border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
          <Plus size={16} weight="bold" /> Ajouter un client
        </button>
      </HubHero>

      {clients.length === 0 ? (
        <div style={s.empty} className="fade-up">
          <AddressBook size={30} color="var(--text-muted)" />
          <p style={s.emptyTitle}>Ton carnet est vide</p>
          <p style={s.emptyDesc}>
            Ajoute tes premiers clients à la main, ou ouvre une demande reçue et clique « Ajouter à mes clients » pour la convertir avec ses coordonnées.
          </p>
          <button onClick={openNew} className="btn-primary" style={{ marginTop: 6 }}>
            <Plus size={15} weight="bold" /> Ajouter mon premier client
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} className="fade-up">
          <div style={s.toolbar}>
            <div style={s.search}>
              <MagnifyingGlass size={15} color="var(--text-3)" />
              <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Nom, téléphone, ville…" style={s.searchInput} aria-label="Rechercher un client" />
              {q && <button type="button" data-apercu-ok onClick={() => setQ('')} style={s.clear} aria-label="Effacer"><X size={13} /></button>}
            </div>
            <div style={s.chips} role="group" aria-label="Filtrer par statut">
              {(['tous', ...STATUT_ORDER] as const).map(f => {
                const on = filtre === f
                const n = f === 'tous' ? clients.length : counts[f]
                return (
                  <button key={f} type="button" data-apercu-ok onClick={() => setFiltre(f)} aria-pressed={on} style={{ ...s.chip, ...(on ? s.chipOn : null) }}>
                    {f === 'tous' ? 'Tous' : STATUT_META[f].plural} <span style={{ opacity: 0.7 }}>{n}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {list.length === 0 ? (
            <p style={{ ...s.emptyDesc, margin: '10px 0' }}>Aucun client ne correspond.</p>
          ) : (
            <div className="crm-grid">
              {list.map(c => {
                const m = metaOf(c.statut)
                return (
                  <div key={c.id} className="crm-card" style={s.card}>
                    <button type="button" data-apercu-ok onClick={() => setPanel({ mode: 'view', id: c.id })} style={s.cardMain} aria-label={`Ouvrir la fiche de ${c.nom}`}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <span style={{ ...s.avatar, color: m.color, background: m.bg }}>{initials(c.nom)}</span>
                        <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: 1 }}>
                          <span style={s.name}>{c.nom}</span>
                          <span style={{ ...s.pill, color: m.color, background: m.bg, border: `1px solid ${m.border}` }}>{m.label}</span>
                        </span>
                        {savedId === c.id && <Check size={16} weight="bold" color="var(--accent-text)" aria-label="Enregistré" />}
                      </div>
                      {(c.ville || c.logement) && (
                        <span style={s.meta}>
                          {c.ville && <span style={s.metaItem}><MapPin size={13} />{c.ville}</span>}
                          {c.logement && <span style={s.metaItem}><House size={13} />{c.logement}</span>}
                        </span>
                      )}
                      {c.notes && <span style={s.notes}>{c.notes}</span>}
                    </button>
                    <div style={s.acts}>
                      {c.telephone
                        ? <a href={telHref(c.telephone)} style={s.act}><Phone size={15} weight="bold" /><span className="crm-l">Appeler</span></a>
                        : <span style={{ ...s.act, ...s.actOff }}><Phone size={15} /><span className="crm-l">Appeler</span></span>}
                      {c.email
                        ? <a href={`mailto:${c.email}`} style={{ ...s.act, borderLeft: '1px solid var(--border)' }}><Envelope size={15} weight="bold" /><span className="crm-l">E-mail</span></a>
                        : <span style={{ ...s.act, ...s.actOff, borderLeft: '1px solid var(--border)' }}><Envelope size={15} /><span className="crm-l">E-mail</span></span>}
                      {quoteBase && (
                        <Link prefetch={false} href={`${quoteBase}/nouveau?client=${c.id}`} style={{ ...s.act, borderLeft: '1px solid var(--border)' }}>
                          <Receipt size={15} weight="bold" /><span className="crm-l">Devis</span>
                        </Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {panel && (
        <ClientPanel
          title={panel.mode === 'new' ? 'Nouveau client' : current?.nom ?? ''}
          onClose={() => setPanel(null)}
        >
          {panel.mode === 'view' && current ? (
            <ClientView
              c={current}
              quoteBase={quoteBase}
              onEdit={() => { setForm(toForm(current)); setFormError(''); setPanel({ mode: 'edit', id: current.id }) }}
              onDelete={() => remove(current.id)}
              onStatut={st => setStatut(current, st)}
            />
          ) : (
            <ClientForm
              form={form}
              setForm={setForm}
              error={formError}
              pending={pending}
              metier={metier}
              submitLabel={panel.mode === 'new' ? 'Ajouter à mon carnet' : 'Enregistrer'}
              onSubmit={save}
              onCancel={() => (panel.mode === 'edit' ? setPanel({ mode: 'view', id: panel.id }) : setPanel(null))}
            />
          )}
        </ClientPanel>
      )}
    </section>
  )
}

function ClientPanel({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <>
      <div style={s.backdrop} onClick={onClose} aria-hidden />
      <aside role="dialog" aria-modal="true" aria-label={title} className="crm-panel" style={s.panel}>
        <div style={s.panelHead}>
          <h2 style={s.panelTitle}>{title}</h2>
          <button type="button" data-apercu-ok onClick={onClose} style={s.close} aria-label="Fermer"><X size={16} weight="bold" /></button>
        </div>
        <div style={{ padding: '18px 20px 28px' }}>{children}</div>
      </aside>
    </>
  )
}

function ClientView({ c, quoteBase, onEdit, onDelete, onStatut }: {
  c: ProClient
  quoteBase?: string
  onEdit: () => void
  onDelete: () => void
  onStatut: (statut: string) => void
}) {
  const m = metaOf(c.statut)
  const rows: Array<[React.ReactNode, string, string | null, string | null]> = [
    [<Phone key="p" size={17} />, 'Téléphone', c.telephone, c.telephone ? telHref(c.telephone) : null],
    [<Envelope key="e" size={17} />, 'E-mail', c.email, c.email ? `mailto:${c.email}` : null],
    [<MapPin key="v" size={17} />, 'Ville', c.ville, null],
    [<House key="l" size={17} />, 'Logement concerné', c.logement, null],
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ ...s.avatar, width: 56, height: 56, fontSize: 22, color: m.color, background: m.bg }}>{initials(c.nom)}</span>
        <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Dans ton carnet depuis le {new Date(c.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })}</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={s.sec}>Statut</span>
        <div style={s.statutGroup} role="group" aria-label="Statut">
          {STATUT_ORDER.map(st => {
            const mm = STATUT_META[st]
            const on = c.statut === st
            return (
              <button type="button" key={st} onClick={() => onStatut(st)} aria-pressed={on}
                style={{ ...s.statutBtn, ...(on ? { color: mm.color, background: mm.bg, border: `1px solid ${mm.border}`, fontWeight: 700 } : null) }}>
                {mm.label}
              </button>
            )
          })}
        </div>
      </div>

      <div style={s.box}>
        {rows.map(([icon, label, value, href], i) => (
          <div key={label} style={{ ...s.boxRow, ...(i ? { borderTop: '1px solid var(--border)' } : null) }}>
            <span style={{ color: 'var(--text-3)', flexShrink: 0, display: 'flex' }}>{icon}</span>
            <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
              <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{label}</span>
              {value
                ? href ? <a href={href} style={{ fontSize: 15, color: 'var(--accent-text)', fontWeight: 600, textDecoration: 'none', overflowWrap: 'anywhere' }}>{value}</a>
                  : <span style={{ fontSize: 15, color: 'var(--text)', overflowWrap: 'anywhere' }}>{value}</span>
                : <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>Non renseigné</span>}
            </span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={s.sec}><NotePencil size={12} weight="bold" style={{ verticalAlign: -2, marginRight: 4 }} />Notes</span>
        <p style={{ ...s.box, padding: '12px 14px', margin: 0, fontSize: 14, lineHeight: 1.55, color: c.notes ? 'var(--text)' : 'var(--text-muted)', whiteSpace: 'pre-wrap' }}>
          {c.notes || 'Aucune note pour l’instant.'}
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" onClick={onEdit} className="btn-primary"><PencilSimple size={15} weight="bold" /> Modifier</button>
        {quoteBase && (
          <Link prefetch={false} href={`${quoteBase}/nouveau?client=${c.id}`} style={s.ghostBtn}><Receipt size={15} weight="bold" /> Faire un devis</Link>
        )}
        <button type="button" onClick={onDelete} style={s.deleteBtn}><Trash size={14} weight="bold" /> Supprimer</button>
      </div>
    </div>
  )
}

function ClientForm({ form, setForm, error, pending, metier, submitLabel, onSubmit, onCancel }: {
  form: ProClientInput
  setForm: React.Dispatch<React.SetStateAction<ProClientInput>>
  error: string
  pending: boolean
  metier: string
  submitLabel: string
  onSubmit: (e?: React.FormEvent) => void
  onCancel: () => void
}) {
  const set = (k: keyof ProClientInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  return (
    <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={s.field}>
        <label style={s.label} htmlFor="crm-nom">Nom / société *</label>
        <input id="crm-nom" className="input-field" style={s.input} value={form.nom} onChange={set('nom')} placeholder="Marie Dupont" autoFocus />
      </div>
      <div style={s.formGrid}>
        <div style={s.field}>
          <label style={s.label} htmlFor="crm-tel">Téléphone</label>
          <input id="crm-tel" className="input-field" style={s.input} type="tel" value={form.telephone} onChange={set('telephone')} placeholder="+33 6 12 34 56 78" />
        </div>
        <div style={s.field}>
          <label style={s.label} htmlFor="crm-mail">E-mail</label>
          <input id="crm-mail" className="input-field" style={s.input} type="email" value={form.email} onChange={set('email')} placeholder="marie@email.com" />
        </div>
        <div style={s.field}>
          <label style={s.label} htmlFor="crm-ville">Ville</label>
          <input id="crm-ville" className="input-field" style={s.input} value={form.ville} onChange={set('ville')} placeholder="Lyon" />
        </div>
        <div style={s.field}>
          <label style={s.label} htmlFor="crm-log">Logement concerné</label>
          <input id="crm-log" className="input-field" style={s.input} value={form.logement} onChange={set('logement')} placeholder="T2 Croix-Rousse, Villa du Port…" />
        </div>
      </div>
      <div style={s.field}>
        <span style={s.label}>Statut</span>
        <div style={s.statutGroup} role="group" aria-label="Statut">
          {STATUT_ORDER.map(st => {
            const m = STATUT_META[st]
            const active = form.statut === st
            return (
              <button type="button" key={st} onClick={() => setForm(f => ({ ...f, statut: st }))} aria-pressed={active}
                style={{ ...s.statutBtn, ...(active ? { color: m.color, background: m.bg, border: `1px solid ${m.border}`, fontWeight: 700 } : null) }}>
                {m.label}
              </button>
            )
          })}
        </div>
      </div>
      <div style={s.field}>
        <label style={s.label} htmlFor="crm-notes">Notes (préférences, historique, tarifs convenus…)</label>
        <textarea id="crm-notes" className="input-field" style={{ ...s.input, resize: 'vertical' }} rows={4} value={form.notes} onChange={set('notes')}
          placeholder={metier === 'équipe' ? 'Ex : ménage chaque samedi, linge fourni…' : metier === 'pro' ? 'Ex : chauffe-eau à vérifier, boîte à clés à l’entrée…' : 'Ex : shooting prévu en septembre, préfère la lumière du matin…'} />
      </div>
      {error && <p role="alert" style={s.error}>{error}</p>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="submit" className="btn-primary" disabled={pending}>{pending ? 'Enregistrement…' : submitLabel}</button>
        <button type="button" onClick={onCancel} style={s.ghostBtn}>Annuler</button>
      </div>
    </form>
  )
}

const CSS = `
.crm-grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); }
.crm-card { transition: transform .18s ease, box-shadow .18s ease; }
.crm-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.crm-panel { animation: crmIn .22s ease; }
@keyframes crmIn { from { transform: translateX(20px); opacity: 0 } to { transform: none; opacity: 1 } }
@media (max-width: 640px) {
  .crm-panel { width: 100% !important; border-left: none !important; }
}
@media (max-width: 360px) { .crm-l { display: none; } }
@media (prefers-reduced-motion: reduce) { .crm-card, .crm-panel { transition: none; animation: none; } }
`

const s: Record<string, React.CSSProperties> = {
  asideTitle: { fontFamily: 'var(--font-fraunces), serif', fontSize: 18, color: 'var(--text)', marginBottom: 2 },
  asideRow: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-2)' },
  toolbar: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  search: { display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', height: 40, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)', flex: '1 1 220px', maxWidth: 380, minWidth: 0 },
  searchInput: { flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', color: 'var(--text)', fontSize: 14, fontFamily: 'inherit' },
  clear: { border: 'none', background: 'transparent', color: 'var(--text-3)', cursor: 'pointer', display: 'flex', padding: 2 },
  chips: { display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none', maxWidth: '100%' },
  chip: { flexShrink: 0, padding: '8px 13px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-2)', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  chipOn: { border: '1px solid var(--accent-border)', background: 'var(--accent-bg-2)', color: 'var(--accent-text)' },
  card: { display: 'flex', flexDirection: 'column', borderRadius: 18, overflow: 'hidden', background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)', minWidth: 0 },
  cardMain: { display: 'flex', flexDirection: 'column', gap: 10, flex: 1, padding: '16px 16px 14px', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', color: 'var(--text)', minWidth: 0 },
  avatar: { width: 46, height: 46, borderRadius: 14, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-fraunces), serif', fontSize: 18, fontWeight: 500 },
  name: { fontSize: 16, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  pill: { alignSelf: 'flex-start', padding: '2px 9px', borderRadius: 999, fontSize: 11.5, fontWeight: 700 },
  meta: { display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: 13, color: 'var(--text-2)' },
  metaItem: { display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0, overflowWrap: 'anywhere' },
  notes: { fontSize: 13, color: 'var(--text-3)', lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere' },
  acts: { display: 'flex', borderTop: '1px solid var(--border)' },
  act: { flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '11px 6px', fontSize: 13, fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none', minWidth: 0, whiteSpace: 'nowrap' },
  actOff: { color: 'var(--text-muted)', cursor: 'default' },
  backdrop: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 97 },
  panel: { position: 'fixed', top: 0, right: 0, bottom: 0, width: 'min(460px, 100%)', background: 'var(--bg)', borderLeft: '1px solid var(--border)', zIndex: 98, overflowY: 'auto', boxShadow: 'var(--shadow-md)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' },
  panelHead: { position: 'sticky', top: 0, zIndex: 1, display: 'flex', alignItems: 'center', gap: 12, padding: 'calc(16px + env(safe-area-inset-top, 0px)) 20px 14px', background: 'var(--bg)', borderBottom: '1px solid var(--border)' },
  panelTitle: { flex: 1, minWidth: 0, margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 24, lineHeight: 1.15, overflowWrap: 'anywhere' },
  close: { width: 36, height: 36, borderRadius: 999, flexShrink: 0, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  sec: { fontSize: 11.5, fontWeight: 700, letterSpacing: 0.8, textTransform: 'uppercase', color: 'var(--text-3)' },
  box: { display: 'flex', flexDirection: 'column', borderRadius: 14, border: '1px solid var(--border)', background: 'var(--surface)' },
  boxRow: { display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', minWidth: 0 },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: 12 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 12.5, fontWeight: 600, color: 'var(--text-2)' },
  input: { width: '100%', padding: '11px 12px', borderRadius: 10, background: 'var(--bg-2)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: 15, fontFamily: 'inherit', boxSizing: 'border-box' },
  statutGroup: { display: 'inline-flex', flexWrap: 'wrap', gap: 4, padding: 4, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, alignSelf: 'flex-start' },
  statutBtn: { padding: '8px 13px', borderRadius: 9, background: 'transparent', border: '1px solid transparent', color: 'var(--text-3)', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' },
  error: { fontSize: 13, color: 'var(--danger)', margin: 0 },
  empty: { padding: '40px 24px', textAlign: 'center', background: 'var(--surface)', border: '1px dashed var(--border-2)', borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 14.5, fontWeight: 600, color: 'var(--text-2)' },
  emptyDesc: { fontSize: 13, color: 'var(--text-3)', lineHeight: 1.65, maxWidth: 460 },
  ghostBtn: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 14px', borderRadius: 10, border: '1px solid var(--accent-border)', background: 'transparent', color: 'var(--accent-text)', fontSize: 14, fontWeight: 600, textDecoration: 'none', cursor: 'pointer', fontFamily: 'inherit' },
  deleteBtn: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 14px', borderRadius: 10, background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', marginLeft: 'auto' },
}
