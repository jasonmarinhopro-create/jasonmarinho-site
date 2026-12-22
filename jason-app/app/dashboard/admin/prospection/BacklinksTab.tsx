'use client'

// Onglet « Liens » d'Admin → Prospection (22/12/2026, Jason : « une prospection
// supplémentaire pour gagner des backlinks ») : sites qui pourraient faire un
// lien vers guidhote.fr (table backlink_cibles), triés par autorité Ahrefs, avec
// un brouillon d'e-mail par site. Jason écrit lui-même depuis sa boîte : rien ne
// part d'ici. Plan et règles : docs/claude/netlinking.md.

import { useMemo, useState } from 'react'
import { CaretDown, CaretRight, EnvelopeSimple, Copy, Check, ArrowSquareOut, Plus } from '@phosphor-icons/react/dist/ssr'
import { CATEGORIES, LIEN_STATUT_LABEL, proposerMessageLien } from '@/lib/outreach/liens'
import { lienGmail } from '@/lib/outreach/relance'
import { addBacklink, saveBacklink } from './actions'
import type { BacklinkRow } from './shared'

type Statut = BacklinkRow['statut']
const STATUTS = Object.keys(LIEN_STATUT_LABEL) as Statut[]
const COLOR: Record<Statut, string> = { a_contacter: 'var(--text-2)', contacte: '#8A5A12', a_repondu: '#8A5A12', lien_obtenu: 'var(--accent-text)', refuse: 'var(--text-3)', ecarte: 'var(--text-3)' }

export default function BacklinksTab({ rows }: { rows: BacklinkRow[] | null }) {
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
        <p style={s.p}>Des sites du même univers (médias, logiciels pour hôtes, offices de tourisme, associations) qui pourraient citer tes guides. Pour chacun : une idée de proposition et un e-mail prêt, à envoyer toi-même. Une seule demande utile par site, jamais d&apos;achat ni d&apos;échange de liens.</p>
        <div className="jm-strip">
          <div><small style={s.k}>Sites repérés</small><b style={s.big}>{list.filter(r => r.statut !== 'ecarte').length}</b></div>
          <div><small style={s.k}>Contactés</small><b style={s.big}>{(counts.get('contacte') ?? 0) + (counts.get('a_repondu') ?? 0)}</b></div>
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
          {shown.map(r => <Row key={r.id} r={r} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} onPatch={p => patch(r.id, p)} />)}
        </div>
      </section>
    </>
  )
}

function Row({ r, open, onToggle, onPatch }: { r: BacklinkRow; open: boolean; onToggle: () => void; onPatch: (p: Partial<BacklinkRow>) => void }) {
  const msg = proposerMessageLien(r)
  const [texte, setTexte] = useState<string | null>(null)
  const [notes, setNotes] = useState(r.notes ?? '')
  const [lien, setLien] = useState(r.lien_url ?? '')
  const [copied, setCopied] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const body = texte ?? msg.texte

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
            {r.angle && <div><div style={s.lab}>Idée de proposition (à ajouter à ta façon)</div><p style={s.p}>{r.angle}</p></div>}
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
          <div style={{ minWidth: 0 }}>
            <div style={s.lab}>E-mail proposé</div>
            <p style={{ ...s.p, marginBottom: 6 }}>Objet : <strong style={{ color: 'var(--text)' }}>{msg.objet}</strong></p>
            <textarea value={body} onChange={e => setTexte(e.target.value)} rows={13} aria-label="Texte de l’e-mail" style={s.area} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {r.email && <a href={lienGmail(r.email, msg.objet, body)} target="_blank" rel="noopener noreferrer" style={s.btn}><EnvelopeSimple size={14} weight="fill" /> Écrire dans Gmail</a>}
              <button type="button" onClick={() => navigator.clipboard?.writeText(`${msg.objet}\n\n${body}`).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800) })} style={s.ghost}>{copied ? <Check size={13} weight="bold" /> : <Copy size={13} weight="bold" />} {copied ? 'Copié' : 'Copier'}</button>
            </div>
            {!r.email && <p style={{ ...s.small, marginTop: 6 }}>Pas d&apos;e-mail publié : copie le texte et colle-le dans leur formulaire de contact.</p>}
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
  area: { font: 'inherit', width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontSize: 13, lineHeight: 1.55, resize: 'vertical', textTransform: 'none', letterSpacing: 0, fontWeight: 400 },
  input: { font: 'inherit', padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontSize: 13, minWidth: 0, textTransform: 'none', letterSpacing: 0, fontWeight: 400 },
  btn: { font: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 999, border: 0, background: 'var(--accent-text)', color: 'var(--bg)', fontSize: 13, fontWeight: 700, textDecoration: 'none', cursor: 'pointer' },
  ghost: { font: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--panel-bg)', color: 'var(--text)', fontSize: 12.5, fontWeight: 600, textDecoration: 'none', cursor: 'pointer' },
}
