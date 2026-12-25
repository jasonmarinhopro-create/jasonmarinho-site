import Link from 'next/link'
import { CaretRight, House } from '@phosphor-icons/react/dist/ssr'
import type { FinanceData } from '@/lib/finances/load'
import {
  resolvePeriod, previousYearPeriod, monthsOf, totaux, serieMensuelle, perfStats, periodOf, addDays,
  daysBetween, inScope, monthKey, monthLabel, CANAL_LABEL, type Period,
} from '@/lib/finances/engine'
import { estimerFR, paysDesRecettes, SEUIL_LMP } from '@/lib/finances/fiscal'
import {
  argentDe, baseImposee, basePeriode, coutsNuit, depenseInhabituelle, ficheDe, honoraires, menagesEstimes, microApplicable,
  nuitsPourCombler, prochaineLimite, prochainsMois, taxeAReverser,
} from '@/lib/finances/reste'
import { tauxDe } from '@/lib/finances/reglages'
import { chargeCategory } from '@/lib/finances/categories'
import ScopeChip from '@/components/logements/ScopeChip'
import { MfPage, Tete } from '@/components/mf/mf'
import CompteNeuf from '../_ui/CompteNeuf'
import { dateLongue, eur, pct, signe } from '../_ui/ui'
import { Objectif, type Manquant } from './petits'
import OuPasse, { VraiReste, type Impot } from './OuPasse'
import QuestionConciergerie from './QuestionConciergerie'
import ARegarder, { type Alerte } from './ARegarder'
import ChaqueMois from './ChaqueMois'

const HREF = '/dashboard/finances/revenus'
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

export function duAu(a: string, b: string): string {
  const f = (d: string, mois: boolean) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', ...(mois ? { month: 'short' } : {}), timeZone: 'UTC' })
  return `${f(a, a.slice(0, 7) !== b.slice(0, 7))} au ${f(b, true)}`
}

