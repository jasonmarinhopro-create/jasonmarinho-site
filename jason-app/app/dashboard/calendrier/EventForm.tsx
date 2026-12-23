'use client'

// Formulaire d'ajout ou de modification dans le panneau du Calendrier :
// réservation, ménage, rendez-vous ou tâche.
import { useState } from 'react'
import Link from 'next/link'
import { CalendarInput, TimePickerInput } from '@/components/ui/CalendarInput'
import { shiftDay } from '@/lib/calendar/stays'
import SearchableCombobox from './SearchableCombobox'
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
  logementId: string
  montant: string
}
const CATS: Array<{ k: FormCat; l: string; ph: string }> = [
  { k: 'sejour', l: 'Réservation', ph: '' },
  { k: 'menage', l: 'Ménage', ph: 'Ménage du studio' },
  { k: 'rdv', l: 'RDV', ph: 'Plombier, remise des clés' },
  { k: 'tache', l: 'Tâche', ph: 'Changer les piles de la serrure' },
]

export default function EventForm({ initial, editing, isRange, multi, logements, voyageurs, pending, error, onSubmit, onCancel, onFull }: {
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
  onSubmit: (v: FormValues) => void
  onCancel: () => void
  onFull: (v: FormValues) => void
}) {
  const [f, setF] = useState<FormValues>({
    title: '', t0: '', t1: '', desc: '', voyageurId: '', montant: '',
    logementId: logements.length === 1 ? logements[0].id : '',
    ...initial,
    end: initial.end ?? (initial.cat === 'sejour' ? shiftDay(initial.start, 1) : initial.start),
  })
  const [touched, setTouched] = useState(isRange || editing)
  const set = (p: Partial<FormValues>) => setF(v => ({ ...v, ...p }))
  const stay = f.cat === 'sejour'
  const autoEnd = (cat: FormCat, start: string) => (cat === 'sejour' ? shiftDay(start, 1) : start)
  const noLogement = stay && logements.length === 0
  // Un ménage relié à un logement porte son nom : pas de titre à écrire
  const autoTitle = multi && f.cat === 'menage' && logements.some(l => l.id === f.logementId)
  const badDates = f.end < f.start
  const blocked = pending || badDates || (stay ? noLogement || !f.logementId : !autoTitle && !f.title.trim())

  return (
    <form className="jc-pb" onSubmit={e => { e.preventDefault(); if (!blocked) onSubmit(f) }}>
      {!editing && (
        <div className="jc-acts" style={{ gap: 5 }} role="group" aria-label="Que veux-tu ajouter ?">
          {CATS.map(c => (
            <button key={c.k} type="button" className={`jc-chip${f.cat === c.k ? ' on' : ''}`} aria-pressed={f.cat === c.k}
              onClick={() => set({ cat: c.k, ...(touched ? {} : { end: autoEnd(c.k, f.start) }) })}>{c.l}</button>
          ))}
        </div>
      )}
      <div className="jc-two">
        <div className="jc-f">{stay ? 'Arrivée' : 'Début'}
          <CalendarInput value={f.start} ariaLabel={stay ? 'Arrivée' : 'Début'} disabled={editing}
            onChange={v => set({ start: v, ...(!touched ? { end: autoEnd(f.cat, v) } : f.end < v ? { end: v } : {}) })} />
        </div>
        <div className="jc-f">{stay ? 'Départ' : 'Fin'}
          <CalendarInput value={f.end} ariaLabel={stay ? 'Départ' : 'Fin'} min={f.start || undefined} onChange={v => { setTouched(true); set({ end: v }) }} />
        </div>
      </div>
      {badDates && <p className="jc-err">La fin doit être après le début.</p>}

      {noLogement && (
        <div className="jc-warn">
          Pour ajouter une réservation, il te faut d&apos;abord un logement.
          <div style={{ marginTop: 10 }}><Link prefetch={false} href="/dashboard/logements?new=1" className="jc-cta g">Ajouter un logement</Link></div>
        </div>
      )}
      {stay && !noLogement && (
        <>
          <div className="jc-f">Logement
            <SearchableCombobox options={logements.map(l => ({ id: l.id, label: l.nom }))} value={f.logementId} onChange={id => set({ logementId: id })} placeholder="Choisir un logement" />
          </div>
          <div className="jc-f">Voyageur (facultatif)
            <SearchableCombobox options={voyageurs} value={f.voyageurId} onChange={id => set({ voyageurId: id })} placeholder="Aucun (séjour privé)" allowClear />
          </div>
          <label className="jc-f">Montant en euros (facultatif)
            <input className="jc-in" type="number" min={0} step="0.01" inputMode="decimal" placeholder="0" value={f.montant} onChange={e => set({ montant: e.target.value })} />
          </label>
        </>
      )}
      {!stay && (
        <>
          {multi && logements.length > 0 && (
            <div className="jc-f">Logement{f.cat === 'menage' ? '' : ' (facultatif)'}
              <SearchableCombobox options={logements.map(l => ({ id: l.id, label: l.nom }))} value={f.logementId} onChange={id => set({ logementId: id })} placeholder="Aucun en particulier" allowClear />
            </div>
          )}
          {!autoTitle && <label className="jc-f">Titre
            <input className="jc-in" autoFocus value={f.title} placeholder={CATS.find(c => c.k === f.cat)?.ph} onChange={e => set({ title: e.target.value })} />
          </label>}
          <div className="jc-two">
            <div className="jc-f">De<TimePickerInput value={f.t0} onChange={v => set({ t0: v })} placeholder="Début" /></div>
            <div className="jc-f">À<TimePickerInput value={f.t1} onChange={v => set({ t1: v })} placeholder="Fin" /></div>
          </div>
          <label className="jc-f">Notes
            <textarea className="jc-in" rows={3} value={f.desc} placeholder="Facultatif" onChange={e => set({ desc: e.target.value })} style={{ resize: 'vertical' }} />
          </label>
        </>
      )}
      {error && <p className="jc-err" role="alert">{error}</p>}
      <div className="jc-acts" style={{ flexWrap: 'nowrap' }}>
        <button type="button" className="jc-cta l" onClick={onCancel}>Annuler</button>
        <button type="submit" className="jc-cta g" style={{ flex: 1 }} disabled={blocked}>
          {pending ? 'Enregistrement…' : editing ? 'Enregistrer' : stay ? 'Créer la réservation' : 'Ajouter au calendrier'}
        </button>
      </div>
      {stay && !noLogement && <button type="button" className="jc-lnk" style={{ justifyContent: 'center' }} onClick={() => onFull(f)}>Nouveau voyageur ou contrat ? Formulaire complet</button>}
    </form>
  )
}
