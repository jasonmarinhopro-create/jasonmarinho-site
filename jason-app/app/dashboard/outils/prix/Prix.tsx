'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Snowflake, Sun } from '@phosphor-icons/react/dist/ssr'
import { Erreur, EnPlus, Grand, Ligne, Pastilles } from '@/components/mf/form'
import { moisParSaison, prixAffiche, prixGarde } from '@/lib/lcd/outils'
import { updateLogementPricing } from '../../logements/actions'
import { AIRBNB_AVEC_TVA, TAUX_DEPART } from '@/lib/finances/reglages'
import { reglerTaux } from '../../finances/reglages-actions'
import Depliable from '../../finances/fiscalite/Depliable'
import type { FicheOutil } from '../_ui/charge'
import { Choix, ecrire, eur, INITIALES, lire, MOIS, OutilsPage, pc } from '../_ui/ui'

type Fiche = FicheOutil & { depart: { net: number; d: 'regle' | 'reel' | 'marche' | 'vide' } }
const TAILLE = ['studios', '2 pièces', '3 pièces', '4 pièces et plus']
const liste = (m: number[]) => m.map(i => MOIS[i]).join(', ')

export default function Prix({ logements, actif, taux }: { logements: Fiche[]; actif: string | null; taux: { airbnb: number; booking: number; airbnbChoisi: boolean } }) {
  const [id, setId] = useState(actif)
  const l = logements.find(x => x.id === id) ?? null
  const [v, setV] = useState(ecrire(l?.depart.net ?? 80))
  const [basse, setBasse] = useState(String(l?.prix.basse ?? 70)), [haute, setHaute] = useState(String(l?.prix.haute ?? 140))
  const [saison, setSaison] = useState<'basse' | 'normale' | 'haute'>('normale')
  const [tva, setTva] = useState(taux.airbnb)
  const [garde, setGarde] = useState<Record<string, { airbnb: number; booking: number; direct: number }>>({})
  const [err, setErr] = useState<string | null>(null), [fait, setFait] = useState(false)
  const [pending, start] = useTransition()
  const choisir = (n: string) => { const x = logements.find(y => y.id === n); if (!x) return; setId(n); setV(ecrire(garde[n]?.direct ?? x.depart.net)); setBasse(String(x.prix.basse)); setHaute(String(x.prix.haute)); setFait(false); setErr(null) }
  const net = lire(v), pct = { basse: Number(basse) || 70, normale: 100, haute: Number(haute) || 140 }
  const canaux = [['airbnb', 'Airbnb', tva], ['booking', 'Booking', taux.booking], ['direct', 'En direct', 0]] as const
  const enregistre = (id && garde[id]) || l?.prix
  const m = l?.marche ?? null, nuit = m?.nuit ?? null, airbnb = prixAffiche(net, tva)
  const mois = m ? moisParSaison(m.saison.part) : null
  const bas = nuit?.bas ?? null, haut = nuit?.haut ?? null
  const ecart = bas !== null && haut !== null ? [Math.min(bas, airbnb) - (haut - bas) * 0.35, Math.max(haut, airbnb) + (haut - bas) * 0.35] : null
  const pos = (x: number) => ecart ? Math.max(5, Math.min(95, (x - ecart[0]) / (ecart[1] - ecart[0]) * 100)) : 50
  const cinq = l && l.an.nuits >= 20 ? prixGarde(5, tva) * l.an.nuits : null

  const enregistrer = () => {
    if (!l) return
    if (net <= 0) { setErr('Écris ce que tu veux garder par nuit.'); return }
    const b = Number(basse), h = Number(haute)
    if (!(b >= 30 && b <= 100) || !(h >= 100 && h <= 200)) { setErr('Saison creuse : entre 30 et 100 %. Saison haute : entre 100 et 200 %.'); return }
    const p = { airbnb, booking: prixAffiche(net, taux.booking), direct: Math.round(net) }
    setErr(null)
    start(async () => {
      const r = await updateLogementPricing(l.id, { prix_airbnb_nuit: p.airbnb, prix_booking_nuit: p.booking, prix_direct_nuit: p.direct, prix_saison_basse_pct: Math.round(b), prix_saison_haute_pct: Math.round(h) })
      if (r.error) { setErr(r.error); return }
      setGarde(g => ({ ...g, [l.id]: p })); setFait(true)
    })
  }

  return (
    <OutilsPage>
      <div className="mf-g21 ot-rv">
        <section className="mf-c mf-hero ot-pr">
          <div>
            <div className="mf-lab">{net > 0 ? `Pour garder ${eur(net * pct[saison] / 100)} par nuit, affiche` : 'Écris ce que tu veux garder par nuit'}</div>
            <div className="ot-tags" aria-live="polite">
              {canaux.map(([k, nom, tx]) => { const p = prixAffiche(net, tx, pct[saison]), avant = enregistre?.[k]; return <div key={k}><small>{nom}</small><b>{eur(p)}</b><small>{tx ? `dont ${eur(p - net * pct[saison] / 100)} de frais` : 'sans frais'}</small>{saison === 'normale' && !!avant && Math.abs(avant - p) >= 1 && <small>Enregistré : {eur(avant)}</small>}{p > 0 && <span className="pt" aria-hidden="true"><i style={{ width: `${net * pct[saison] / p}%` }} />{tx > 0 && <i style={{ flex: 1 }} />}</span>}</div> })}
            </div>
          </div>
          <p>La plateforme prend sa part, tu gardes la même somme partout.{cinq !== null && <> Avec tes {l!.an.nuits} nuits de l’année, 5 € de plus sur Airbnb te laissent {eur(cinq)} de plus.</>}</p>
        </section>
        <section className="mf-c">
          <div className="fm">
            <Choix logements={logements} id={id} onChange={choisir} />
            <Grand label="Ce que tu veux garder par nuit" value={null} onChange={() => {}} texte={{ value: v, onChange: t => { setV(t); setFait(false) } }} xl large note={l && l.an.nuits > 0 ? `En vrai, tu as gardé ${eur(l.an.garde / l.an.nuits)} en moyenne sur 12 mois.` : l?.depart.d === 'marche' ? `Un point de départ : le prix moyen à ${l.ville}.` : l ? undefined : 'Un exemple. Écris ton montant.'} />
            <Pastilles label="Quelle période ?" value={saison} onChange={setSaison} choix={[{ v: 'basse', t: 'Creuse' }, { v: 'normale', t: 'Normale' }, { v: 'haute', t: 'Haute' }]} />
          </div>
          {err && <Erreur>{err}</Erreur>}
          {l ? <button type="button" className="mf-cta g" onClick={enregistrer} disabled={pending}>{fait && <Check size={17} weight="bold" />}{pending ? 'Enregistrement…' : fait ? 'Enregistré sur la fiche' : 'Enregistrer mes prix'}</button>
            : <Link href="/dashboard/logements" prefetch={false} className="mf-lk">Ajouter mon logement pour les garder<ArrowRight size={15} /></Link>}
        </section>
      </div>

      {tva === TAUX_DEPART.airbnb && !taux.airbnbChoisi && (
        <section className="mf-c mf-soft" style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="mf-x" style={{ minWidth: 220 }}>Tu as un numéro de TVA ?<small>Airbnb te prend alors 15,5 %, sans ajouter la TVA. Je compte 18,6 %, le cas de la plupart des hôtes. Le changement vaut aussi dans Mes finances.</small></span>
          <button type="button" className="mf-cta l" disabled={pending} onClick={() => start(async () => { const r = await reglerTaux('airbnb', AIRBNB_AVEC_TVA); if (r.error) setErr(r.error); else setTva(AIRBNB_AVEC_TVA) })}>Passer à 15,5 %</button>
        </section>
      )}

      <div className="mf-g2">
        <section className="mf-c">
          {ecart && nuit && l ? <>
            <h2>{airbnb < bas! ? 'Moins cher que la plupart' : airbnb > haut! ? 'Plus cher que la plupart' : `Dans les prix de ${m!.nom}`}</h2>
            <div className="ot-reg"><i style={{ left: `${pos(bas!)}%`, right: `${100 - pos(haut!)}%` }} /><span className="h" style={{ left: `${pos(airbnb)}%` }}><b>{eur(airbnb)}</b></span><span className="b" style={{ left: `${pos(bas!)}%` }}>{eur(bas!)}</span><span className="b" style={{ left: `${pos(haut!)}%` }}>{eur(haut!)}</span></div>
            <p className="mf-p">La moitié des {TAILLE[Math.min(3, l.chambres)]} de {m!.nom} s’affichent entre {eur(bas!)} et {eur(haut!)} sur Airbnb. {airbnb < bas! ? 'Tu as sans doute de la marge.' : airbnb > haut! ? 'Tes photos et tes avis doivent le justifier.' : ''}</p>
            <div><div className="mf-li"><span className="mf-x">Prix moyen, ta taille de logement</span><b>{eur(nuit.prix)}</b></div><div className="mf-li"><span className="mf-x">Un sur quatre s’affiche à moins de</span><b>{eur(bas!)}</b></div><div className="mf-li"><span className="mf-x">Un sur quatre s’affiche à plus de</span><b>{eur(haut!)}</b></div></div>
            <small>Relevé de {/^\d{4}-\d\d$/.test(nuit.date) ? `${MOIS[Number(nuit.date.slice(5)) - 1]?.toLowerCase()} ${nuit.date.slice(0, 4)}` : nuit.date}, {nuit.source}.</small>
          </> : nuit && l ? <>
            <h2>Autour de {eur(nuit.prix)} la nuit à {m!.nom}</h2>
            <p className="mf-p">{airbnb > nuit.prix * 1.1 ? `Tu serais ${eur(airbnb - nuit.prix)} plus cher.` : airbnb < nuit.prix * 0.9 ? `Tu serais ${eur(nuit.prix - airbnb)} moins cher.` : 'Tu es dans ces prix.'} C’est une moyenne de 2024 pour un logement de ta taille : regarde aussi cinq annonces proches de la tienne.</p>
          </> : <>
            <h2>Compare avec cinq annonces proches</h2>
            <p className="mf-p">Je n’ai pas de prix relevé pour {l?.ville ?? 'ta commune'}. Cherche ta ville sur Airbnb, aux mêmes dates et pour le même nombre de personnes, et regarde les prix des logements qui ressemblent au tien.</p>
          </>}
          <Link href="/dashboard/outils/ville" prefetch={false} className="mf-lk">Comparer avec d’autres villes<ArrowRight size={15} /></Link>
        </section>
        <section className="mf-c">
          <h2>Tes prix toute l’année</h2>
          {mois && <div className="ot-an" aria-hidden="true">{INITIALES.map((x, i) => { const s = mois.basse.includes(i) ? 'basse' : mois.haute.includes(i) ? 'haute' : 'normale'; return <span key={i} className={s === 'basse' ? 'c' : s === 'haute' ? 'f' : ''}><i style={{ height: `${Math.min(74, pct[s] * 0.42)}%` }} />{x}</span> })}</div>}
          <table className="ot-gr"><thead><tr><th><span className="jm-sr-only">Saison</span></th><th>Airbnb</th><th>Booking</th><th>Direct</th></tr></thead><tbody>
            {([['basse', 'Creuse', mois?.basse], ['normale', 'Normale', null], ['haute', 'Haute', mois?.haute]] as const).map(([k, nom, ms]) => <tr key={k}><td>{nom}<small>{ms?.length ? liste([...ms]) : `${pct[k]} % du prix`}</small></td>{canaux.map(([c, , tx]) => <td key={c}>{eur(prixAffiche(net, tx, pct[k]))}</td>)}</tr>)}
          </tbody></table>
          <EnPlus t="Changer mes saisons">
            <Ligne Icon={Snowflake} label="Saison creuse" unite="%"><input inputMode="numeric" value={basse} onChange={e => { setBasse(e.target.value.replace(/\D/g, '').slice(0, 3)); setFait(false) }} /></Ligne>
            <Ligne Icon={Sun} label="Saison haute" unite="%"><input inputMode="numeric" value={haute} onChange={e => { setHaute(e.target.value.replace(/\D/g, '').slice(0, 3)); setFait(false) }} /></Ligne>
            <p className="fm-a">100 % est ton prix normal. Ces deux réglages s’enregistrent avec tes prix.</p>
          </EnPlus>
        </section>
      </div>

      <Depliable ancre="sources" titre="D’où vient ce calcul" texte="Les frais de chaque plateforme, réglés dans Mes finances">
        <p className="mf-p">Airbnb prend {pc(tva)} et Booking {pc(taux.booking)} du prix affiché. Prix affiché = ce que tu gardes, divisé par ce que la plateforme te laisse.{mois ? ` Les mois creux et les mois forts viennent des nuits louées en ${m!.saison.region} (Eurostat) : ils sont à 25 % ou plus de la moyenne.` : ''}</p>
        <Link href="/dashboard/finances/revenus" prefetch={false} className="mf-lk">Changer les frais dans Mes finances<ArrowRight size={15} /></Link>
      </Depliable>
    </OutilsPage>
  )
}
