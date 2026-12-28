'use client'

// Formulaire d'ajout ou de modification dans le panneau du Calendrier :
// réservation, ménage, rendez-vous ou tâche. Refait le 25/12/2026 (maquette
// validée par Jason) : le titre change le type, les dates se touchent sur un
// mois, chaque information tient sur une ligne, un seul bouton.
import { useRef, useState } from 'react'
import Link from 'next/link'
import { Bed, Broom, CaretDown, CaretLeft, CaretRight, Check, Clock, CurrencyEur, House, ListChecks, Moon, NotePencil, PencilSimple, User, X } from '@phosphor-icons/react/dist/ssr'
import { TimePickerInput } from '@/components/ui/CalendarInput'
import { diffDays, shiftDay } from '@/lib/calendar/stays'
import { monthDays } from '@/lib/calendar/saisie'
import { plat } from '@/lib/logements/liste'
import { DAYS_FR, MONTHS_FR } from './calendrier-shared'
import type { LogementOption, VoyageurOption } from './page'

export type FormCat = 'sejour' | 'menage' | 'rdv' | 'tache' | 'note'
export interface FormValues {
  cat: FormCat
  start: string
  end: string
  title: string
  t0: string
  t1: string
  desc: string
  voyageurId: string
  /** Nom écrit à la main : le voyageur est créé avec la réservation */
  nouveau: string
  logementId: string
  montant: string
}
/** Ce qui vient d'être ajouté, pour l'écran de confirmation */
export interface Added { kind: 'sejour' | 'event'; id: string; titre: string; lieu: string; start: string; end: string; qui: string; contrat: string | null; taxe?: string | null }

