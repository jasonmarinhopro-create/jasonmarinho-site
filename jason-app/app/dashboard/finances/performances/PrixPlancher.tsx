'use client'

// « Ne loue pas à moins de… » (25/12/2026) : ce qu'une nuit laisse, au prix,
// à la durée et par le canal que l'hôte essaie. Calcul : lib/finances/reste.ts.
import { useState } from 'react'
import { Minus, Plus } from '@phosphor-icons/react/dist/ssr'
import { Tete } from '@/components/mf/mf'
import { calculNuit, type CoutsNuit } from '@/lib/finances/reste'
import { CANAL_LABEL } from '@/lib/finances/engine'
import { reglerLogement } from '../reglages-actions'
import Montant from '../_ui/Montant'
import { eur } from '../_ui/ui'

type Plateforme = 'airbnb' | 'booking' | 'vrbo'

export default function PrixPlancher({ logementId, couts, canaux, chip, children }: {
  logementId: string | null
  couts: CoutsNuit
  /** Plateformes utilisées, avec leur taux en % */
  canaux: Array<{ canal: Plateforme; taux: number }>
  chip?: React.ReactNode
  /** Carte à côté de la comparaison : les nuits louées */
  children?: React.ReactNode
}) {
  const [prix, setPrix] = useState(couts.prix ?? 80)
  const [nuits, setNuits] = useState(couts.nuitsSejour)
  const [canal, setCanal] = useState<Plateforme | 'direct'>(canaux[0]?.canal ?? 'direct')
  const taux = canal === 'direct' ? 0 : canaux.find(c => c.canal === canal)?.taux ?? 0
  const entree = { prix, nuits, menage: couts.menage ?? 0, energie: couts.energie, fixes: couts.fixes }
  const x = calculNuit({ ...entree, tauxPct: taux })
  const comparee = canal === 'direct' ? canaux[0] : canaux.find(c => c.canal === canal)
  const plat = comparee && calculNuit({ ...entree, tauxPct: comparee.taux }), direct = calculNuit({ ...entree, tauxPct: 0 })
  const max = Math.ceil(Math.max(200, (couts.prix ?? 0) * 2, x.couvert * 1.3, x.plancher * 1.3) / 50) * 50
  const P = (v: number) => Math.min(100, (v / max) * 100)
  const ecart = P(x.couvert) - P(x.plancher)
  const quoi = ['ménage', couts.energie > 0 && 'énergie'].filter(Boolean).join(', ')
  return (
    <>
      <section className="mf-c mf-hero">
        {chip}
        <div className="mf-hh mid">
          <div style={{ display: 'grid', gap: 14 }}>
            {couts.menage === null ? (
              <>
                <h1>À partir de quel prix gagnes-tu de l&apos;argent ?</h1>
                <p>Dis-moi ce que te coûte un ménage, linge compris. Je te donne le prix sous lequel il vaut mieux laisser vide.</p>
                {logementId ? <Montant clair label="Un ménage me coûte" placeholder="40" suffixe="€" bouton="Voir mon prix" zeroOk enregistrer={n => reglerLogement(logementId, { menage: n })} /> : <small>Crée la fiche de ce logement pour garder ce montant.</small>}
              </>
            ) : (
              <>
                <h1>Ne loue pas {nuits > 1 ? `${nuits} nuits` : 'une seule nuit'} à moins de <span style={{ color: '#FFD56B', whiteSpace: 'nowrap' }}>{eur(x.plancher)}</span>{nuits > 1 ? ' la nuit' : ''}</h1>
                <p aria-live="polite">{prix < x.plancher ? 'À ce prix, tu perds de l’argent : mieux vaut laisser vide.'
                  : couts.fixes === 0 ? 'À ce prix, tu gagnes plus qu’avec un logement vide.'
                  : prix < x.couvert ? 'À ce prix, tu gagnes plus qu’avec un logement vide, sans couvrir ton crédit et tes charges fixes.'
                  : 'À ce prix, tout est couvert, même ta part de crédit et de charges fixes.'}</p>
              </>
            )}
            <div className="mf-wr">
              <div className="mf-seg" role="group" aria-label="Par où il réserve">
                {canaux.map(c => <button key={c.canal} type="button" className={canal === c.canal ? 'on' : ''} aria-pressed={canal === c.canal} onClick={() => setCanal(c.canal)}>{CANAL_LABEL[c.canal]}</button>)}
                <button type="button" className={canal === 'direct' ? 'on' : ''} aria-pressed={canal === 'direct'} onClick={() => setCanal('direct')}>En direct</button>
              </div>
              <div className="mf-pl">
                <button type="button" aria-label="Une nuit de moins" disabled={nuits <= 1} onClick={() => setNuits(n => Math.max(1, n - 1))}><Minus size={17} /></button>
                <b>{nuits} nuit{nuits > 1 ? 's' : ''}</b>
                <button type="button" aria-label="Une nuit de plus" disabled={nuits >= 30} onClick={() => setNuits(n => Math.min(30, n + 1))}><Plus size={17} /></button>
              </div>
            </div>
          </div>
          <div>
            <div className="mf-re"><span>Payé par le voyageur</span><b>{eur(x.paye)}</b></div>
            {taux > 0 && <div className="mf-re"><span>{CANAL_LABEL[canal]}</span><b>− {eur(x.plateforme)}</b></div>}
            {x.couts > 0 && <div className="mf-re"><span style={{ textTransform: 'none' }}>{quoi.charAt(0).toUpperCase() + quoi.slice(1)}{couts.menageDeduit && <small>D&apos;après tes dépenses notées</small>}</span><b>− {eur(x.couts)}</b></div>}
            <div className="mf-re z"><span>Une nuit te laisse</span><b>{x.parNuit < 0 ? '− ' : ''}{eur(Math.abs(x.parNuit))}</b></div>
          </div>
        </div>
        <div className="mf-cu">
          <div className="mf-pz" aria-hidden>
            <i style={{ width: `${P(x.plancher)}%`, background: '#D98B6A' }} />
            {couts.fixes > 0 && <i style={{ width: `${Math.max(0, ecart)}%`, background: '#A9D0C3' }} />}
            <i style={{ flex: 1, background: '#1B9C80' }} />
            <span className="h" style={{ left: `${P(prix)}%` }}><b>{eur(prix)}</b></span>
            {x.plancher > 0 && <span className="b" style={{ left: `clamp(34px, ${P(x.plancher)}%, 100%)` }}>{eur(x.plancher)}<br />tu perds</span>}
            {couts.fixes > 0 && <span className="b" style={{ left: `clamp(136px, ${P(x.couvert)}%, calc(100% - 50px))` }}>{eur(x.couvert)}<br />tout est couvert</span>}
          </div>
          <input type="range" min={0} max={max} value={prix} onChange={e => setPrix(Number(e.target.value))} aria-label="Prix de la nuit" aria-valuetext={`${prix} euros la nuit`} />
        </div>
        {couts.menage !== null && logementId && (
          <details><summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>Changer le prix de mon ménage</summary>
            <div style={{ marginTop: 12 }}><Montant clair label="Un ménage me coûte" valeur={couts.menage} suffixe="€" zeroOk enregistrer={n => reglerLogement(logementId, { menage: n })} /></div>
          </details>
        )}
      </section>
      <div className="mf-g2">
        <section className="mf-c">
          <Tete t="Le même voyageur, en direct" />
          {plat && comparee ? (
            <>
              <div className="mf-wr" style={{ alignItems: 'baseline' }}><span className="mf-big">+ {eur(direct.reste - plat.reste)}</span><small>pour {nuits} nuit{nuits > 1 ? 's' : ''} à {eur(prix)}</small></div>
              {([[`${CANAL_LABEL[comparee.canal]} te laisse`, plat.reste, undefined], ['En direct, il te reste', direct.reste, '#E0B84C']] as const).map(([l, v, c]) => (
                <div key={l}><div className="mf-ti" style={{ marginBottom: 6 }}><span>{l}</span><b style={{ fontWeight: 600 }}>{v < 0 ? '− ' : ''}{eur(Math.abs(v))}</b></div><div className="mf-br"><i style={{ width: `${Math.max(0, Math.min(1, v / Math.max(1, direct.reste))) * 100}%`, background: c }} /></div></div>
              ))}
              <small>Sans les frais de paiement par carte, s&apos;il y en a.</small>
            </>
          ) : <small>Aucune plateforme ne garde de part sur tes séjours.</small>}
        </section>
        {children}
      </div>
    </>
  )
}
