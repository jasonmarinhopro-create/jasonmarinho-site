import { Fragment } from 'react'
import Link from 'next/link'
import { ArrowRight, CaretRight, House } from '@phosphor-icons/react/dist/ssr'
import type { FinanceData } from '@/lib/finances/load'
import {
  resolvePeriod, previousYearPeriod, monthsOf, totaux, serieMensuelle, parCanal, perfStats, periodOf,
  inScope, monthKey, monthLabel, CANAL_LABEL, type Canal, type Period,
} from '@/lib/finances/engine'
import { estimerFR, paysDesRecettes, PRELEVEMENTS_SOCIAUX } from '@/lib/finances/fiscal'
import ScopeChip from '@/components/logements/ScopeChip'
import { MfPage, Tete } from '@/components/mf/mf'
import CompteNeuf from '../_ui/CompteNeuf'
import { eur, eurPrecis, pct } from '../_ui/ui'
import { ImpotAGarder, MontantsManquants, Objectif, type Manquant } from './petits'

const HREF = '/dashboard/finances/revenus'
const POINT: Partial<Record<Canal, string>> = { airbnb: '#2E7A66', booking: '#A9D0C3', direct: '#E0B84C', driing: '#1B9C80', vrbo: '#6E9C8D' }
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

export function duAu(a: string, b: string): string {
  const f = (d: string, mois: boolean) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', ...(mois ? { month: 'short' } : {}), timeZone: 'UTC' })
  return `${f(a, a.slice(0, 7) !== b.slice(0, 7))} au ${f(b, true)}`
}

