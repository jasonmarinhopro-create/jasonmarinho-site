'use client'

import { useState, useTransition } from 'react'
import { ArrowRight, Baby, Check, Coins, Moon, Tag, Users } from '@phosphor-icons/react/dist/ssr'
import { Compteur, Erreur, Etoiles, Ligne } from '@/components/mf/form'
import { taxeADemander, TAXE_RELEVE } from '@/lib/lcd/taxe-communes'
import { tarifDeDepart } from '@/lib/lcd/taxe-depart'
import { reglerLogement } from '../../finances/reglages-actions'
import Depliable from '../../finances/fiscalite/Depliable'
import type { FicheOutil } from '../_ui/charge'
import { Choix, Copier, cts, ecrire, eur, lire, OutilsPage, pc } from '../_ui/ui'

const s = (n: number) => (n > 1 ? 's' : '')
const prixDe = (l: FicheOutil | null) => Math.round(l?.prix.direct ?? (l && l.an.nuits > 0 ? l.an.brut / l.an.nuits : l?.nuitMoyenne ?? l?.prix.airbnb ?? l?.marche?.nuit?.prix ?? 100))

export default function Taxe({ logements, actif, adultes: a0, nuits: n0, prix: p0 }: { logements: FicheOutil[]; actif: string | null; adultes: number | null; nuits: number | null; prix: number | null }) {
  const [id, setId] = useState(actif)
  const l = logements.find(x => x.id === id) ?? null
  const [adultes, setAdultes] = useState(a0 ?? 2), [enfants, setEnfants] = useState(0), [nuits, setNuits] = useState(n0 ?? 3)
  const [prix, setPrix] = useState(String(p0 ?? prixDe(l)))
  const [etoiles, setEtoiles] = useState(l?.etoiles ?? 0)
  const [tarif, setTarif] = useState(() => ecrire(tarifDeDepart(l).tarif))
  const [anglais, setAnglais] = useState(false), [fait, setFait] = useState(false), [err, setErr] = useState<string | null>(null)
  const [ecrits, setEcrits] = useState<Record<string, { v: number; mode: 'euro' | 'pct' }>>({})
  const [pending, start] = useTransition()
  const avec = l ? { ...l, taxe: ecrits[l.id] ?? l.taxe } : null
  const d = tarifDeDepart(avec, etoiles), v = lire(tarif), propose = v === d.tarif
  const calcul = (n: number) => taxeADemander({ classe: d.classe, tarif: d.classe ? v : Math.min(5, v), plus: d.plus, prixNuit: lire(prix), adultes, enfants, nuits: n })
  const r = calcul(nuits), auPlus = propose && d.d === 'plafond'
  const choisir = (n: string) => { const x = logements.find(y => y.id === n); if (!x) return; setId(n); setEtoiles(x.etoiles); setTarif(ecrire(tarifDeDepart({ ...x, taxe: ecrits[n] ?? x.taxe }).tarif)); setPrix(String(prixDe(x))); setFait(false); setErr(null) }
  const noter = (n: number) => { setEtoiles(n); setTarif(ecrire(tarifDeDepart(avec, n).tarif)); setFait(false) }
  const lieu = l?.ville ?? 'ta commune', ok = r.total > 0
  const message = anglais
    ? `Hello, the tourist tax is ${r.total.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} euros for ${nuits} night${s(nuits)} and ${adultes} adult${s(adultes)}, to be paid with the booking.`
    : `Bonjour, la taxe de séjour est de ${cts(r.total)} pour ${nuits} nuit${s(nuits)} et ${adultes} adulte${s(adultes)}, à régler avec la réservation.`
  const retenir = () => {
    if (!l || v <= 0) return
    setErr(null)
    start(async () => {
      const taxe = { v: Math.round(v * 100) / 100, mode: d.classe ? 'euro' as const : 'pct' as const }
      const x = await reglerLogement(l.id, { taxe: taxe.v, taxeMode: taxe.mode })
      if (x.error) setErr(x.error); else { setEcrits(e => ({ ...e, [l.id]: taxe })); setFait(true) }
    })
  }

  return (
    <OutilsPage>
      <div className="mf-g21 ot-rv">
        <section className="mf-c mf-hero">
          <div>
            <div className="mf-lab">{auPlus ? 'Taxe de séjour à demander, au plus' : 'Taxe de séjour à demander'}</div>
            {ok ? <div className="mf-xl" aria-live="polite">{cts(r.total)}</div> : <h2 style={{ fontSize: 28, margin: '10px 0 12px' }}>Écris le tarif de ta commune</h2>}
            <p>{ok ? <>{cts(r.parNuit)} par adulte et par nuit{l?.ville ? `, à ${l.ville}` : ''}.{enfants > 0 && l?.pays !== 'PT' ? ' Les moins de 18 ans ne la paient pas.' : ''} En plus de ton prix.{auPlus ? ' Vérifie d’abord le tarif de ta commune, plus bas.' : ''}</> : 'Il est voté par la commune et affiché sur son site.'}</p>
          </div>
          {ok && <div className="ot-msg"><p>{message}</p><div className="mf-wr" style={{ gap: 18 }}><Copier texte={message} t="Copier le message" /><button type="button" className="mf-lk" onClick={() => setAnglais(x => !x)}>{anglais ? 'En français' : 'En anglais'}</button></div></div>}
        </section>
        <section className="mf-c">
          <div className="fm" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
            <Choix logements={logements} id={id} onChange={choisir} />
            <Compteur Icon={Users} label="Adultes" value={adultes} onChange={n => setAdultes(n ?? 1)} min={1} max={30} />
            <Compteur Icon={Baby} label="Moins de 18 ans" value={enfants} onChange={n => setEnfants(n ?? 0)} max={20} />
            <Compteur Icon={Moon} label="Nuits" value={nuits} onChange={n => setNuits(n ?? 1)} min={1} max={365} />
            {!d.classe && <Ligne Icon={Tag} label="Prix de la nuit, sans le ménage" unite="€"><input inputMode="decimal" value={prix} onChange={e => setPrix(e.target.value.replace(/[^\d,.]/g, ''))} /></Ligne>}
          </div>
          <small>Pour tes réservations en direct. Airbnb et Booking la demandent en général à ta place.</small>
        </section>
      </div>

      <div className="mf-g2">
        <section className="mf-c">
          <h2>Le tarif de {lieu}</h2>
          <div className="fm" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
            {l?.pays !== 'PT' && !l?.chambreHotes && <Etoiles label="Classement du logement" value={etoiles || null} onChange={n => noter(n ?? 0)} />}
            <Ligne Icon={Coins} label={d.classe ? 'Par adulte et par nuit, tout compris' : 'Taux voté par la commune, de 1 à 5 %'} unite={d.classe ? '€' : '%'}><input inputMode="decimal" value={tarif} placeholder="Écris le tarif" onChange={e => { setTarif(e.target.value.replace(/[^\d,.]/g, '').slice(0, 6)); setFait(false) }} /></Ligne>
          </div>
          <p className="mf-p">{!propose || d.d === 'ecrit' ? 'C’est le tarif que tu as écrit.' : d.d === 'commune' ? `Tarif ${d.commune!.annee} voté par ${d.commune!.nom}${d.classe ? ', taxes additionnelles comprises' : ''}. Relevé officiel du ${new Date(`${TAXE_RELEVE}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}.` : d.d === 'plafond' ? 'C’est le maximum permis en France. Ta commune peut demander moins : vérifie avant de l’annoncer.' : 'Demande le tarif à ta mairie, puis écris-le ici.'}</p>
          {err && <Erreur>{err}</Erreur>}
          <div className="mf-wr" style={{ gap: 18, marginTop: 'auto' }}>
            {l && v > 0 && (ecrits[l.id] ?? l.taxe)?.v !== v && <button type="button" className="mf-cta l" onClick={retenir} disabled={pending}>{pending ? 'Enregistrement…' : 'Retenir ce tarif'}</button>}
            {fait && <span className="mf-tag" role="status"><Check size={15} weight="bold" />Retenu, aussi dans Mes finances</span>}
            {(!l || l.pays === 'FR') && <a className="mf-lk" href="https://taxesejour.impots.gouv.fr/" target="_blank" rel="noopener noreferrer">Vérifier le tarif officiel<ArrowRight size={15} /></a>}
          </div>
        </section>
        <section className="mf-c">
          <h2>Le calcul</h2>
          <div className="mf-st" style={{ gap: 0 }}>
            {d.classe ? <>
              <div className="mf-li"><span className="mf-x">Tarif par adulte et par nuit</span><b>{cts(v)}</b></div>
              <div className="mf-li"><span className="mf-x">{adultes} adulte{s(adultes)}, {nuits} nuit{s(nuits)}</span><b>{adultes * nuits} fois</b></div>
            </> : <>
              <div className="mf-li"><span className="mf-x">Part de la nuit par personne<small>{eur(lire(prix))} pour {adultes + enfants} personne{s(adultes + enfants)}</small></span><b>{cts(lire(prix) / (adultes + enfants))}</b></div>
              <div className="mf-li"><span className="mf-x">Taxe de la commune, {pc(Math.min(5, v))}<small>{r.plafonne ? 'Limitée au tarif le plus haut permis' : `Pour ${adultes} adulte${s(adultes)} et ${nuits} nuit${s(nuits)}`}</small></span><b>{cts(r.communale ?? 0)}</b></div>
              <div className="mf-li"><span className="mf-x">Taxes additionnelles, {pc(d.plus)}<small>{d.plusSur ? 'Département, région et transports' : 'Département. Ta commune peut en avoir d’autres.'}</small></span><b>{cts(r.ajoutee ?? 0)}</b></div>
            </>}
            <div className="mf-li"><span className="mf-x" style={{ fontWeight: 600 }}>À demander</span><b>{cts(r.total)}</b></div>
          </div>
          {v > 0 && <div style={{ display: 'grid', gap: 8, marginTop: 'auto' }}><small>Les mêmes voyageurs, pour un autre séjour</small><div className="ot-mi">{[1, 2, 7].map(k => <div key={k}>{k} nuit{s(k)}<b>{cts(calcul(k).total)}</b></div>)}</div></div>}
        </section>
      </div>
      <Depliable ancre="sources" titre="Qui la paie, qui la reverse ?" texte="Les règles et leurs sources officielles">
        <p className="mf-p">Tu la demandes au voyageur en plus du prix, puis tu la reverses à ta commune aux dates qu’elle fixe. Les moins de 18 ans en sont exemptés. Pour un logement non classé, elle est de 1 à 5 % du prix de la nuit par personne, avec un maximum.</p>
        <p className="mf-note">Sources : tarifs votés (<a href="https://taxesejour.impots.gouv.fr/" target="_blank" rel="noopener noreferrer">taxesejour.impots.gouv.fr</a>), plafonds 2026 (<a href="https://www.collectivites-locales.gouv.fr" target="_blank" rel="noopener noreferrer">collectivites-locales.gouv.fr</a>), règles (<a href="https://entreprendre.service-public.gouv.fr/vosdroits/F31635" target="_blank" rel="noopener noreferrer">service-public</a>).</p>
      </Depliable>
    </OutilsPage>
  )
}
