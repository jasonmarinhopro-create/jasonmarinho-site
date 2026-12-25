import Link from 'next/link'
import { ArrowRight, Lock } from '@phosphor-icons/react/dist/ssr'
import type { FinanceData } from '@/lib/finances/load'
import {
  resolvePeriod, periodOf, previousYearPeriod, perfStats, occupationMensuelle, remplissageAVenir, parCanal,
  nuitsParJour, nuitsDeLAnnee, inScope, monthLabel, monthsOf, CANAL_LABEL, PERIOD_KEYS, type PerfStats, type Period,
} from '@/lib/finances/engine'
import { findMarketBenchmark } from '@/lib/lcd/market-benchmarks'
import ScopeChip from '@/components/logements/ScopeChip'
import { Echelle, MfPage, Tete } from '@/components/mf/mf'
import PeriodPicker from '../_ui/PeriodPicker'
import CompteNeuf from '../_ui/CompteNeuf'
import { eur, pct } from '../_ui/ui'

// « Remplissage » (25/12/2026, maquette validée par Jason) : une case par nuit
// de l'année, puis les soirs, les semaines à venir, le prix de la ville.
const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

export default function PerformancesContent({ data, searchParams }: { data: FinanceData; searchParams: { periode?: string } }) {
  const { today, lines, occupation, nbLogements } = data
  const period = resolvePeriod(searchParams.periode, today)
  const isPremium = data.plan === 'standard' || data.plan === 'driing'
  const year = Number(today.slice(0, 4))

  if (occupation.length === 0) {
    if (data.allLines.length === 0 && data.allCharges.length === 0) return <CompteNeuf logementNom={data.scope.logement?.nom ?? data.choices[0]?.nom ?? null} today={today} />
    return (
      <MfPage>
        <section className="mf-c mf-hero mf-neuf">
          {data.choices.length > 1 && <ScopeChip choices={data.choices.map(c => ({ id: c.id, nom: c.nom }))} activeId={data.activeId} onGreen />}
          <h1>Tes nuits louées s&apos;afficheront ici</h1>
          <p>Elles viennent de tes réservations, et de tes calendriers Airbnb et Booking.</p>
          <Link href="/dashboard/calendrier" className="mf-cta y">Connecter mon calendrier</Link>
        </section>
      </MfPage>
    )
  }

  const st = perfStats(lines, occupation, nbLogements, period.start, period.end, today)
  const prevP = previousYearPeriod(period)
  const prevEnd = `${year - 1}${today.slice(4)}`
  const prev = perfStats(lines, occupation, nbLogements, prevP.start, prevP.end < prevEnd ? prevP.end : prevEnd, prevEnd)
  const hasPrev = prev.nuitsReservees > 0

  const last12 = monthsOf(periodOf('12mois', today))
  const occMois = occupationMensuelle(occupation, last12, nbLogements, today)
  const bench = data.logement ? findMarketBenchmark(data.logement.ville, data.logement.pays ?? 'FR') : null
  const canaux = parCanal(lines, period.start, period.end, today)
  const jours = nuitsParJour(occupation, period.start, period.end, today)
  const maxJour = Math.max(1, ...jours)
  const semaine = (jours[0] + jours[1] + jours[2] + jours[3]) / 4, weekend = (jours[4] + jours[5]) / 2
  const fill30 = remplissageAVenir(occupation, 30, nbLogements, today)
  const fill90 = remplissageAVenir(occupation, 90, nbLogements, today)
  const nuitsAnnee = data.scope.logement ? perfStats(lines, occupation, 1, `${year}-01-01`, `${year}-12-31`, '9999-12-31').nuitsReservees : 0
  const conseils = isPremium ? buildConseils(st, bench, fill30, canaux) : []

  const tous = nbLogements > 1 && !data.scope.logement
  const anVue = Number((period.end < today ? period.end : today).slice(0, 4))
  const haut = Math.max(0.3, (bench?.occupationAnnuellePct ?? 0) / 100, ...occMois.map(m => m.occupation ?? 0))
  const grille = nuitsDeLAnnee(occupation, anVue, today)
  const suite: Array<[string, string]> = []
  if (st.adr > 0) suite.push([eur(st.adr), 'la nuit en moyenne'])
  if (st.revpar > 0) suite.push([eur(st.revpar), 'par nuit, même vide'])
  if (st.nbSejours > 0) suite.push([String(st.nbSejours), `${st.nbSejours > 1 ? 'séjours' : 'séjour'} de ${String(st.dureeMoyenne).replace('.', ',')} ${st.dureeMoyenne >= 2 ? 'nuits' : 'nuit'}`])
  if (hasPrev) suite.push([`${pct(prev.occupation)}${prev.adr > 0 ? ` à ${eur(prev.adr)}` : ''}`, 'loué, un an plus tôt'])

  return (
    <MfPage>
      <section className="mf-c mf-hero">
        <div className="mf-ti">
          <div className="mf-pp"><PeriodPicker current={period.mois && period.mois !== today.slice(0, 7) ? null : period.key} options={PERIOD_KEYS.map(k => ({ key: k, short: periodOf(k, today).short }))} /></div>
          {data.choices.length > 1 && <ScopeChip choices={data.choices.map(c => ({ id: c.id, nom: c.nom }))} activeId={data.activeId} onGreen />}
        </div>
        <div className="mf-hh mid">
          <div>
            <div className="mf-lab">{cap(period.label)}, {tous ? 'tes logements ont été loués' : 'ton logement a été loué'}</div>
            <div className="mf-xl">{pl(st.nuitsReservees, 'nuit')}</div>
            <p style={{ fontSize: 16 }}>sur {st.nuitsDispo}, soit {pct(st.occupation)} du temps.<br />{tous ? `En ${anVue}, un carré jaune est une nuit où au moins un logement est loué.` : `Chaque carré est une nuit de ${anVue}, les jaunes sont louées.`}</p>
          </div>
          <div className="mf-an" role="img" aria-label={`Nuits louées en ${anVue}, mois par mois`}>
            {grille.map((nuits, m) => (
              <div key={m}>{cap(monthLabel(`${anVue}-${String(m + 1).padStart(2, '0')}`, true)).replace('.', '')}
                {nuits.map((n, j) => <i key={j} className={n === 'louee' ? 'o' : n === 'reservee' ? 'r' : n === 'avenir' ? 'p' : ''} />)}
              </div>
            ))}
          </div>
        </div>
        {suite.length > 1 && <div className="mf-hs">{suite.map(([b, l]) => <div key={l}><b>{b}</b>{l}</div>)}</div>}
      </section>

      {conseils.length > 0 && (
        <section className="mf-c mf-soft"><Tete t="Ce que je ferais" /><div>{conseils.map(c => <div className="mf-li" key={c}><span className="mf-x">{c}</span></div>)}</div></section>
      )}

      {isPremium && (
        <div className="mf-g2">
          <section className="mf-c">
            <Tete t="Les soirs qui se louent" />
            <div className="mf-bars" style={{ height: 150 }}>
              {jours.map((n, i) => <div key={JOURS[i]} className={n >= maxJour * 0.8 ? 'f' : ''}>{n}<i style={{ height: `${(n / maxJour) * 68}%` }} />{JOURS[i]}</div>)}
            </div>
            <p className="mf-p">{weekend > semaine * 1.4 ? 'La semaine se loue moins. Une remise du lundi au jeudi peut aider.' : semaine > weekend * 1.2 ? 'La semaine se loue mieux que le week-end : tes voyageurs viennent sans doute pour travailler.' : 'Tes soirs se louent à peu près tous pareil.'}</p>
          </section>
          <section className="mf-c">
            <Tete t="Les prochaines semaines" />
            <Jauge label="Dans les 30 jours" value={fill30} />
            <Jauge label="Dans les 90 jours" value={fill90} />
            {st.delaiMoyen != null && <p className="mf-p">Tes voyageurs réservent en moyenne {st.delaiMoyen > 1 ? `${st.delaiMoyen} jours` : 'la veille'}{st.delaiMoyen > 1 ? ' avant d’arriver' : ''}.</p>}
            <Link href="/dashboard/calendrier" className="mf-lk">Voir le calendrier<ArrowRight size={15} /></Link>
          </section>
          <section className="mf-c">
            <Tete t="Ton prix à côté de ta ville" />
            {bench && st.adr > 0 ? (
              <>
                <Echelle toi={eur(st.adr)} ville={eur(bench.adrEur)} nomVille={bench.ville} />
                <small>Prix moyen d&apos;une nuit sur l&apos;année. Un repère, pas une règle. Source : {bench.source}.</small>
              </>
            ) : (
              <p className="mf-p">{!data.scope.logement ? 'Choisis un logement pour le comparer aux prix de sa ville.' : !bench ? 'Je n’ai pas encore de prix pour cette ville. Vérifie que son adresse est complète.' : 'Il manque le montant de tes séjours pour comparer.'}</p>
            )}
            <Link href={`/dashboard/calculateurs${data.logement ? `?logement=${data.logement.id}` : ''}#mes-prix`} className="mf-lk">Régler mes prix<ArrowRight size={15} /></Link>
          </section>
          <section className="mf-c">
            <Tete t="Par plateforme" />
            {canaux.some(c => c.nuits > 0) ? (
              <>
                <div>{canaux.filter(c => c.nuits > 0).map(c => (
                  <div className="mf-li" key={c.canal}><span className="mf-x">{CANAL_LABEL[c.canal]}<small>{pl(c.nuits, 'nuit')}, payée{c.nuits > 1 ? 's' : ''} {eur(c.brut / c.nuits)}{c.nuits > 1 ? ' chacune' : ''}</small></span><b>{c.sansCommission > 0 ? '?' : eur(c.net / c.nuits)}</b></div>
                ))}</div>
                <small>À droite, ce qu&apos;il te reste par nuit, commission enlevée.{canaux.some(c => c.nuits > 0 && c.sansCommission > 0) ? ' « ? » : la commission n’est pas écrite.' : ''}</small>
              </>
            ) : <p className="mf-p">Aucun séjour avec un montant sur cette période.</p>}
          </section>
        </div>
      )}

      <section className="mf-c">
        <Tete t="Mois par mois" />
        <div className="mf-bars">
          {bench && <span aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: `calc(${bench.occupationAnnuellePct / haut}% * .68 + 26px)`, borderTop: '2px dashed #E0B84C', zIndex: 1 }} />}
          {occMois.map(m => (
            <div key={m.mois} className={bench?.saisonHaute.includes(Number(m.mois.slice(5))) ? 'f' : ''} title={`${cap(monthLabel(m.mois))} : ${pl(m.nuits, 'nuit')} sur ${m.dispo}`}>
              <span className="mf-pc">{m.occupation == null ? '' : `${Math.round(m.occupation * 100)}`}</span><i style={{ height: `${((m.occupation ?? 0) / haut) * 68}%` }} /><span className="mf-lg">{cap(monthLabel(m.mois, true))}</span><span className="mf-ct" aria-hidden>{cap(monthLabel(m.mois, true)).slice(0, 1)}</span>
            </div>
          ))}
        </div>
        <small>Part des nuits louées, en %, sur 12 mois.{bench ? ` En pointillé, la moyenne à ${bench.ville} : ${bench.occupationAnnuellePct} %. En foncé, la haute saison.` : ''}</small>
      </section>

      {!isPremium && (
        <section className="mf-c mf-soft">
          <Tete t="Tes prix sont-ils les bons ?"><Lock size={18} /></Tete>
          <p className="mf-p" style={{ maxWidth: '70ch' }}>Avec la formule Standard, compare ton prix à celui de ta ville, vois les soirs qui se louent, les semaines encore vides et ce que chaque plateforme te laisse par nuit.</p>
          <Link href="/dashboard/abonnement" className="mf-cta" style={{ alignSelf: 'flex-start' }}>Passer en Standard</Link>
        </section>
      )}

      {isPremium && !data.scope.logement && data.choices.length > 1 && <ParLogement data={data} period={period} />}

      {data.scope.logement && (
        <p className="mf-note">{pl(nuitsAnnee, 'nuit')} en {year}, réservations à venir comprises. Si ce logement est ta résidence principale, tu peux le louer 120 nuits par an au plus, ou 90 si ta commune l&apos;a décidé.</p>
      )}
    </MfPage>
  )
}

