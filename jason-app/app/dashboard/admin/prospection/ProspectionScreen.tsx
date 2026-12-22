// Écran complet de Admin → Prospection, sans accès aux données : rendu par
// page.tsx. Conteneur des pages du dashboard (règle « Trois blocs »).

import type { EchangeRow } from '@/lib/outreach/echanges'
import ProspectionView from './ProspectionView'
import type { BacklinkRow, ContactRow, MailConfig, SendRow, SequenceRow, SettingsRow, Stats } from './shared'
import type { FichesAdmin } from '@/lib/revendication/service'

export default function ProspectionScreen(props: { sequences: SequenceRow[]; contacts: ContactRow[]; settings: SettingsRow; config: MailConfig; stats: Stats; today: string; sends: SendRow[]; fiches?: FichesAdmin | null; backlinks?: BacklinkRow[] | null; echanges?: EchangeRow[] | null }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '20px var(--dash-page-px) 48px', width: '100%', boxSizing: 'border-box' }}>
      <ProspectionView sequences={props.sequences} contacts={props.contacts} settings={props.settings} config={props.config} today={props.today} sends={props.sends} fiches={props.fiches ?? null} stats={props.stats} backlinks={props.backlinks ?? null} echanges={props.echanges ?? null} />
    </div>
  )
}
