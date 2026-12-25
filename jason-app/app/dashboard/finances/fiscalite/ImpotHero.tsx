'use client'

// Haut de l'onglet Mon année (25/12/2026) : ce qu'il faut garder de côté, le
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
  /** Régime de l'année : micro, sauf après deux années au-dessus de la limite */
  microAnnee: boolean
  /** null au-dessus de 23 000 € : aucun montant affiché */
  base: number | null
}

export default function ImpotHero({ c, annees, chip }: { c: Calcul; annees: React.ReactNode; chip?: React.ReactNode }) {
  const [tmi, setTmi] = useTranche()
  const total = (b: number) => b * (tmi + c.ps)
  if (c.base === null) return (
    <section className="mf-c mf-hero">
      <div className="mf-ti">{annees}{chip}</div>
      <div className="mf-hh mid">
        <div style={{ display: 'grid', gap: 12 }}>
          <h1>Tu dépasses <span style={{ whiteSpace: 'nowrap' }}>23 000 €</span> : l&apos;Urssaf remplace les 18,6 %</h1>
          <p>Le montant dépend de ton statut : je ne te donne pas un faux chiffre, je prépare ton dossier. Parles-en à un comptable.</p>
        </div>
        <div>
          <div className="mf-re"><span>Payé par tes voyageurs{c.aVenir > 0 && <small>dont {eur(c.aVenir)} déjà réservés</small>}</span><b>{eur(c.recettes)}</b></div>
          {c.microAnnee && <div className="mf-re"><span>Imposé au micro<small>{c.abattement}</small></span><b>{eur(c.baseMicro)}</b></div>}
          <div className="mf-re"><span>Imposé au réel<small>avec les dépenses notées</small></span><b>{eur(c.baseReel)}</b></div>
        </div>
      </div>
    </section>
  )
  return (
    <section className="mf-c mf-hero">
      <div className="mf-ti">{annees}{chip}</div>
      <div className="mf-hh mid">
        <div>
          <div className="mf-lab">Garde de côté pour tes impôts {c.year}</div>
          <div className="mf-xl">{eur(total(c.base))}</div>
          <p style={{ fontSize: 16 }}>Environ, {c.microAnnee ? 'au micro' : 'au réel'}. À déclarer au printemps {c.year + 1}.</p>
        </div>
        <div>
          <div className="mf-lab" style={{ marginBottom: 10 }}>Ta tranche d&apos;impôt, écrite sur ton avis</div>
          <div className="mf-seg" role="group" aria-label="Tranche d'impôt">
            {TRANCHES.map(t => <button key={t} type="button" className={tmi === t ? 'on' : ''} aria-pressed={tmi === t} onClick={() => setTmi(t)}>{Math.round(t * 100)} %</button>)}
          </div>
          <div style={{ marginTop: 14 }}>
            <div className="mf-re"><span>Payé par tes voyageurs{c.aVenir > 0 && <small>dont {eur(c.aVenir)} déjà réservés</small>}</span><b>{eur(c.recettes)}</b></div>
            {c.recettes > c.base && <div className="mf-re"><span>{c.microAnnee ? 'Part non imposée' : 'Ce que tu déduis'}<small>{c.microAnnee ? (c.base === 0 ? 'moins de 305 € dans l’année' : c.abattement) : 'commissions, dépenses, gros achats étalés'}</small></span><b>− {eur(c.recettes - c.base)}</b></div>}
            <div className="mf-re"><span>Tu es imposé sur</span><b>{eur(c.base)}</b></div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Micro ou réel, rangé dans « Comprendre » */
export function MicroOuReel({ c }: { c: Calcul }) {
  const [tmi] = useTranche()
  const avecUrssaf = c.base === null
  const total = (b: number) => b * (tmi + c.ps)
  const gagne = total(c.baseMicro) - total(c.baseReel)
  const montre = (b: number) => (avecUrssaf ? eur(b) : eur(total(b)))
  return (
      <section className="mf-c">
        <Tete t="Micro ou réel ?" />
        <div className="mf-duo">
          <div className={c.microAnnee && c.amortissementsSaisis && gagne <= 0 ? 'on' : ''}><small>Micro, sans calcul</small><b>{c.microAnnee ? montre(c.baseMicro) : 'Dépassé'}</b><small>{c.microAnnee ? (avecUrssaf ? 'Montant imposé, avant Urssaf et impôt' : `Imposé sur ${eur(c.baseMicro)}`) : 'Au-dessus de la limite deux années de suite.'}</small></div>
          <div className={c.amortissementsSaisis && (!c.microAnnee || gagne > 0) ? 'on' : ''}><small>Réel, avec comptable</small><b>{montre(c.baseReel)}</b><small>{avecUrssaf ? 'Montant imposé, avant Urssaf et impôt' : `Imposé sur ${eur(c.baseReel)}`}</small></div>
        </div>
        <p className="mf-p"><b style={{ fontWeight: 600, color: 'var(--text)' }}>{c.titre}.</b> {c.texte}</p>
        {!avecUrssaf && c.amortissementsSaisis && c.microAnnee && gagne > 0 && <p className="mf-p">Le réel te ferait gagner environ {eur(gagne)}, avant le prix du comptable (souvent 400 à 1 000 € par an).</p>}
        <div>
          <div className="mf-li" style={{ padding: '9px 0' }}><span className="mf-x">Au réel, commissions</span><b>− {eur(c.commissions)}</b></div>
          <div className="mf-li" style={{ padding: '9px 0' }}><span className="mf-x">Dépenses déductibles</span><b>− {eur(c.charges)}</b></div>
          <div className="mf-li" style={{ padding: '9px 0' }}><span className="mf-x">Gros achats étalés{!c.amortissementsSaisis && <small><Warning size={13} weight="fill" style={{ verticalAlign: '-2px' }} /> Sans eux, le réel paraît plus cher qu&apos;il ne l&apos;est.</small>}</span><b>{c.amortissementsSaisis ? `− ${eur(c.amortissements)}` : 'À noter'}</b></div>
        </div>
        <Link prefetch={false} href={c.amortissementsSaisis ? '/dashboard/simulateurs#fiscal' : '/dashboard/finances/journal'} className="mf-lk">{c.amortissementsSaisis ? 'Refaire le calcul en détail' : 'Noter mes gros achats dans le journal'}<ArrowRight size={15} /></Link>
      </section>
  )
}
