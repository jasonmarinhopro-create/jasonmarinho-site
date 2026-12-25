'use client'

// Haut de l'onglet Impôts (25/12/2026) : ce qu'il faut garder de côté, le
// calcul à côté, et la tranche d'impôt à toucher. Micro ou réel suit la tranche.
import Link from 'next/link'
import { ArrowRight, Warning } from '@phosphor-icons/react/dist/ssr'
import { Tete } from '@/components/mf/mf'
import { eur } from '../_ui/ui'
import { useTranche } from '../revenus/petits'

const TRANCHES = [0, 0.11, 0.3, 0.41, 0.45]

export interface Calcul {
  year: number; ps: number; recettes: number; aVenir: number
  micro: boolean; baseMicro: number; baseReel: number; abattement: string
  commissions: number; charges: number; amortissements: number; amortissementsSaisis: boolean
  titre: string; texte: string
}

export default function ImpotHero({ c, annees, chip, children }: { c: Calcul; annees: React.ReactNode; chip?: React.ReactNode; children?: React.ReactNode }) {
  const [tmi, setTmi] = useTranche()
  const base = c.micro ? c.baseMicro : c.baseReel
  const total = (b: number) => b * (tmi + c.ps)
  const gagne = total(c.baseMicro) - total(c.baseReel)
  return (
    <>
      <section className="mf-c mf-hero">
        <div className="mf-ti">{annees}{chip}</div>
        <div className="mf-hh mid">
          <div>
            <div className="mf-lab">Pour tes impôts, garde environ</div>
            <div className="mf-xl">{eur(total(base))}</div>
            <p style={{ fontSize: 16 }}>sur tes revenus {c.year}, à déclarer au printemps {c.year + 1}.</p>
            <div className="mf-lab" style={{ margin: '24px 0 10px' }}>Ta tranche d&apos;impôt, écrite sur ton avis</div>
            <div className="mf-seg" role="group" aria-label="Tranche d'impôt">
              {TRANCHES.map(t => <button key={t} type="button" className={tmi === t ? 'on' : ''} aria-pressed={tmi === t} onClick={() => setTmi(t)}>{Math.round(t * 100)} %</button>)}
            </div>
          </div>
          <div>
            <div className="mf-cal"><span>Payé par tes voyageurs{c.aVenir > 0 && <small>dont {eur(c.aVenir)} déjà réservés</small>}</span><b>{eur(c.recettes)}</b></div>
            {c.micro
              ? <div className="mf-cal"><span>Part non imposée<small>{c.abattement}</small></span><b>− {eur(c.recettes - c.baseMicro)}</b></div>
              : <div className="mf-cal"><span>Ce que tu déduis<small>commissions, dépenses, gros achats étalés</small></span><b>− {eur(c.recettes - c.baseReel)}</b></div>}
            <div className="mf-cal"><span>Imposé</span><b>{eur(base)}</b></div>
            <div className="mf-cal"><span>Impôt sur le revenu</span><b>{eur(base * tmi)}</b></div>
            <div className="mf-cal"><span>Prélèvements sociaux, {(c.ps * 100).toFixed(1).replace('.', ',')} %</span><b>{eur(base * c.ps)}</b></div>
          </div>
        </div>
      </section>

      <div className="mf-g2">
      <section className="mf-c">
        <Tete t="Micro ou réel ?" />
        <div className="mf-duo">
          <div className={c.micro && c.amortissementsSaisis && gagne <= 0 ? 'on' : ''}><small>Micro, sans calcul</small><b>{c.micro ? eur(total(c.baseMicro)) : 'Dépassé'}</b><small>{c.micro ? `Imposé sur ${eur(c.baseMicro)}` : 'Tes revenus sont au-dessus de la limite.'}</small></div>
          <div className={c.amortissementsSaisis && (!c.micro || gagne > 0) ? 'on' : ''}><small>Réel, avec comptable</small><b>{eur(total(c.baseReel))}</b><small>Imposé sur {eur(c.baseReel)}</small></div>
        </div>
        <p className="mf-p"><b style={{ fontWeight: 600, color: 'var(--text)' }}>{c.titre}.</b> {c.texte}</p>
        {c.amortissementsSaisis && c.micro && gagne > 0 && <p className="mf-p">Le réel te ferait gagner environ {eur(gagne)}, avant le prix du comptable (souvent 400 à 1 000 € par an).</p>}
        <div>
          <div className="mf-li" style={{ padding: '9px 0' }}><span className="mf-x">Au réel, commissions</span><b>− {eur(c.commissions)}</b></div>
          <div className="mf-li" style={{ padding: '9px 0' }}><span className="mf-x">Dépenses déductibles</span><b>− {eur(c.charges)}</b></div>
          <div className="mf-li" style={{ padding: '9px 0' }}><span className="mf-x">Gros achats étalés{!c.amortissementsSaisis && <small><Warning size={13} weight="fill" style={{ verticalAlign: '-2px' }} /> Sans eux, le réel paraît plus cher qu&apos;il ne l&apos;est.</small>}</span><b>{c.amortissementsSaisis ? `− ${eur(c.amortissements)}` : 'À noter'}</b></div>
        </div>
        <Link prefetch={false} href={c.amortissementsSaisis ? '/dashboard/simulateurs#fiscal' : '/dashboard/finances/journal'} className="mf-lk">{c.amortissementsSaisis ? 'Refaire le calcul en détail' : 'Noter mes gros achats dans le journal'}<ArrowRight size={15} /></Link>
      </section>
      <div className="mf-st">{children}</div>
      </div>
    </>
  )
}
