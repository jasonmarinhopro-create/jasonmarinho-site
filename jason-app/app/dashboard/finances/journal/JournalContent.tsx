import type { FinanceData } from '@/lib/finances/load'
import { resolvePeriod, periodOf, inRange, PERIOD_KEYS, CANAL_LABEL } from '@/lib/finances/engine'
import PeriodPicker from '../_ui/PeriodPicker'
import { eur } from '../_ui/ui'
import ScopeChip from '@/components/logements/ScopeChip'
import { MfPage } from '@/components/mf/mf'
import JournalView, { type JournalRow } from './JournalView'

const FREQUENCE_LABEL = { mensuelle: 'Chaque mois', trimestrielle: 'Chaque trimestre', annuelle: 'Chaque année' } as const


export default function JournalContent({ data, searchParams }: { data: FinanceData; searchParams: { periode?: string; importer?: string; filtre?: string; ouvrir?: string } }) {
  const period = resolvePeriod(searchParams.periode, data.today)

  // Dépense à ouvrir (« L'ajouter » depuis Mon argent) : même hors de la période
  const cible = searchParams.ouvrir ? data.allCharges.filter(c => c.serieId === searchParams.ouvrir).slice(0, 1).map(c => c.id) : []
  const rows: JournalRow[] = [
    ...data.lines
      .filter(l => inRange(l.date, period.start, period.end))
      .map(l => ({
        key: `r:${l.id}`,
        type: 'revenu' as const,
        kind: l.kind,
        sourceId: l.sourceId,
        date: l.date,
        label: l.label,
        detail: l.detail,
        logementNom: l.logementNom,
        canal: CANAL_LABEL[l.canal],
        montant: l.brut,
        commission: l.commission,
        commissionEstimee: l.commissionEstimee,
        commissionNotee: l.commissionNotee,
        statut: l.statut,
        horsRevenus: l.horsRevenus,
        aDeclarer: l.aDeclarer,
        voyageurId: l.voyageurId,
      })),
    ...data.charges
      .filter(c => inRange(c.date, period.start, period.end) || cible.includes(c.id))
      .map(c => ({
        key: `c:${c.id}`,
        type: 'charge' as const,
        kind: 'charge' as const,
        sourceId: c.serieId,
        date: c.date,
        label: c.description || '',
        detail: [
          c.frequence ? FREQUENCE_LABEL[c.frequence] : null,
          c.dureeAmortissement ? `Amorti sur ${c.dureeAmortissement} an${c.dureeAmortissement > 1 ? 's' : ''}` : null,
          c.deductible ? null : 'Non déductible',
        ].filter(Boolean).join(' · ') || null,
        frequence: c.frequence,
        prevue: c.prevue,
        debut: c.debut,
        dateFin: c.dateFin,
        logementNom: c.logementNom,
        montant: c.montant,
        categorie: c.categorie,
        deductible: c.deductible,
        dureeAmortissement: c.dureeAmortissement,
        capital: c.capital,
        facture: !!c.facture,
      })),
  ].sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key))

  // Totaux de la période : reçu et payé à ce jour (cautions, séjours à venir et échéances prévues exclus)
  const entrees = rows.reduce((n, r) => n + (r.type === 'revenu' && !r.horsRevenus && r.statut !== 'a_venir' ? r.montant : 0), 0)
  const sorties = rows.reduce((n, r) => n + (r.type === 'charge' && !r.prevue ? r.montant + (r.capital ?? 0) : 0), 0)

  const logementNoms = [...new Set([
    ...data.choices.map(c => c.nom),
    ...data.logements.map(l => l.nom),
  ])].filter(Boolean)

  return (
    <MfPage>
      {data.choices.length > 1 && <ScopeChip choices={data.choices.map(c => ({ id: c.id, nom: c.nom }))} activeId={data.activeId} />}
      <JournalView
        rows={rows}
        today={data.today}
        logementNoms={logementNoms}
        logements={data.logements.map(l => ({ id: l.id, nom: l.nom }))}
        defaultLogement={data.scope.logement?.nom ?? (logementNoms.length === 1 ? logementNoms[0] : '')}
        showLogement={!data.scope.logement}
        periodLabel={period.label}
        periodPicker={<PeriodPicker current={period.key === 'mois' && period.mois !== data.today.slice(0, 7) ? null : period.key} options={PERIOD_KEYS.map(k => ({ key: k, short: periodOf(k, data.today).short }))} />}
        resume={rows.length > 0 ? <span className="mf-p">{period.label.charAt(0).toUpperCase() + period.label.slice(1)}, <b style={{ color: 'var(--accent-text)' }}>+ {eur(entrees)}</b> reçus{sorties > 0 && <> et <b style={{ color: 'var(--text)' }}>− {eur(sorties)}</b> payés</>}.</span> : <span />}
        openImport={searchParams.importer === '1'}
        filtre={searchParams.filtre}
        ouvrir={searchParams.ouvrir}
      />
    </MfPage>
  )
}

