'use client'

// Exercice de la leçon « Calculer ton prix minimum » (22/12/2026) : quatre
// curseurs, le prix se calcule en direct (lib/formations/prix-minimum.ts).
import { prixMinimum, type PrixMinimumEntree } from '@/lib/formations/prix-minimum'

export const PRIX_DEPART: PrixMinimumEntree = { charges: 1000, nuits: 18, menage: 60, duree: 3 }

const eur = (n: number) => `${n.toLocaleString('fr-FR')} €`
const nuits = (n: number) => `${n} nuit${n > 1 ? 's' : ''}`
const CURSEURS: Array<{ k: keyof PrixMinimumEntree; l: string; min: number; max: number; step: number; f: (n: number) => string }> = [
  { k: 'charges', l: 'Tes charges fixes du mois', min: 100, max: 4000, step: 50, f: eur },
  { k: 'nuits', l: 'Tes nuits louées dans le mois', min: 1, max: 30, step: 1, f: nuits },
  { k: 'menage', l: 'Ménage par séjour', min: 0, max: 200, step: 5, f: eur },
  { k: 'duree', l: "Durée moyenne d'un séjour", min: 1, max: 14, step: 1, f: nuits },
]

export default function PrixMinimumExercice({ value, onChange }: { value: PrixMinimumEntree; onChange: (v: PrixMinimumEntree) => void }) {
  const r = prixMinimum(value)
  return (
    <>
      <div className="pm">
        <div className="pm-c">
          {CURSEURS.map(c => (
            <label key={c.k}>
              <span><span>{c.l}</span><b>{c.f(value[c.k])}</b></span>
              <input type="range" min={c.min} max={c.max} step={c.step} value={value[c.k]} aria-valuetext={c.f(value[c.k])} onChange={e => onChange({ ...value, [c.k]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
        <div className="pm-r">
          <span>Ton prix minimum sur Airbnb</span>
          <output aria-live="polite">{eur(r.total)}</output>
          <dl>
            <div><dt>Charges</dt><dd>{eur(r.charges)}</dd></div>
            <div><dt>Ménage</dt><dd>{eur(r.menage)}</dd></div>
            <div><dt>Frais Airbnb</dt><dd>{eur(r.frais)}</dd></div>
          </dl>
        </div>
      </div>
      <p className="fv-muted">Frais Airbnb de 18,6 % TVA comprise, si tu n&apos;as pas de numéro de TVA. Ton prix sera gardé dans tes notes.</p>
    </>
  )
}

export const PM_CSS = `
.pm { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); border-radius: 20px; overflow: hidden; background: var(--panel-bg); border: 1px solid var(--panel-border); }
.pm-c { padding: 28px 30px; display: flex; flex-direction: column; gap: 18px; }
.pm-c label { display: block; }
.pm-c label > span { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 15px; color: var(--text-2); }
.pm-c b { font-weight: 600; color: var(--text); white-space: nowrap; font-variant-numeric: tabular-nums; }
.pm-c input { -webkit-appearance: none; appearance: none; width: 100%; height: 32px; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; }
.pm-c input::-webkit-slider-runnable-track { height: 5px; border-radius: 9px; background: var(--border); }
.pm-c input::-moz-range-track { height: 5px; border-radius: 9px; background: var(--border); }
.pm-c input::-webkit-slider-thumb { -webkit-appearance: none; width: 26px; height: 26px; margin-top: -10.5px; border-radius: 50%; background: #004C3F; border: 4px solid #fff; box-shadow: 0 1px 6px rgba(0,0,0,.35); }
.pm-c input::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: #004C3F; border: 4px solid #fff; }
.pm-c input:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; border-radius: 9px; }
.pm-r { padding: 28px 30px; display: flex; flex-direction: column; justify-content: space-between; gap: 18px; color: rgba(255,255,255,.85); font-size: 15px; background: linear-gradient(155deg, #0A5A4A 0%, #004C3F 45%, #00261F 100%); }
.pm-r output { font-family: var(--font-fraunces), serif; font-weight: 300; font-size: 76px; line-height: 1; letter-spacing: -.02em; color: #FFD56B; white-space: nowrap; font-variant-numeric: tabular-nums; }
.pm-r dl { margin: 0; font-size: 14.5px; }
.pm-r dl div { display: flex; justify-content: space-between; padding: 5px 0; }
.pm-r dd { margin: 0; }
@media (max-width: 640px) {
  .pm { grid-template-columns: minmax(0, 1fr); }
  .pm-r { order: -1; padding: 20px; gap: 12px; }
  .pm-r output { font-size: 60px; }
  .pm-c { padding: 22px 20px; gap: 14px; }
}
`