function buildConseils(st: PerfStats, bench: ReturnType<typeof findMarketBenchmark>, fill30: number, canaux: ReturnType<typeof parCanal>): string[] {
  const out: string[] = []
  if (bench && st.adr > 0 && st.nuitsReservees > 0) {
    const occM = bench.occupationAnnuellePct / 100
    if (st.occupation >= occM + 0.1 && st.adr <= bench.adrEur) out.push(`Tu loues plus que la moyenne de ta ville (${pct(st.occupation)} contre ${bench.occupationAnnuellePct} %) sans être plus cher : tu peux sans doute monter tes prix.`)
    else if (st.occupation < occM - 0.1 && st.adr > bench.adrEur * 1.1) out.push(`Tu es plus cher que la moyenne de ta ville (${eur(st.adr)} contre ${eur(bench.adrEur)}) et tu loues moins : baisse le prix des dates encore libres.`)
  }
  if (fill30 < 0.4) out.push(`${fill30 === 0 ? 'Rien n’est réservé dans les 30 prochains jours' : `Seulement ${pct(fill30)} des 30 prochaines nuits sont réservées`} : c'est le moment d'ajuster le prix des dates libres.`)
  const comm = canaux.reduce((s, c) => s + c.commission, 0)
  if (comm > 300) out.push(`Les plateformes ont gardé ${eur(comm)} sur la période. Chaque voyageur qui revient en direct garde cette somme pour toi.`)
  return out
}

