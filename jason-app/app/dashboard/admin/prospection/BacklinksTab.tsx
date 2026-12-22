'use client'

// Onglet « Liens » d'Admin → Prospection (22/12/2026, Jason : « une prospection
// supplémentaire pour gagner des backlinks ») : sites qui pourraient faire un
// lien vers guidhote.fr (table backlink_cibles), triés par autorité Ahrefs.
// Tout est automatique (Jason, 22/12 : « tu automatises à 100 % ») : adresse
// cherchée sur le site, 2 sites contactés par jour d'envoi, relance à 7 jours,
// suivi des réponses (lib/outreach/liens-auto.ts). Ici : voir et corriger.

import { useMemo, useState } from 'react'
import { CaretDown, CaretRight, ArrowSquareOut, Plus, MagnifyingGlass, Robot } from '@phosphor-icons/react/dist/ssr'
import { CATEGORIES, LIEN_STATUT_LABEL, LIENS_PAR_JOUR } from '@/lib/outreach/liens'
import { rechercheGmail } from '@/lib/outreach/relance'
import { addBacklink, saveBacklink } from './actions'
import type { BacklinkRow, ContactRow } from './shared'

type Statut = BacklinkRow['statut']
const STATUTS = Object.keys(LIEN_STATUT_LABEL) as Statut[]
const COLOR: Record<Statut, string> = { a_contacter: 'var(--text-2)', contacte: 'var(--ton-ambre-fonce)', a_repondu: 'var(--ton-ambre-fonce)', lien_obtenu: 'var(--accent-text)', refuse: 'var(--text-3)', sans_reponse: 'var(--text-3)', ecarte: 'var(--text-3)' }

export default function BacklinksTab({ rows, contacts = [] }: { rows: BacklinkRow[] | null; contacts?: ContactRow[] }) {
  const contactById = useMemo(() => new Map(contacts.map(c => [c.id, c])), [contacts])
  const [list, setList] = useState<BacklinkRow[]>(rows ?? [])
  const [filtre, setFiltre] = useState<Statut | 'tous'>('tous')
  const [open, setOpen] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  const counts = useMemo(() => {
    const m = new Map<Statut, number>()
    for (const r of list) m.set(r.statut, (m.get(r.statut) ?? 0) + 1)
    return m
  }, [list])
  const shown = list.filter(r => filtre === 'tous' ? r.statut !== 'ecarte' : r.statut === filtre)

  if (rows === null) {
    return <section className="jm-block"><p style={s.p}>La liste des sites n&apos;est pas encore prête (migration 221 à appliquer).</p></section>
  }

  function patch(id: string, p: Partial<BacklinkRow>) { setList(l => l.map(r => r.id === id ? { ...r, ...p } : r)) }

  return (
    <>
      <section className="jm-block" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={s.headRow}>
          <h2 style={s.title}>Obtenir des liens vers guidhote.fr</h2>
          <span style={s.small}>autorité Ahrefs de guidhote.fr : 0 (relevé du 19/12)</span>
        </div>
        <p style={s.p}>Des sites du même univers (médias, logiciels pour hôtes, offices de tourisme, associations) qui pourraient citer tes guides. Tu n&apos;as rien à faire : je cherche l&apos;adresse publiée sur chaque site, j&apos;écris à {LIENS_PAR_JOUR} sites par jour d&apos;envoi depuis ta boîte de prospection, avec une seule relance 7 jours plus tard, puis je m&apos;arrête. Une demande utile par site, jamais d&apos;achat ni d&apos;échange de liens.</p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 12, background: 'var(--accent-bg)', color: 'var(--accent-text)', fontSize: 13, lineHeight: 1.5 }}>
          <Robot size={16} weight="bold" style={{ flex: '0 0 auto', marginTop: 2 }} />
          <span>Les réponses arrivent dans ta boîte et s&apos;affichent ici, sur la ligne du site. Les sites sans adresse e-mail publiée (formulaire seulement) passent en « Écarté ».</span>
        </div>
        <div className="jm-strip">
          <div><small style={s.k}>Sites repérés</small><b style={s.big}>{list.filter(r => r.statut !== 'ecarte').length}</b></div>
          <div><small style={s.k}>Contactés</small><b style={s.big}>{(counts.get('contacte') ?? 0) + (counts.get('a_repondu') ?? 0) + (counts.get('sans_reponse') ?? 0) + (counts.get('refuse') ?? 0) + (counts.get('lien_obtenu') ?? 0)}</b></div>
          <div><small style={s.k}>Ont répondu</small><b style={s.big}>{counts.get('a_repondu') ?? 0}</b></div>
          <div><small style={s.k}>Liens obtenus</small><b style={{ ...s.big, color: 'var(--accent-text)' }}>{counts.get('lien_obtenu') ?? 0}</b></div>
        </div>
      </section>

      <section className="jm-block" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ ...s.headRow, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(['tous', ...STATUTS] as const).map(k => (
              <button key={k} type="button" onClick={() => setFiltre(k)} style={{ ...s.chip, ...(filtre === k ? s.chipOn : {}) }}>
                {k === 'tous' ? 'Tous' : LIEN_STATUT_LABEL[k]} · {k === 'tous' ? list.filter(r => r.statut !== 'ecarte').length : counts.get(k) ?? 0}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setAdding(a => !a)} style={s.ghost}><Plus size={13} weight="bold" /> Ajouter un site</button>
        </div>
        {adding && <AddForm onAdded={r => { setList(l => [r, ...l]); setAdding(false) }} />}
        {!shown.length && <p style={s.p}>Aucun site ici.</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {shown.map(r => <Row key={r.id} r={r} contact={r.outreach_contact_id ? contactById.get(r.outreach_contact_id) : undefined} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} onPatch={p => patch(r.id, p)} />)}
        </div>
      </section>
    </>
  )
}