export default function RevenusContent({ data, searchParams }: { data: FinanceData; searchParams: { periode?: string } }) {
  const { today, logements, reglages } = data
  const period = resolvePeriod(searchParams.periode, today)
  const year = Number(today.slice(0, 4))

  if (data.allLines.length === 0 && data.allCharges.length === 0 && data.occupation.length === 0) {
    return <CompteNeuf logement={data.logement ?? data.logements[0] ?? null} nom={data.scope.logement?.nom ?? data.choices[0]?.nom ?? null} today={today} />
  }

  // Logement géré pour un propriétaire : son argent se lit à part. En vue
  // « tous », seuls les logements de l'hôte et ses honoraires comptent.
  const gere = !!data.logement?.gere
  const geres = logements.filter(l => l.gere)
  const aMoi = (x: { logementId: string | null; logementNom: string }) => gere || !geres.length || !ficheDe(x, logements)?.gere
  const lines = data.lines.filter(aMoi), charges = data.charges.filter(aMoi), occupation = data.occupation.filter(aMoi)
  const chargesAVenir = data.chargesAVenir.filter(c => inScope(c, data.scope) && aMoi(c))
  const multi = !data.scope.logement && data.choices.length > 1

  const menages = menagesEstimes(occupation, charges, logements, reglages, period.start, period.end, today)
  const a = argentDe(lines, charges, period.start, period.end, today, menages.montant)
  const hono = honoraires(data.lines, logements, period.start, period.end, today)
  const t = totaux(lines, charges, [], period.start, period.end, today)

  // Un an plus tôt, comparé à date égale
  const prevP = previousYearPeriod(period), prevEnd = `${year - 1}${today.slice(4)}`
  const prev = totaux(lines, [], [], prevP.start, prevP.end < prevEnd ? prevP.end : prevEnd, prevEnd).revenus
  const evolution = prev > 0 && a.recu > 0 && period.key !== 'annee-1' ? (a.recu - prev) / prev : null

  // Les 12 barres : l'année affichée, ou les 12 derniers mois
  const anneeVue = period.mois ? Number(period.mois.slice(0, 4)) : Number(period.end.slice(0, 4))
  const mois = period.key === '12mois' ? monthsOf(period) : monthsOf({ ...periodOf('annee', today), start: `${anneeVue}-01-01`, end: `${anneeVue}-12-31` })
  const points = serieMensuelle(lines, charges, mois, today)
  const max = Math.max(1, ...points.map(p => p.revenus + p.aVenir))

  // Impôts : la base de l'année, répartie sur ce qui est affiché
  const fr = paysDesRecettes(data.allLines, logements, anneeVue).includes('FR')
    ? estimerFR({ lines: data.allLines, charges: data.allCharges, logements, year: anneeVue, today }) : null
  const portugal = lines.some(l => (ficheDe(l, logements)?.pays ?? 'FR').toUpperCase() === 'PT')
  const micro = microApplicable(data.allLines, logements, anneeVue)
  const baseAn = fr ? baseImposee(fr, micro) : 0
  const impot: Impot = {
    base: portugal || baseAn === null ? null : gere || !fr ? 0 : basePeriode({ base: baseAn, annee: data.allLines, vue: lines, logements, year: anneeVue, start: period.start, end: period.end, today }),
    micro,
    pourquoi: portugal ? 'Tes impôts au Portugal ne sont pas comptés ici : regarde Mon année.'
      : baseAn === null ? `Tu dépasses ${eur(SEUIL_LMP)} : l’Urssaf remplace les 18,6 %. Le montant dépend de ton statut, je ne te donne pas un faux chiffre.`
      : micro ? 'Au micro, une part de tes recettes n’est pas imposée.' : 'Au réel, tes dépenses et tes gros achats étalés sont déjà retirés.',
  }

  const vide = a.recu === 0 && a.plateformes === 0 && a.depenses === 0 && a.credit === 0 && hono === 0
  const anDernier = data.allLines.some(l => l.date.startsWith(String(year - 1)))

  // ─── À regarder ───
  const manquants: Manquant[] = data.occupation
    .filter(o => !o.avecMontant && o.depart <= today && o.arrivee >= `${year - 1}-01-01` && o.logementNom)
    .sort((x, y) => y.arrivee.localeCompare(x.arrivee)).slice(0, 40)
    .map(o => ({ logementNom: o.logementNom, arrivee: o.arrivee, depart: o.depart, canal: o.canal, canalNom: CANAL_LABEL[o.canal], dates: duAu(o.arrivee, o.depart) }))
  const vus = data.scope.logement ? (data.logement ? [data.logement] : []) : logements
  const alertes: Alerte[] = []
  for (const l of vus) if (l.gere && l.honorairesPct == null) alertes.push({ cle: `honoraires:${l.id}`, icone: 'proprietaire', titre: `Tes honoraires pour ${l.nom}`, texte: 'Écris ton pourcentage pour voir ce que tu gagnes.', lien: { href: `/dashboard/logements/${l.id}#proprietaire`, label: 'L’écrire' }, fermer: 'Ne plus le dire' })
  for (const l of vus) {
    const date = reglages.logements[l.id]?.taxeDate
    if (!date || daysBetween(today, date) > 45) continue
    const tx = taxeAReverser(data.allLines, l, reglages, today)
    if (tx.total > 0) alertes.push({ cle: `taxe:${l.id}`, icone: 'taxe', titre: 'Taxe de séjour à reverser', texte: `Environ ${eur(tx.total)} pour ${pl(tx.sejours.length, 'séjour')} en direct${multi ? ` à ${l.nom}` : ''}, ${date < today ? 'date passée depuis le' : 'avant le'} ${dateLongue(date)}.`, lien: { href: '/dashboard/finances/fiscalite#taxe', label: 'Voir le détail' } })
  }
  const dep = depenseInhabituelle(charges, today, reglages.fermees)
  if (dep) alertes.push({ cle: dep.cle, icone: 'hausse', titre: `${chargeCategory(dep.categorie).label} : plus que d’habitude`, texte: `${eur(dep.montant)} le ${dateLongue(dep.date)}, ${eur(dep.habitude)} d’habitude.`, fermer: 'C’est normal, ne plus le dire' })
  const frAn = anneeVue === year ? fr : estimerFR({ lines: data.allLines, charges: data.allCharges, logements, year, today })
  const lim = frAn && prochaineLimite(frAn)
  if (lim && !gere && lim.montant >= lim.plafond * 0.8) alertes.push({
    cle: `limite:${lim.cle}:${year}`, icone: 'limite', titre: `Tu approches de ${eur(lim.plafond)}`, fermer: 'Ne plus le dire', lien: { href: '/dashboard/finances/fiscalite', label: 'Voir ma limite' },
    texte: `${eur(lim.montant)} en ${year}, réservations comprises. ${lim.cle === 'urssaf' ? 'Au-dessus, tu paies l’Urssaf à la place des 18,6 %.' : 'Au-dessus deux années de suite, tu passes au réel.'}`,
  })

  // ─── Prochains mois ───
  const mo = gere ? [] : prochainsMois({ lines, charges: chargesAVenir, occupation, logements, reglages, today })
  const montrerMois = mo.some(m => m.sejours > 0 || m.credit > 0 || m.depenses > 0)
  const seul = data.logement ?? (logements.length === 1 ? logements[0] : null)
  const cn = coutsNuit(lines, charges, occupation, seul ? reglages.logements[seul.id] : undefined, today)
  const tauxMoyen = a.recu > 0 ? a.plateformes / a.recu : 0
  const parNuit = cn.prix ? cn.prix * (1 - tauxMoyen) - (cn.menage ?? 0) / cn.nuitsSejour - cn.energie : 0
  const creux = mo.reduce((x, y) => (y.reste < (x?.reste ?? 0) ? y : x), null as (typeof mo)[number] | null)
  const enPlus = creux && nuitsPourCombler(-creux.reste, parNuit)

  // ─── Rentabilité sur 12 mois ───
  const premier = [...lines.map(l => l.date), ...charges.map(c => c.date)].sort()[0] ?? today
  const an12 = argentDe(lines, charges, addDays(today, -364), today, today, menagesEstimes(occupation, charges, logements, reglages, addDays(today, -364), today, today).montant)
  const creditSansCapital = charges.find(c => c.categorie === 'credit' && c.capital == null && c.deductible)
  const repete = charges.some(c => c.frequence && ['credit', 'assurance', 'energie', 'abonnement'].includes(c.categorie))
  const objectifAn = today.slice(5, 7) === '12' ? year + 1 : year
  const journal = `/dashboard/finances/journal${searchParams.periode ? `?periode=${encodeURIComponent(searchParams.periode)}` : ''}`
  const chip = data.choices.length > 1 ? <ScopeChip choices={data.choices.map(c => ({ id: c.id, nom: c.nom }))} activeId={data.activeId} onGreen /> : null

  return (
    <MfPage>
      <section className="mf-c mf-hero">
        <div className="mf-ti">
          <nav className="mf-seg" aria-label="Période">
            <Link prefetch={false} scroll={false} href={`${HREF}?periode=mois`} className={period.mois === monthKey(today) ? 'on' : ''}>Ce mois-ci</Link>
            <Link prefetch={false} scroll={false} href={HREF} className={period.key === 'annee' ? 'on' : ''}>Cette année</Link>
            {anDernier && <Link prefetch={false} scroll={false} href={`${HREF}?periode=annee-1`} className={period.key === 'annee-1' ? 'on' : ''}>{year - 1}</Link>}
          </nav>
          {chip}
        </div>
        <div className="mf-hh">
          <div>
            {vide ? (
              <h1>{t.aVenir > 0 ? `${eur(t.aVenir)} déjà réservés ${period.label}` : `Rien reçu ${period.label} pour l’instant`}</h1>
            ) : gere ? (
              <>
                <div className="mf-lab">{cap(period.label)}, tes honoraires</div>
                <div className="mf-xl">{data.logement?.honorairesPct == null ? '?' : eur(hono)}</div>
                <p style={{ fontSize: 16 }}>{data.logement?.honorairesPct == null ? 'Écris ton pourcentage sur la fiche du logement.' : `${String(data.logement.honorairesPct).replace('.', ',')} % de ce qui reste après les plateformes. L’argent ${data.logement.proprietaire ? `de ${data.logement.proprietaire}` : 'du propriétaire'} n’est pas compté comme le tien.`}</p>
              </>
            ) : (
              <>
                <VraiReste avant={a.avantImpots} base={impot.base} plus={hono} periode={cap(period.label)} />
                <p style={{ fontSize: 16 }}>une fois payés {['les plateformes', 'tes dépenses', ...(a.credit > 0 ? ['ton crédit'] : []), ...(impot.base === null ? [] : ['tes impôts'])].join(', ').replace(/, ([^,]*)$/, ' et $1')}.{geres.length > 0 && multi ? ' L’argent de tes propriétaires n’est pas compté.' : ''}</p>
              </>
            )}
            {evolution !== null && Math.abs(evolution) >= 0.005 && <small style={{ display: 'block', marginTop: 6 }}>Tes voyageurs ont payé {pct(Math.abs(evolution))} de {evolution > 0 ? 'plus' : 'moins'} qu&apos;un an plus tôt.</small>}
          </div>
          <div className="mf-cols" role="group" aria-label="Payé par tes voyageurs, mois par mois">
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
      </section>

      <QuestionConciergerie logements={vus.filter(l => l.gereADemander).map(l => ({ id: l.id, nom: l.nom, proprietaire: l.proprietaire ?? '' }))} />

      <div className="mf-g21">
        {gere ? <PourProprietaire nom={data.logement!.proprietaire ?? 'Le propriétaire'} recu={a.recu} plateformes={a.plateformes} depenses={a.depenses + a.credit} honoraires={hono} />
          : !vide ? <OuPasse a={a} impot={impot} honoraires={hono} aEncaisser={t.aEncaisser} menages={menages} journal={journal} creditId={creditSansCapital?.serieId ?? null}
            taux={Object.fromEntries((['airbnb', 'booking', 'vrbo'] as const).map(c => [c, tauxDe(reglages, c) ?? undefined]))}
            logement={seul ? { id: seul.id, achat: reglages.logements[seul.id]?.achat ?? null, rapport12: an12.recu - an12.plateformes - an12.depenses, complet: daysBetween(premier, today) >= 360 } : null} />
          : <section className="mf-c"><Tete t="Où passe ton argent" /><small>Le détail s&apos;affichera avec ton premier séjour ou ta première dépense {period.label}.</small></section>}
        <div className="mf-st"><ARegarder manquants={manquants} alertes={alertes.filter(x => !reglages.fermees.includes(x.cle))} /></div>
      </div>

      {!repete && !gere && seul && !reglages.fermees.includes('chaque-mois') && <ChaqueMois logement={{ id: seul.id, nom: seul.nom }} today={today} />}

      {montrerMois && (
        <section className="mf-c">
          <Tete t="Tes trois prochains mois"><small>Avec ce qui est déjà réservé</small></Tete>
          <div className="mf-mo">{mo.map(m => (
            <div key={m.mois}>
              <span>{cap(monthLabel(m.mois).slice(0, -5))}</span>
              <span className={`mf-big${m.reste < 0 ? ' neg' : ''}`}>{signe(m.reste)}</span>
              <p><span>{m.sejours > 0 ? `${pl(m.sejours, 'séjour')} réservé${m.sejours > 1 ? 's' : ''}${m.sansPrix > 0 ? `, ${m.sansPrix} sans prix` : ''}` : 'Rien de réservé'}</span>{m.reserve > 0 && <b>{eur(m.reserve)}</b>}</p>
              {m.plateformes + m.depenses > 0 && <p><span>Plateforme et dépenses</span><b>{signe(-m.plateformes - m.depenses)}</b></p>}
              {m.credit > 0 && <p><span>Crédit</span><b>{signe(-m.credit)}</b></p>}
            </div>
          ))}</div>
          {creux && <p>En {monthLabel(creux.mois).slice(0, -5)}, il manque {eur(-creux.reste)}.{enPlus != null && enPlus <= 31 && <> <b style={{ fontWeight: 600 }}>{enPlus} nuit{enPlus > 1 ? 's' : ''} de plus</b> à ton prix habituel suffi{enPlus > 1 ? 'sent' : 't'}.</>}</p>}
        </section>
      )}

      {multi && <ParLogement data={data} period={period} />}
      {!!data.objectif && !gere && (() => {
        const o = totaux(lines, [], [], `${objectifAn}-01-01`, `${objectifAn}-12-31`, today)
        const b = totaux(lines, [], [], `${objectifAn - 1}-01-01`, `${objectifAn - 1}-12-31`, today)
        return <Objectif annee={objectifAn} objectif={data.objectif} realise={o.revenus} reserve={o.aVenir} base={b.revenus} logementId={data.logement?.id ?? null} editable={data.scope.logement ? !!data.logement : !logements.some(l => l.objectif)}
          aide={data.scope.logement ? 'Crée la fiche de ce logement pour lui donner un objectif.' : 'Chaque logement a son objectif. Choisis un logement plus haut pour changer le sien.'} />
      })()}
      <p className="mf-note">Un séjour compte le jour de l&apos;arrivée, au prix payé par le voyageur, sans la caution. Tes gros achats étalés sur plusieurs années ne sont pas dans tes dépenses : ils servent pour tes impôts.</p>
    </MfPage>
  )
}

