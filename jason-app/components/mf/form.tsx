'use client'

// Champs des formulaires de Mes logements et Mes finances (25/12/2026).
// À réutiliser pour tout nouveau formulaire dans une page <MfPage>.
import { useEffect, useState, type ComponentProps, type ReactNode, type ElementType } from 'react'
import { Check, CheckCircle, House, Minus, Plus, Star, Warning, X } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { CalendarInput } from '@/components/ui/CalendarInput'
import SuggestInput from '@/components/ui/SuggestInput'
import { MF_CSS } from './mf-css'
import { FORM_CSS } from './form-css'

/** Une fenêtre de formulaire, utilisable aussi hors de <MfPage> (elle apporte ses styles).
 *  Un clic à côté ne ferme rien : une saisie se perdait (Jason, 05/10/2026). */
export function Fenetre({ title, sous, onClose, children, width = 540, etape }: {
  title: string; sous?: ReactNode; onClose: () => void; children: ReactNode; width?: number
  /** [étape en cours, nombre d'étapes] : barre d'avancement */
  etape?: [number, number]
}) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])
  return (
    <div className="mf" style={{ display: 'contents' }}>
      <InlineStyle css={MF_CSS + FORM_CSS} />
      <div className="fm-f" role="dialog" aria-modal="true" aria-label={title}>
        <div style={{ maxWidth: width }}>
          {etape && <div className="fm-av" role="img" aria-label={`Étape ${etape[0]} sur ${etape[1]}`}>{Array.from({ length: etape[1] }, (_, i) => <i key={i} className={i < etape[0] ? 'on' : ''} />)}</div>}
          <div className="mf-ti" style={{ marginBottom: 16, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <div><h2 style={{ fontSize: 24 }}>{title}</h2>{sous && <small style={{ display: 'block', marginTop: 4 }}>{sous}</small>}</div>
            <button type="button" onClick={onClose} className="mf-rb" aria-label="Fermer"><X size={19} /></button>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

/** Une date dans une tuile : le calendrier est un bouton, pas un champ */
export function Jour({ label, large, ...p }: { label: string; large?: boolean } & ComponentProps<typeof CalendarInput>) {
  return <div className={`fm-l${large ? ' w' : ''}`}><span className="c"><span className="n">{label}</span><CalendarInput {...p} ariaLabel={label} style={{ border: 0, background: 'none', padding: 0, minHeight: 28, fontSize: 16, fontWeight: 500 }} /></span></div>
}

/** Le logement : pastilles jusqu'à 4, champ à suggestions au-delà */
export function Lieu({ noms, value, onChange }: { noms: string[]; value: string; onChange: (v: string) => void }) {
  if (noms.length === 1 && value === noms[0]) return null
  if (noms.length > 0 && noms.length <= 4 && (!value || noms.includes(value))) return <Pastilles label="Quel logement ?" value={value} onChange={onChange} choix={noms.map(n => ({ v: n, t: n, Icon: House }))} />
  return <Ligne Icon={House} label="Logement" large><SuggestInput value={value} onChange={onChange} options={noms} ariaLabel="Logement" placeholder="Quel logement ?" /></Ligne>
}

export function Erreur({ children }: { children: ReactNode }) {
  return <p className="mf-err w" role="alert" style={{ display: 'flex', gap: 6, alignItems: 'center', margin: 0 }}><Warning size={15} weight="fill" />{children}</p>
}

/** Bas d'un formulaire : l'erreur, un gros bouton, « Annuler » en simple texte */
export function Valider({ err, pending, onSave, onClose, t, danger, enCours = 'Enregistrement…' }: { err: string | null; pending: boolean;
  /** Absent : le bouton envoie le formulaire (contrôle des e-mails et liens compris) */
  onSave?: () => void; onClose: () => void; t: string; danger?: boolean; enCours?: string }) {
  return (
    <div className="w">
      {err && <Erreur>{err}</Erreur>}
      <div className="fm-b">
        <button type={onSave ? 'button' : 'submit'} onClick={onSave} disabled={pending} className={`mf-cta${danger ? ' del' : ''}`}>{pending ? enCours : t}</button>
        <button type="button" onClick={onClose} disabled={pending} className="mf-lk">Annuler</button>
      </div>
    </div>
  )
}

/** Un champ : icône, petit nom, valeur. `children` = l'input, sans style. */
export function Ligne({ Icon, logo, label, children, large, unite, rempli }: {
  Icon?: ElementType; logo?: { lettre: string; couleur: string }; label: string; children: ReactNode; large?: boolean; unite?: string; rempli?: boolean
}) {
  return (
    <label className={`fm-l${large ? ' w' : ''}`}>
      {Icon && <Icon size={21} />}
      {logo && <span className="fm-lg" style={{ color: logo.couleur, background: `color-mix(in srgb, ${logo.couleur} 14%, transparent)` }} aria-hidden>{logo.lettre}</span>}
      <span className="c"><span className="n">{label}</span>{children}</span>
      {unite && <span className="u">{unite}</span>}
      {rempli && <CheckCircle className="ok" size={21} weight="fill" aria-label="Rempli" />}
    </label>
  )
}

/** Un nombre avec − et + ; on peut aussi l'écrire. `null` = pas renseigné. */
export function Compteur({ Icon, label, value: brute, onChange, min = 0, max = 99, unite }: {
  Icon?: ElementType; label: string; value: number | null | undefined; onChange: (n: number | null) => void; min?: number; max?: number; unite?: string
}) {
  const value = Number.isFinite(brute) ? brute as number : null
  const borne = (n: number) => Math.max(min, Math.min(max, n))
  return (
    <div className="fm-l" role="group" aria-label={label}>
      {Icon && <Icon size={21} />}
      <span className="c" style={{ fontSize: 15 }}>{label}{unite && <span className="n">{unite}</span>}</span>
      <span className="fm-n">
        <button type="button" aria-label={`${label} : un de moins`} disabled={value === null || value <= min} onClick={() => onChange(borne((value ?? min) - 1))}><Minus size={16} weight="bold" /></button>
        <input inputMode="numeric" aria-label={label} value={value ?? ''} placeholder="?" onChange={e => { const n = e.target.value.replace(/\D/g, ''); onChange(n ? borne(Number(n)) : null) }} />
        <button type="button" aria-label={`${label} : un de plus`} disabled={value !== null && value >= max} onClick={() => onChange(value === null ? Math.max(min, 1) : borne(value + 1))}><Plus size={16} weight="bold" /></button>
      </span>
    </div>
  )
}

/** Un montant en grand */
export function Grand({ label, value, onChange, note, large, xl, suffixe, autoFocus, texte }: {
  label: string; value: number | null; onChange: (n: number | null) => void; note?: string; large?: boolean; xl?: boolean; suffixe?: string; autoFocus?: boolean
  /** Saisie libre (virgule comprise) gardée par le parent, à la place de value / onChange */
  texte?: { value: string; onChange: (v: string) => void }
}) {
  const [brut, setBrut] = useState(value === null ? '' : String(value).replace('.', ','))
  const v = texte ? texte.value : brut
  return (
    <label className={`fm-m${xl ? ' xl' : ''}${large ? ' w' : ''}`}>
      <span className="n">{label}</span>
      <span className="v">
        <input className="no-ring" inputMode="decimal" placeholder="0" autoFocus={autoFocus} value={v} style={{ width: `${Math.max(1, v.length) + 0.6}ch` }}
          onChange={e => {
            const t = e.target.value.replace(/[^\d,.\s]/g, '')
            if (texte) { texte.onChange(t); return }
            setBrut(t)
            const n = Number(t.replace(/\s/g, '').replace(',', '.'))
            onChange(t.trim() && Number.isFinite(n) ? n : null)
          }} />
        <span>€</span>{suffixe && <small>{suffixe}</small>}
      </span>
      {note && <small>{note}</small>}
    </label>
  )
}

export function Question({ t, children }: { t: string; children: ReactNode }) {
  return <div className="fm-q" role="group" aria-label={t}><span className="n">{t}</span>{children}</div>
}

/** Deux choix expliqués, à la place d'une liste déroulante */
export function Cartes<T extends string>({ label, value, onChange, choix }: { label: string; value: T; onChange: (v: T) => void; choix: { v: T; t: string; s?: string }[] }) {
  return (
    <Question t={label}>
      <div className="fm-c">
        {choix.map(c => <button key={c.v} type="button" className={value === c.v ? 'on' : ''} aria-pressed={value === c.v} onClick={() => onChange(c.v)}>{c.t}{c.s && <small>{c.s}</small>}{value === c.v && <Check size={17} weight="bold" />}</button>)}
      </div>
    </Question>
  )
}

/** Un choix court parmi plusieurs */
export function Pastilles<T extends string | number>({ label, value, onChange, choix }: { label: string; value: T; onChange: (v: T) => void; choix: { v: T; t: string; Icon?: ElementType }[] }) {
  return (
    <Question t={label}>
      <div className="fm-p">
        {choix.map(c => <button key={String(c.v)} type="button" className={value === c.v ? 'on' : ''} aria-pressed={value === c.v} onClick={() => onChange(c.v)}>{c.Icon && <c.Icon size={18} />}{c.t}</button>)}
      </div>
    </Question>
  )
}

/** Moyens de paiement gardés en texte « Virement, carte » : on coche, et on peut en écrire un autre */
export function Moyens({ label, value, onChange, connus }: { label: string; value: string; onChange: (v: string) => void; connus: string[] }) {
  const parts = value.split(',').map(x => x.trim()).filter(Boolean)
  const connu = (p: string) => connus.find(c => c.toLowerCase() === p.toLowerCase())
  const [choisis, setChoisis] = useState(() => connus.filter(c => parts.some(p => connu(p) === c)))
  const [autre, setAutre] = useState(() => parts.filter(p => !connu(p)).join(', '))
  const rendre = (c: string[], a: string) => { setChoisis(c); setAutre(a); onChange([...c, ...a.split(',').map(x => x.trim()).filter(Boolean)].join(', ')) }
  return (
    <Question t={label}>
      <div className="fm-p">
        {connus.map(c => { const on = choisis.includes(c); return <button key={c} type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => rendre(on ? choisis.filter(x => x !== c) : connus.filter(x => x === c || choisis.includes(x)), autre)}>{on && <Check size={16} weight="bold" />}{c}</button> })}
      </div>
      <div style={{ marginTop: 8 }}><Ligne label="Autre moyen"><input value={autre} onChange={e => rendre(choisis, e.target.value)} placeholder="Facultatif" /></Ligne></div>
    </Question>
  )
}

export function Etoiles({ label, value, onChange }: { label: string; value: number | null; onChange: (n: number | null) => void }) {
  return (
    <Question t={label}>
      <div className="fm-e">
        {[1, 2, 3, 4, 5].map(n => <button key={n} type="button" className={(value ?? 0) >= n ? 'on' : ''} aria-pressed={value === n} aria-label={`${n} étoile${n > 1 ? 's' : ''}`} onClick={() => onChange(value === n ? null : n)}><Star size={29} weight={(value ?? 0) >= n ? 'fill' : 'regular'} /></button>)}
        <span>{value ? `${value} étoile${value > 1 ? 's' : ''}. Touche encore pour enlever.` : 'Non classé'}</span>
      </div>
    </Question>
  )
}

const DPE: Record<string, string> = { A: '#15803D', B: '#4D7C0F', C: '#A16207', D: '#B45309', E: '#C2410C', F: '#DC2626', G: '#991B1B' }
export function Dpe({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Question t="DPE, la lettre de ton diagnostic énergie">
      <div className={`fm-d${value ? '' : ' v'}`}>
        {Object.entries(DPE).map(([l, c]) => <button key={l} type="button" className={value === l ? 'on' : ''} aria-pressed={value === l} aria-label={`DPE ${l}`} style={{ background: c }} onClick={() => onChange(value === l ? '' : l)}>{l}</button>)}
      </div>
    </Question>
  )
}

export function Interrupteur({ Icon, t, s, on, onChange }: { Icon?: ElementType; t: string; s?: string; on: boolean; onChange: (v: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={on} className="fm-s w" onClick={() => onChange(!on)}>{Icon && <Icon size={21} />}<span>{t}{s && <small>{s}</small>}</span><i aria-hidden /></button>
}

/** Ce qui ne sert qu'à certains : replié, ouvert s'il est déjà rempli */
export function EnPlus({ t, ouvert, children }: { t: string; ouvert?: boolean; children: ReactNode }) {
  return <details className="fm-x" open={ouvert || undefined}><summary><Plus size={15} weight="bold" />{t}</summary><div className="fm">{children}</div></details>
}