function Jauge({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mf-ti" style={{ marginBottom: 8 }}><span>{label}</span><b style={{ fontWeight: 600 }}>{pct(value)} réservé</b></div>
      <div className="mf-br"><i style={{ width: `${value * 100}%` }} /></div>
    </div>
  )
}

function ParLogement({ data, period }: { data: FinanceData; period: Period }) {
  const rows = data.choices.map(c => {
    const scope = { logement: { id: c.id.startsWith('virtual:') ? null : c.id, nom: c.nom } }
    return { ...c, st: perfStats(data.allLines.filter(l => inScope(l, scope)), data.occupation.filter(o => inScope(o, scope)), 1, period.start, period.end, data.today) }
  }).sort((a, b) => b.st.revpar - a.st.revpar)
  return (
    <section className="mf-c">
      <Tete t="Tes logements côte à côte" />
      <div className="mf-tw"><table>
        <thead><tr><th>Logement</th><th className="n">Loué</th><th className="n">Prix par nuit</th><th className="n">Par nuit du calendrier</th><th className="n">Séjours</th></tr></thead>
        <tbody>{rows.map(r => (
          <tr key={r.id}>
            <td><Link prefetch={false} href={`/dashboard/finances/logement/${encodeURIComponent(r.id)}?onglet=performances`}><b style={{ fontWeight: 600 }}>{r.nom}</b></Link></td>
            <td className="n">{pct(r.st.occupation)}</td><td className="n">{r.st.adr > 0 ? eur(r.st.adr) : '-'}</td><td className="n">{r.st.revpar > 0 ? eur(r.st.revpar) : '-'}</td><td className="n">{r.st.nbSejours}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </section>
  )
}