export default function RevenusContent({ data, searchParams }: { data: FinanceData; searchParams: { periode?: string } }) {
  const { lines, charges, occupation, today } = data
  const period = resolvePeriod(searchParams.periode, today)
  const year = Number(today.slice(0, 4))

  if (data.allLines.length === 0 && data.allCharges.length === 0 && occupation.length === 0) {
    return <CompteNeuf logementNom={data.scope.logement?.nom ?? data.choices[0]?.nom ?? null} today={today} />
  }

  const t = totaux(lines, charges, occupation, period.start, period.end, today)
  const prevP = previousYearPeriod(period)
  // Un an plus tôt, comparé à date égale
  const prevEnd = `${year - 1}${today.slice(4)}`
  const prev = totaux(lines, charges, [], prevP.start, prevP.end < prevEnd ? prevP.end : prevEnd, prevEnd)
  const evolution = prev.revenus > 0 && t.revenus > 0 ? (t.revenus - prev.revenus) / prev.revenus : null
  const st = perfStats(lines, occupation, data.nbLogements, period.start, period.end, today)

  // Les 12 barres : l'année affichée, ou les 12 derniers mois
  const anneeVue = period.mois ? Number(period.mois.slice(0, 4)) : Number(period.end.slice(0, 4))
  const mois = period.key === '12mois' ? monthsOf(period) : monthsOf({ ...periodOf('annee', today), start: `${anneeVue}-01-01`, end: `${anneeVue}-12-31` })
  const points = serieMensuelle(lines, charges, mois, today)
  const max = Math.max(1, ...points.map(p => p.revenus + p.aVenir))
  const passes = points.filter(p => p.mois <= monthKey(today))
  const meilleur = passes.reduce((a, b) => (b.revenus > a.revenus ? b : a), passes[0] ?? points[0])
  const canaux = parCanal(lines, period.start, period.end, today)

  const vide = t.revenus === 0 && t.commissions === 0 && t.charges === 0
  const suite: Array<[string, string]> = []
  if (!period.mois && meilleur?.revenus > 0) suite.push([eur(meilleur.revenus), `${monthLabel(meilleur.mois).slice(0, -5)}, le meilleur`])
  if (!period.mois && passes.length > 1 && t.revenus > 0) suite.push([eur(t.revenus / Math.min(passes.length, monthsOf(period).length)), 'reçus par mois'])
  if (st.adr > 0) suite.push([eur(st.adr), 'la nuit en moyenne'])
  if (t.nbSejours > 0) suite.push([String(t.nbSejours), t.nbSejours > 1 ? 'séjours payés' : 'séjour payé'])
  if (period.mois && st.nuitsReservees > 0) suite.push([String(st.nuitsReservees), st.nuitsReservees > 1 ? 'nuits louées' : 'nuit louée'])
  if (evolution !== null && Math.abs(evolution) >= 0.005) suite.push([`${evolution > 0 ? '+' : '−'} ${pct(Math.abs(evolution))}`, `par rapport à ${anneeVue - 1}`])

  // Sur 100 € : parts entières qui font toujours 100
  const partC = t.revenus > 0 ? Math.round((t.commissions / t.revenus) * 100) : 0
  const partD = t.revenus > 0 ? Math.round((t.charges / t.revenus) * 100) : 0
  const partToi = 100 - partC - partD

  const manquants: Manquant[] = occupation
    .filter(o => !o.avecMontant && o.depart <= today && o.arrivee >= `${year - 1}-01-01` && o.logementNom)
    .sort((a, b) => b.arrivee.localeCompare(a.arrivee))
    .slice(0, 40)
    .map(o => ({ logementNom: o.logementNom, arrivee: o.arrivee, depart: o.depart, canal: o.canal, canalNom: CANAL_LABEL[o.canal], dates: duAu(o.arrivee, o.depart) }))

  const aVenir = lines.filter(l => !l.horsRevenus && l.date > today)
  const montantAVenir = aVenir.reduce((n, l) => n + l.brut, 0)
  const aVenirSansPrix = occupation.filter(o => !o.avecMontant && o.arrivee > today).length

  const fr = paysDesRecettes(data.allLines, data.logements, year).includes('FR')
    ? estimerFR({ lines: data.allLines, charges: data.allCharges, logements: data.logements, year, today }) : null

  // En décembre, l'objectif est déjà celui de l'année qui vient
  const anObj = today.slice(5, 7) === '12' ? year + 1 : year
  const tObj = totaux(lines, charges, [], `${anObj}-01-01`, `${anObj}-12-31`, today)
  const tBase = totaux(lines, charges, [], `${anObj - 1}-01-01`, `${anObj - 1}-12-31`, today)
  const editable = data.scope.logement ? !!data.logement : !data.logements.some(l => l.objectif)
  const multi = !data.scope.logement && data.choices.length > 1
  const anDernier = data.allLines.some(l => l.date.startsWith(String(year - 1)))

  const reserve = (montantAVenir > 0 || aVenirSansPrix > 0) && (
    <section className="mf-c">
      <Tete t="Déjà réservé" />
      {montantAVenir > 0 && <span className="mf-big">{eur(montantAVenir)}</span>}
      <small>
        {montantAVenir > 0 && `${pl(aVenir.filter(l => l.kind !== 'saisie').length || aVenir.length, 'séjour')} à venir. `}
        {aVenirSansPrix > 0 && `${montantAVenir > 0 ? 'Et ' : ''}${pl(aVenirSansPrix, 'réservation')} dont le prix manque.`}
      </small>
      <Link href="/dashboard/reservations" className="mf-lk">Voir mes réservations<ArrowRight size={15} /></Link>
    </section>
  )
  const objectif = (
    <Objectif annee={anObj} objectif={data.objectif} realise={tObj.revenus} reserve={tObj.aVenir} base={tBase.revenus} logementId={data.logement?.id ?? null} editable={editable}
      aide={data.scope.logement ? 'Crée la fiche de ce logement pour lui donner un objectif.' : 'Chaque logement a son objectif. Choisis un logement plus bas pour changer le sien.'} />
  )
  const impot = fr && fr.recettesAnnee > 0 && <ImpotAGarder base={fr.microEligible ? fr.baseMicro : fr.baseReel} ps={PRELEVEMENTS_SOCIAUX} annee={year} />
  const partage = t.revenus > 0

  // La colonne de droite se remplit jusqu'à la hauteur de celle de gauche
  // (hauteurs mesurées, en px) ; ce qui dépasse passe dessous, côte à côte.
  const cartes = [{ k: 'impot', el: impot, h: 175 }, { k: 'reserve', el: reserve, h: 205 }, { k: 'objectif', el: objectif, h: 190 }].filter(c => c.el)
  const gauche = 330 + (canaux.length > 0 ? 80 + canaux.length * 65 : 0)
  let droiteH = manquants.length > 0 ? 125 + Math.min(3, manquants.length) * 69 : 0
  const droite: typeof cartes = [], dessous: typeof cartes = []
  for (const c of cartes) {
    if (droiteH === 0 || droiteH + c.h <= gauche + 40) { droite.push(c); droiteH += c.h } else dessous.push(c)
  }

  return (
    <MfPage>
      <section className="mf-c mf-hero">
        <div className="mf-ti">
          <nav className="mf-seg" aria-label="Période">
            <Link prefetch={false} scroll={false} href={`${HREF}?periode=mois`} className={period.mois === monthKey(today) ? 'on' : ''}>Ce mois-ci</Link>
            <Link prefetch={false} scroll={false} href={HREF} className={period.key === 'annee' ? 'on' : ''}>Cette année</Link>
            {anDernier && <Link prefetch={false} scroll={false} href={`${HREF}?periode=annee-1`} className={period.key === 'annee-1' ? 'on' : ''}>{year - 1}</Link>}
          </nav>
          {data.choices.length > 1 && <ScopeChip choices={data.choices.map(c => ({ id: c.id, nom: c.nom }))} activeId={data.activeId} onGreen />}
        </div>
        <div className="mf-hh">
          <div>
            {vide ? (
              <h1>{t.aVenir > 0 ? `${eur(t.aVenir)} déjà réservés ${period.label}` : `Rien reçu ${period.label} pour l’instant`}</h1>
            ) : (
              <>
                <div className="mf-lab">{cap(period.label)}, {t.benefice < 0 ? 'il te manque' : 'il te reste'}</div>
                <div className="mf-xl">{eur(Math.abs(t.benefice))}</div>
                <p style={{ fontSize: 16 }}>{t.benefice < 0 ? 'Tu as plus dépensé que reçu.' : t.commissions > 0 || t.charges > 0 ? 'une fois payées les plateformes et tes dépenses.' : 'Aucune dépense notée pour l’instant.'}</p>
              </>
            )}
          </div>
          <div className="mf-cols" role="group" aria-label="Revenus mois par mois">
            {points.map(p => {
              const on = period.mois === p.mois, plein = p.revenus > 0
              return (
                <Link key={p.mois} prefetch={false} scroll={false} href={on ? HREF : `${HREF}?periode=${p.mois}`} className={on ? 'on' : ''} aria-current={on ? 'true' : undefined}
                  aria-label={`${cap(monthLabel(p.mois))} : ${eur(p.revenus)} reçus${p.aVenir > 0 ? `, ${eur(p.aVenir)} réservés` : ''}`}>
                  {p.revenus + p.aVenir > 0 && <em>{eur(p.revenus + p.aVenir)}</em>}
                  {p.aVenir > 0 && <i className={plein ? 'f' : 'f seul'} style={{ height: `${(p.aVenir / max) * 76}%` }} />}
                  {(plein || p.aVenir === 0) && <i style={{ height: `${(p.revenus / max) * 76}%` }} />}
                  {cap(monthLabel(p.mois, true)).slice(0, 1)}
                </Link>
              )
            })}
          </div>
        </div>
        {suite.length > 1 && <div className="mf-hs">{suite.slice(0, 5).map(([b, l]) => <div key={l}><b>{b}</b>{l}</div>)}</div>}
      </section>

      <div className={partage || canaux.length > 0 || (t.charges > 0 || t.commissions > 0) ? 'mf-g21' : 'mf-g2'}>
        {(partage || t.charges > 0 || t.commissions > 0) && (
          <div className="mf-st">
            <section className="mf-c">
              <Tete t={partage ? 'Sur 100 € payés par tes voyageurs' : 'Ce que tu as payé'} />
              {partage && partToi > 0 && (
                <div className="mf-bil">
                  <div className="mf-a1" style={{ flex: partToi }}><b>{partToi} €</b>pour toi</div>
                  {partC > 0 && <div className="mf-a2" style={{ flex: Math.max(partC, 17) }}><b>{partC} €</b>plateformes</div>}
                  {partD > 0 && <div className="mf-a3" style={{ flex: Math.max(partD, 17) }}><b>{partD} €</b>dépenses</div>}
                </div>
              )}
              <div>
                {partage && <div className="mf-li"><span className="mf-x">Payé par tes voyageurs</span><b>{eur(t.revenus)}</b></div>}
                {(t.commissions > 0 || t.sansCommission > 0) && (
                  <div className="mf-li"><span className="mf-x">Gardé par les plateformes{t.sansCommission > 0 && <small>{pl(t.sansCommission, 'séjour')} sans commission écrite : il te reste un peu moins.</small>}</span><b>− {eur(t.commissions)}</b></div>
                )}
                {t.aEncaisser > 0 && (
                  <Link prefetch={false} className="mf-li" href="/dashboard/contrats?onglet=paiements"><span className="mf-x">Paiements en ligne attendus<small>Compris dans le total, pas encore reçus.</small></span><b>{eur(t.aEncaisser)}</b><CaretRight size={15} /></Link>
                )}
                <Link prefetch={false} className="mf-li" href={`/dashboard/finances/journal${searchParams.periode ? `?periode=${encodeURIComponent(searchParams.periode)}` : ''}`}><span className="mf-x">Tes dépenses</span><b>{t.charges > 0 ? `− ${eur(t.charges)}` : 'À noter'}</b><CaretRight size={15} /></Link>
              </div>
            </section>
            {canaux.length > 0 && (
              <section className="mf-c">
                <Tete t="D’où vient l’argent" />
                <div>{canaux.map(c => {
                  const sur100 = c.brutCommissionConnue > 0 ? (c.commission / c.brutCommissionConnue) * 100 : 0
                  const net = c.canal === 'direct' || c.canal === 'driing'
                  return (
                    <div className="mf-li" key={c.canal}>
                      <span className="mf-dot" style={{ background: POINT[c.canal] ?? 'var(--text-3)' }} />
                      <span className="mf-x">{CANAL_LABEL[c.canal]}<small>{c.commission > 0 ? `Garde ${eurPrecis(sur100)} sur 100 €` : c.sansCommission > 0 ? 'Commission pas encore écrite' : net ? 'Tout est pour toi' : 'Sans commission'}</small></span>
                      <b>{eur(c.brut)}</b>
                    </div>
                  )
                })}</div>
              </section>
            )}
          </div>
        )}
        <div className="mf-st">
          <MontantsManquants liste={manquants} />
          {droite.map(c => <Fragment key={c.k}>{c.el}</Fragment>)}
        </div>
      </div>
      {dessous.length > 1 ? <div className={dessous.length === 3 ? 'mf-g3' : 'mf-g2'}>{dessous.map(c => <Fragment key={c.k}>{c.el}</Fragment>)}</div> : dessous[0]?.el}

      {multi && <ParLogement data={data} period={period} />}
      <p className="mf-note">Un séjour compte le jour de l&apos;arrivée, au prix payé par le voyageur, sans la caution. Tes gros achats étalés sur plusieurs années ne sont pas dans tes dépenses : ils servent pour tes impôts.</p>
    </MfPage>
  )
}