function Row({ r, contact, open, onToggle, onPatch }: { r: BacklinkRow; contact?: ContactRow; open: boolean; onToggle: () => void; onPatch: (p: Partial<BacklinkRow>) => void }) {
  const [notes, setNotes] = useState(r.notes ?? '')
  const [lien, setLien] = useState(r.lien_url ?? '')
  const [err, setErr] = useState<string | null>(null)

  async function setStatut(statut: Statut) {
    const prev = r.statut
    onPatch({ statut })
    const res = await saveBacklink({ id: r.id, statut })
    if (!res.ok) { onPatch({ statut: prev }); setErr(res.error) }
  }
  async function saveNotes() {
    const res = await saveBacklink({ id: r.id, notes, lien_url: lien })
    if (!res.ok) setErr(res.error)
    else { setErr(null); onPatch({ notes, lien_url: lien }) }
  }

  return (
    <div style={{ borderRadius: 12, background: 'var(--tile-bg)', minWidth: 0 }}>
      <button type="button" onClick={onToggle} aria-expanded={open} style={s.rowHead}>
        {open ? <CaretDown size={13} weight="bold" /> : <CaretRight size={13} weight="bold" />}
        <span style={{ flex: '1 1 auto', minWidth: 0, textAlign: 'left' }}>
          <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>{r.nom}</strong>
          <span style={{ fontSize: 12, color: 'var(--text-3)' }}> · {r.domaine} · {CATEGORIES[r.categorie] ?? r.categorie}</span>
        </span>
        {r.dr !== null && <span style={s.dr} title="Autorité Ahrefs (0 à 100)">{r.dr}</span>}
        <span style={{ ...s.pill, color: COLOR[r.statut] }}>{LIEN_STATUT_LABEL[r.statut]}</span>
      </button>
      {open && (
        <div className="bl-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
            {r.angle && <div><div style={s.lab}>Pourquoi ce site</div><p style={s.p}>{r.angle}</p></div>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" style={s.ghost}><ArrowSquareOut size={13} weight="bold" /> Page visée</a>}
              {r.contact_url && <a href={r.contact_url} target="_blank" rel="noopener noreferrer" style={s.ghost}><ArrowSquareOut size={13} weight="bold" /> Page contact</a>}
            </div>
            <div>
              <div style={s.lab}>Où en est-on</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {STATUTS.map(k => <button key={k} type="button" onClick={() => setStatut(k)} style={{ ...s.chip, ...(r.statut === k ? s.chipOn : {}) }}>{LIEN_STATUT_LABEL[k]}</button>)}
              </div>
              {r.contacte_le && <p style={{ ...s.small, marginTop: 6 }}>Contacté le {new Date(`${r.contacte_le}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}</p>}
            </div>
            <label style={s.lab}>Notes<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} style={s.area} /></label>
            <label style={s.lab}>Adresse de la page qui fait le lien<input value={lien} onChange={e => setLien(e.target.value)} placeholder="https://…" style={s.input} /></label>
            <button type="button" onClick={saveNotes} style={{ ...s.ghost, alignSelf: 'flex-start' }}>Enregistrer</button>
            {err && <p style={{ ...s.p, color: 'var(--danger)' }}>{err}</p>}
          </div>
          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div style={s.lab}>Ce qui est parti</div>
              <p style={s.p}>
                {r.email ? <>Adresse trouvée : <strong style={{ color: 'var(--text)' }}>{r.email}</strong>. </> : r.statut === 'a_contacter' ? 'Adresse pas encore cherchée sur le site. ' : ''}
                {r.contacte_le ? <>Premier e-mail le {new Date(`${r.contacte_le}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}, relance automatique 7 jours plus tard si pas de réponse.</> : r.statut === 'a_contacter' && r.email ? `En file : ${LIENS_PAR_JOUR} sites contactés par jour d’envoi, les mieux notés d’abord.` : ''}
              </p>
            </div>
            {contact?.reply_excerpt && <div><div style={s.lab}>Sa réponse</div><pre style={s.pre}>{contact.reply_excerpt}</pre></div>}
            {r.email && r.statut !== 'a_contacter' && <a href={rechercheGmail(r.email)} target="_blank" rel="noopener noreferrer" style={{ ...s.ghost, alignSelf: 'flex-start' }}><MagnifyingGlass size={13} weight="bold" /> Voir l&apos;échange</a>}
          </div>
        </div>
      )}
      <style>{'.bl-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:16px;padding:4px 14px 14px}@media (max-width:900px){.bl-body{grid-template-columns:minmax(0,1fr)}}'}</style>
    </div>
  )
}

function AddForm({ onAdded }: { onAdded: (r: BacklinkRow) => void }) {
  const [f, setF] = useState({ nom: '', domaine: '', url: '', email: '', angle: '', categorie: 'blog_lcd' })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function submit() {
    setBusy(true); setErr(null)
    const res = await addBacklink(f)
    setBusy(false)
    if (!res.ok) return setErr(res.error)
    const domaine = f.domaine.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '')
    onAdded({ id: res.data!.id, nom: f.nom || domaine, domaine, url: f.url || null, categorie: f.categorie, angle: f.angle || null, email: f.email || null, contact_url: null, dr: null, statut: 'a_contacter', lien_url: null, notes: null, contacte_le: null, relance_le: null })
  }
  const field = (k: keyof typeof f, label: string, ph = '') => (
    <label style={s.lab}>{label}<input value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} placeholder={ph} style={s.input} /></label>
  )
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 10, padding: 14, borderRadius: 12, background: 'var(--tile-bg)' }}>
      {field('nom', 'Nom', 'ex. Blog de Marie')}
      {field('domaine', 'Domaine', 'exemple.fr')}
      {field('url', 'Page visée', 'https://…')}
      {field('email', 'E-mail publié (facultatif)')}
      <label style={s.lab}>Type<select value={f.categorie} onChange={e => setF({ ...f, categorie: e.target.value })} style={s.input}>{Object.entries(CATEGORIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      {field('angle', 'Idée de proposition')}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
        <button type="button" disabled={busy} onClick={submit} style={s.btn}>{busy ? 'Ajout…' : 'Ajouter'}</button>
        {err && <span style={{ fontSize: 12.5, color: 'var(--danger)' }}>{err}</span>}
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  headRow: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)' },
  small: { fontSize: 12, color: 'var(--text-3)', margin: 0 },
  p: { margin: 0, fontSize: 13, lineHeight: 1.55, color: 'var(--text-2)' },
  k: { fontSize: 12, fontWeight: 600, color: 'var(--text-3)' },
  big: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 28, lineHeight: 1.1, color: 'var(--text)' },
  lab: { display: 'flex', flexDirection: 'column', gap: 5, fontSize: 11.5, fontWeight: 800, letterSpacing: 0.4, textTransform: 'uppercase', color: 'var(--text-3)', minWidth: 0 },
  chip: { font: 'inherit', padding: '5px 11px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--panel-bg)', fontSize: 12.5, fontWeight: 700, color: 'var(--text-2)', cursor: 'pointer', textTransform: 'none', letterSpacing: 0 },
  chipOn: { border: '1px solid var(--accent-text)', background: 'var(--accent-bg)', color: 'var(--accent-text)' },
  rowHead: { font: 'inherit', display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '10px 14px', border: 0, background: 'transparent', cursor: 'pointer', color: 'var(--text-2)' },
  dr: { fontSize: 12, fontWeight: 800, padding: '2px 8px', borderRadius: 8, background: 'var(--panel-bg)', color: 'var(--text)' },
  pill: { fontSize: 11.5, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'var(--panel-bg)', whiteSpace: 'nowrap' },
  pre: { margin: 0, padding: '10px 12px', borderRadius: 10, background: 'var(--panel-bg)', fontFamily: 'inherit', fontSize: 12.5, lineHeight: 1.5, color: 'var(--text)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 240, overflowY: 'auto' },
  area: { font: 'inherit', width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontSize: 13, lineHeight: 1.55, resize: 'vertical', textTransform: 'none', letterSpacing: 0, fontWeight: 400 },
  input: { font: 'inherit', padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontSize: 13, minWidth: 0, textTransform: 'none', letterSpacing: 0, fontWeight: 400 },
  btn: { font: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 999, border: 0, background: 'var(--accent-text)', color: 'var(--bg)', fontSize: 13, fontWeight: 700, textDecoration: 'none', cursor: 'pointer' },
  ghost: { font: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontSize: 12.5, fontWeight: 600, textDecoration: 'none', cursor: 'pointer' },
}
