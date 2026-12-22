import type { FinanceData } from '@/lib/finances/load'
import { parsePeriod, periodOf, inRange, PERIOD_KEYS, CANAL_LABEL } from '@/lib/finances/engine'
import PeriodPicker from '../_ui/PeriodPicker'
import { ui, Card, COLORS, eur } from '../_ui/ui'
import JournalView, { type JournalRow } from './JournalView'

const FREQUENCE_LABEL = { mensuelle: 'Chaque mois', trimestrielle: 'Chaque trimestre', annuelle: 'Chaque année' } as const


export default function JournalContent({ data, searchParams }: { data: FinanceData; searchParams: { periode?: string; importer?: string } }) {
  const period = periodOf(parsePeriod(searchParams.periode), data.today)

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
        statut: l.statut,
        horsRevenus: l.horsRevenus,
        aDeclarer: l.aDeclarer,
        voyageurId: l.voyageurId,
      })),
    ...data.charges
      .filter(c => inRange(c.date, period.start, period.end))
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
      })),
  ].sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key))

  // Totaux de la période (cautions exclues des entrées, comme partout)
  const entrees = rows.reduce((n, r) => n + (r.type === 'revenu' && !r.horsRevenus ? r.montant : 0), 0)
  const sorties = rows.reduce((n, r) => n + (r.type === 'charge' ? r.montant : 0), 0)

  const logementNoms = [...new Set([
    ...data.choices.map(c => c.nom),
    ...data.logements.map(l => l.nom),
  ])].filter(Boolean)

  return (
    <div style={ui.page}>
      {/* Bloc 1 (30/11/2026, même logique que Revenus) : ce qui est entré et
          sorti sur la période, en une phrase ; la période au même endroit. */}
      <Card>
        <div style={st.controls}>
          <span style={st.scopeName}>{data.scope.logement?.nom ?? 'Tous tes logements'}</span>
          <PeriodPicker current={period.key} options={PERIOD_KEYS.map(k => ({ key: k, short: periodOf(k, data.today).short }))} />
        </div>
        <h2 style={st.sentence}>
          {rows.length === 0
            ? <>Rien d&apos;enregistré {period.label} pour l&apos;instant.</>
            : <>{period.label.charAt(0).toUpperCase() + period.label.slice(1)}, <em style={{ ...st.em, color: COLORS.revenus }}>+ {eur(entrees)}</em> de recettes et <em style={{ ...st.em, color: COLORS.charges }}>− {eur(sorties)}</em> de dépenses.</>}
        </h2>
      </Card>
      <JournalView
        rows={rows}
        today={data.today}
        logementNoms={logementNoms}
        logements={data.logements.map(l => ({ id: l.id, nom: l.nom }))}
        defaultLogement={data.scope.logement?.nom ?? (logementNoms.length === 1 ? logementNoms[0] : '')}
        showLogement={!data.scope.logement}
        periodLabel={period.label}
        openImport={searchParams.importer === '1'}
      />
    </div>
  )
}

const st: Record<string, React.CSSProperties> = {
  controls: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 18 },
  scopeName: { fontSize: 13.5, fontWeight: 600, color: 'var(--text-2)' },
  sentence: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(22px, 2.6vw, 30px)', lineHeight: 1.25, margin: 0, color: 'var(--text)', maxWidth: '36ch', textWrap: 'balance' } as React.CSSProperties,
  em: { fontStyle: 'normal' },
}