function ParLogement({ data, period }: { data: FinanceData; period: Period }) {
  const rows = data.choices.map(c => {
    const scope = { logement: { id: c.id.startsWith('virtual:') ? null : c.id, nom: c.nom } }
    const l = data.allLines.filter(x => inScope(x, scope))
    const t = totaux(l, data.allCharges.filter(x => inScope(x, scope)), [], period.start, period.end, data.today)
    const occ = perfStats(l, data.occupation.filter(o => inScope(o, scope)), 1, period.start, period.end, data.today)
    return { ...c, t, occ: occ.occupation }
  }).sort((a, b) => b.t.revenus - a.t.revenus)
  return (
    <section className="mf-c">
      <Tete t="Logement par logement"><small>{cap(period.label)}</small></Tete>
      <div className="mf-g2" style={{ gap: '4px 40px' }}>
        {rows.map(r => (
          <Link prefetch={false} key={r.id} className="mf-li" style={{ border: 0, padding: '8px 0' }} href={`/dashboard/finances/logement/${encodeURIComponent(r.id)}`}>
            <span className="mf-ic"><House size={19} /></span>
            <span className="mf-x">{r.nom}<small>{eur(r.t.revenus)} reçus, {pct(r.occ)} loué</small></span>
            <b>{eur(r.t.benefice)}</b><CaretRight size={15} />
          </Link>
        ))}
      </div>
    </section>
  )
}