const CATS = [
  { k: 'sejour', l: 'Réservation', Icon: Bed, ph: '' },
  { k: 'menage', l: 'Ménage', Icon: Broom, ph: 'Ménage' },
  { k: 'rdv', l: 'Rendez-vous', Icon: Clock, ph: 'Plombier, remise des clés' },
  { k: 'tache', l: 'Tâche', Icon: ListChecks, ph: 'Changer les piles de la serrure' },
] as const
const NOTE = { k: 'note', l: 'Note', Icon: NotePencil, ph: 'Ta note' } as const
/** Au-delà, une recherche s'ajoute au-dessus de la liste */
const LISTE = 6
const utc = (d: string) => new Date(d + 'T12:00:00Z')
const court = (d: string) => utc(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const long = (d: string) => utc(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const jour = (d: string) => utc(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

function Mois({ start, end, taken, onPick }: { start: string; end: string; taken: (d: string) => boolean; onPick: (d: string) => void }) {
  const [at, setAt] = useState({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 })
  const go = (n: number) => { const d = new Date(Date.UTC(at.y, at.m + n, 1)); setAt({ y: d.getUTCFullYear(), m: d.getUTCMonth() }) }
  return (
    <div>
      <div className="jf-mh">
        <button type="button" className="jc-rb" onClick={() => go(-1)} aria-label="Mois précédent"><CaretLeft size={16} weight="bold" /></button>
        <span aria-live="polite">{MONTHS_FR[at.m]} {at.y}</span>
        <button type="button" className="jc-rb" onClick={() => go(1)} aria-label="Mois suivant"><CaretRight size={16} weight="bold" /></button>
      </div>
      <div className="jf-g">
        {DAYS_FR.map(d => <i key={d} aria-hidden>{d.slice(0, 1)}</i>)}
        {monthDays(at.y, at.m).map((d, i) => d ? (
          <button key={d} type="button" onClick={() => onPick(d)} aria-pressed={d === start || d === end} aria-label={`${jour(d)}${taken(d) ? ', déjà réservé' : ''}`}
            className={`jf-d${d === start ? ' a' : ''}${d === end ? ' z' : ''}${d > start && d < end ? ' in' : ''}${taken(d) ? ' off' : ''}`}>{Number(d.slice(8))}</button>
        ) : <span key={`v${i}`} />)}
      </div>
    </div>
  )
}

export default function EventForm({ initial, editing, isRange, multi, logements, voyageurs, pending, error, takenAt, prisPar, onSubmit, onClose }: {
  initial: Partial<FormValues> & { start: string; cat: FormCat }
  editing: boolean
  /** Dates choisies en glissant : on ne les ajuste plus au type */
  isRange: boolean
  /** Plusieurs logements : ménage, RDV et tâche demandent aussi lequel */
  multi: boolean
  logements: LogementOption[]
  voyageurs: VoyageurOption[]
  pending: boolean
  error: string | null
  /** Déjà réservé à ces dates ? null = on ne sait pas (logement hors de la sélection du menu) */
  takenAt: (nom: string, start: string, end: string) => boolean | null
  /** Phrase qui dit par qui et quand c'est pris */
  prisPar: (nom: string, start: string, end: string) => string | null
  onSubmit: (v: FormValues) => void
  onClose: () => void
}) {
  const [f, setF] = useState<FormValues>(() => ({
    title: '', t0: '', t1: '', desc: '', voyageurId: '', nouveau: '', montant: '',
    logementId: logements.length === 1 ? logements[0].id : '',
    ...initial,
    end: initial.end ?? (initial.cat === 'sejour' ? shiftDay(initial.start, 1) : initial.start),
  }))
  const set = (p: Partial<FormValues>) => setF(v => ({ ...v, ...p }))
  const stay = f.cat === 'sejour'
  const besoinLieu = stay || (f.cat === 'menage' && multi && !editing)
  /** Rendez-vous ou tâche sur plusieurs jours */
  const [span, setSpan] = useState(f.end > f.start)
  const [open, setOpen] = useState<'' | 'mois' | 'lieu' | 'qui'>(besoinLieu && !f.logementId ? 'lieu' : '')
  const [side, setSide] = useState<'a' | 'z'>('a')
  const [kinds, setKinds] = useState(false)
  const [q, setQ] = useState('')
  const titre = useRef<HTMLInputElement>(null)

  const cat = CATS.find(c => c.k === f.cat) ?? NOTE
  const lieu = logements.find(l => l.id === f.logementId)
  const noLogement = stay && logements.length === 0
  const deux = stay || span
  const nuits = diffDays(f.start, f.end)
  // Un ménage relié à un logement porte son nom : pas de titre à écrire
  const avecTitre = !stay && !(f.cat === 'menage' && multi && (lieu || !editing))
  const pris = stay && !!lieu && takenAt(lieu.nom, f.start, f.end) === true
  const manque = besoinLieu && !lieu ? 'lieu' : avecTitre && f.cat !== 'menage' && !f.title.trim() ? 'titre' : null
  const texte = pending ? 'Enregistrement…'
    : manque === 'lieu' ? 'Choisis un logement'
    : manque === 'titre' ? (f.cat === 'rdv' ? 'Écris le rendez-vous' : f.cat === 'tache' ? 'Écris la tâche' : 'Écris la note')
    : pris ? 'Dates déjà prises'
    : editing ? 'Enregistrer'
    : stay ? `Ajouter ${pl(nuits, 'nuit')}` : `Ajouter ${span ? 'du' : 'au'} ${long(f.start)}${span ? ` au ${long(f.end)}` : ''}`
  const prix = Number(f.montant.replace(',', '.'))
  const nom = voyageurs.find(v => v.id === f.voyageurId)?.label ?? f.nouveau

  const toggle = (k: 'lieu' | 'qui') => { setQ(''); setOpen(o => (o === k ? '' : k)) }
  const suite = () => setOpen(besoinLieu && !f.logementId ? 'lieu' : '')
  function changeCat(k: FormCat) {
    const s = k === 'sejour'
    set({ cat: k, end: s ? (f.end > f.start ? f.end : shiftDay(f.start, 1)) : isRange ? f.end : f.start })
    setSpan(!s && isRange && f.end > f.start)
    setKinds(false); setSide('a')
    setOpen((s || (k === 'menage' && multi)) && !f.logementId ? 'lieu' : '')
  }
  function pick(d: string) {
    if (!deux) { set({ start: d, end: d }); suite(); return }
    if (side === 'a' || d < f.start || (stay && d === f.start)) {
      set({ start: d, end: f.end > d ? f.end : stay ? shiftDay(d, 1) : d })
      setSide('z')
    } else { set({ end: d }); suite() }
  }
  function send(e: React.FormEvent) {
    e.preventDefault()
    if (pending || noLogement) return
    if (manque === 'lieu') { setQ(''); setOpen('lieu'); return }
    if (manque === 'titre') { titre.current?.focus(); return }
    if (pris) { setSide('a'); setOpen('mois'); return }
    onSubmit({ ...f, title: f.title.trim() || (f.cat === 'menage' ? 'Ménage' : '') })
  }

  const etat = (l: LogementOption) => (stay ? takenAt(l.nom, f.start, f.end) : null)
  const lieux = logements.filter(l => !q || plat(l.nom).includes(plat(q))).sort((a, b) => Number(etat(a) === true) - Number(etat(b) === true))
  const connus = voyageurs.filter(v => plat(v.label).includes(plat(q.trim()))).slice(0, LISTE)
  const exact = voyageurs.some(v => plat(v.label).trim() === plat(q.trim()))
  // Entrée dans une recherche : jamais l'envoi du formulaire
  const sansEntree = (e: React.KeyboardEvent) => { if (e.key === 'Enter') e.preventDefault() }
  const demi = (s: 'a' | 'z', label: string, d: string) => (
    <button type="button" className={open === 'mois' && side === s ? 'on' : undefined} aria-expanded={open === 'mois' && side === s}
      onClick={() => { setOpen(open === 'mois' && side === s ? '' : 'mois'); setSide(s) }}><small>{label}</small><b>{court(d)}</b></button>
  )

  return (
    <form className="jf" onSubmit={send}>
      <div className="jf-h">
        {editing ? <h3>{cat.l}</h3>
          : <button type="button" className="jf-k" aria-expanded={kinds} onClick={() => setKinds(!kinds)} title="Changer de type">{cat.l}<CaretDown size={15} weight="bold" /></button>}
        <button type="button" className="jc-rb" onClick={onClose} aria-label="Fermer"><X size={17} weight="bold" /></button>
      </div>
      <div className="jf-b">
        {kinds && (
          <div className="jf-ks" role="group" aria-label="Que veux-tu ajouter ?">
            {CATS.map(({ k, l, Icon }) => <button key={k} type="button" aria-pressed={f.cat === k} onClick={() => changeCat(k)}><span><Icon size={21} /></span>{l}</button>)}
          </div>
        )}
        {noLogement ? (
          <div className="jc-warn">
            Pour ajouter une réservation, il te faut d&apos;abord un logement.
            <div style={{ marginTop: 10 }}><Link prefetch={false} href="/dashboard/logements?new=1" className="jc-cta g">Ajouter un logement</Link></div>
          </div>
        ) : <>
          {avecTitre && <label className="jf-r" style={{ marginBottom: 12 }}><PencilSimple size={20} /><input ref={titre} value={f.title} placeholder={cat.ph} aria-label="Titre" onChange={e => set({ title: e.target.value })} /></label>}

          <div className={`jf-dt${deux ? '' : ' un'}`}>
            {deux ? <>
              {demi('a', stay ? 'Arrivée' : 'Début', f.start)}
              <em>{stay ? <><Moon size={13} weight="bold" />{pl(nuits, 'nuit')}</> : pl(nuits + 1, 'jour')}</em>
              {demi('z', stay ? 'Départ' : 'Fin', f.end)}
            </> : (
              <button type="button" className={open === 'mois' ? 'on' : undefined} aria-expanded={open === 'mois'} onClick={() => { setSide('a'); setOpen(open === 'mois' ? '' : 'mois') }}><small>Jour</small><b>{jour(f.start)}</b></button>
            )}
          </div>
          {open === 'mois' && (
            <div className="jf-m">
              <Mois start={f.start} end={f.end} onPick={pick} taken={d => stay && !!lieu && takenAt(lieu.nom, d, shiftDay(d, 1)) === true} />
              <p>
                <span role="status">{!deux ? 'Touche le jour.' : side === 'a' ? `Touche le jour ${stay ? "d'arrivée" : 'de début'}.` : `Touche le jour de ${stay ? 'départ' : 'fin'}.`}</span>
                {!stay && <button type="button" className="jc-lnk" onClick={() => { if (span) set({ end: f.start }); setSpan(!span); setSide(span ? 'a' : 'z') }}>{span ? 'Un seul jour' : 'Plusieurs jours'}</button>}
              </p>
            </div>
          )}
          {pris && <p className="jf-w" role="status">{prisPar(lieu!.nom, f.start, f.end)}</p>}

          {(multi || (stay && !lieu)) && logements.length > 0 && <>
            <button type="button" className="jf-r" aria-expanded={open === 'lieu'} onClick={() => toggle('lieu')}>
              <House size={20} /><span><small>Logement{besoinLieu ? '' : ', facultatif'}</small><span className={`jf-v${lieu ? '' : ' no'}`}>{lieu?.nom ?? (besoinLieu ? 'Lequel ?' : 'Aucun en particulier')}</span></span><CaretDown size={14} weight="bold" />
            </button>
            {open === 'lieu' && (
              <div className="jf-o">
                {logements.length > LISTE && <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={sansEntree} placeholder="Chercher un logement" aria-label="Chercher un logement" />}
                <div className="jf-l">
                  {!besoinLieu && lieu && <button type="button" onClick={() => { set({ logementId: '' }); setOpen('') }}>Aucun en particulier</button>}
                  {lieux.map(l => { const t = etat(l); return (
                    <button key={l.id} type="button" aria-pressed={l.id === f.logementId} className={t ? 'off' : undefined} onClick={() => { set({ logementId: l.id }); setOpen('') }}>
                      <span>{l.nom}</span>{t !== null && <small>{t ? 'déjà réservé' : 'libre'}</small>}{l.id === f.logementId && <Check size={15} weight="bold" />}
                    </button>
                  ) })}
                  {lieux.length === 0 && <p>Aucun logement à ce nom.</p>}
                </div>
              </div>
            )}
          </>}

          {stay ? <>
            <button type="button" className="jf-r" aria-expanded={open === 'qui'} onClick={() => toggle('qui')}>
              <User size={20} /><span><small>Voyageur, facultatif</small><span className={`jf-v${nom ? '' : ' no'}`}>{nom || 'Ajouter un nom'}</span></span><CaretDown size={14} weight="bold" />
            </button>
            {open === 'qui' && (
              <div className="jf-o">
                <input autoFocus value={q} onChange={e => setQ(e.target.value)} onKeyDown={sansEntree} placeholder="Chercher ou écrire un nom" aria-label="Chercher ou écrire un nom" />
                <div className="jf-l">
                  {nom && !q && <button type="button" onClick={() => { set({ voyageurId: '', nouveau: '' }); setOpen('') }}>Aucun voyageur</button>}
                  {connus.map(v => <button key={v.id} type="button" aria-pressed={v.id === f.voyageurId} onClick={() => { set({ voyageurId: v.id, nouveau: '' }); setOpen('') }}><span>{v.label}</span>{v.id === f.voyageurId && <Check size={15} weight="bold" />}</button>)}
                  {q.trim() && !exact && <button type="button" className="add" onClick={() => { set({ voyageurId: '', nouveau: q.trim().replace(/\s+/g, ' ') }); setOpen('') }}><span>Créer « {q.trim()} »</span></button>}
                </div>
              </div>
            )}
            <label className="jf-r">
              <CurrencyEur size={20} /><span><small>{prix > 0 && nuits > 0 ? `soit ${(prix / nuits).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} € par nuit` : 'Montant, facultatif'}</small><span className="jf-v">Prix du séjour</span></span>
              <input className="jf-e" inputMode="decimal" value={f.montant} placeholder="0" aria-label="Prix du séjour en euros" onChange={e => set({ montant: e.target.value.replace(/[^\d.,]/g, '') })} /><b className={f.montant ? undefined : 'no'}>€</b>
            </label>
          </> : <>
            <div className="jf-r jf-t">
              <Clock size={20} /><TimePickerInput value={f.t0} onChange={v => set({ t0: v, ...(v ? {} : { t1: '' }) })} placeholder="Heure, facultatif" style={HEURE} />
              {f.t0 && <><span className="jf-a">à</span><TimePickerInput value={f.t1} onChange={v => set({ t1: v })} placeholder="Fin" style={HEURE} /></>}
            </div>
            <label className="jf-r"><NotePencil size={20} /><textarea rows={f.desc.length > 34 || f.desc.includes('\n') ? 3 : 1} value={f.desc} placeholder="Ajouter une note" aria-label="Note" onChange={e => set({ desc: e.target.value })} /></label>
          </>}
        </>}
      </div>
      {!noLogement && (
        <div className="jf-f">
          {error && <p className="jc-err" role="alert">{error}</p>}
          <button type="submit" className={`jf-go${manque || pris ? ' wait' : ''}`} disabled={pending}>{texte}</button>
        </div>
      )}
    </form>
  )
}

const HEURE: React.CSSProperties = { border: 'none', background: 'transparent', padding: '10px 0', fontSize: 16 }

/** Confirmation après un ajout : le contrat en une touche, ou annuler */
export function AddedBody({ a, pending, error, onClose, onUndo }: { a: Added; pending: boolean; error: string | null; onClose: () => void; onUndo: () => void }) {
  return (
    <div className="jf jf-done" role="status">
      <span className="jf-ok"><Check size={28} weight="bold" /></span>
      <h3>{a.titre}</h3>
      <p>{[a.lieu, a.end > a.start ? `du ${a.start.slice(0, 7) === a.end.slice(0, 7) ? Number(a.start.slice(8)) : long(a.start)} au ${long(a.end)}` : `le ${long(a.start)}`].filter(Boolean).join(', ')}{a.qui && <><br />{a.qui}</>}</p>
      {error && <p className="jc-err" role="alert">{error}</p>}
      <button type="button" className="jf-go" onClick={onClose}>Voir mon calendrier</button>
      {a.contrat && <Link prefetch={false} className="jc-lnk" href={a.contrat}>Préparer le contrat</Link>}
      {a.taxe && <Link prefetch={false} className="jc-lnk" href={a.taxe}>En direct ? Voir la taxe de séjour à demander</Link>}
      <button type="button" className="jc-lnk non" disabled={pending} onClick={onUndo}>Annuler cet ajout</button>
    </div>
  )
}