function PourProprietaire({ nom, recu, plateformes, depenses, honoraires: h }: { nom: string; recu: number; plateformes: number; depenses: number; honoraires: number }) {
  return (
    <section className="mf-c">
      <Tete t={`Pour ${nom}`} />
      <div>
        {[['Payé par les voyageurs', recu], ['Plateformes', -plateformes], ['Dépenses', -depenses], ['Tes honoraires', -h]].filter(([, n]) => n !== 0).map(([l, n]) => <div className="mf-li" key={l}><span className="mf-x">{l}</span><b>{signe(n as number)}</b></div>)}
        <div className="mf-li"><span className="mf-x" style={{ fontWeight: 600 }}>Il lui revient</span><b style={{ font: '400 23px var(--font-fraunces), serif' }}>{signe(recu - plateformes - depenses - h)}</b></div>
      </div>
      <small>Si c&apos;est toi qui paies les dépenses notées pour lui.</small>
    </section>
  )
}

function ParLogement({ data, period }: { data: FinanceData; period: Period }) {
  const rows = data.choices.map(c => {
    const scope = { logement: { id: c.id.startsWith('virtual:') ? null : c.id, nom: c.nom } }
    const l = data.allLines.filter(x => inScope(x, scope))
    const ch = data.allCharges.filter(x => inScope(x, scope)), oc = data.occupation.filter(o => inScope(o, scope))
    const a = argentDe(l, ch, period.start, period.end, data.today, menagesEstimes(oc, ch, data.logements, data.reglages, period.start, period.end, data.today).montant)
    const fiche = data.logements.find(x => x.id === c.id)
    const occ = perfStats(l, oc, 1, period.start, period.end, data.today).occupation
    return { ...c, a, occ, fiche, hono: honoraires(l, data.logements, period.start, period.end, data.today) }
  }).sort((x, y) => y.a.avantImpots - x.a.avantImpots)
  const max = Math.max(1, ...rows.map(r => r.a.avantImpots))
  const geres = rows.some(r => r.fiche?.gere)
  return (
    <section className="mf-c">
      <Tete t="Logement par logement"><small>{cap(period.label)}, avant impôts{geres ? ', propriétaire compris' : ''}</small></Tete>
      <div>
        {rows.map(r => (
          <Link prefetch={false} key={r.id} className="mf-li" href={`/dashboard/finances/logement/${encodeURIComponent(r.id)}`}>
            <span className="mf-ic"><House size={19} /></span>
            <span className="mf-x">{r.nom}<small>{r.fiche?.gere ? `${r.fiche.proprietaire ?? 'Un propriétaire'}${r.hono > 0 ? `, ${eur(r.hono)} d’honoraires` : ''}` : `${eur(r.a.recu)} reçus, ${pct(r.occ)} loué`}</small></span>
            <span className="mf-br mf-pc" style={{ flex: 1.2 }} aria-hidden><i style={{ width: `${Math.max(0, r.a.avantImpots / max) * 100}%`, background: r.fiche?.gere ? '#A9D0C3' : undefined }} /></span>
            <b style={{ minWidth: 78, textAlign: 'right' }}>{signe(r.a.avantImpots)}</b><CaretRight size={15} />
          </Link>
        ))}
      </div>
    </section>
  )
}
