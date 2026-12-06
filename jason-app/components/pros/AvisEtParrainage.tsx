// Espace pro (06/12/2026) : avis vérifiés reçus et bloc « Parrainage ».
// Rendu serveur sous Ma fiche (photographe, ménage, dépannage).
import { Suspense } from 'react'
import { avisDuPro } from '@/lib/avis/serveur'
import { etatParrainage } from '@/lib/parrainage/serveur'
import type { ProKind } from '@/lib/pros/metiers'
import AvisRecus from './AvisRecus'
import ParrainageBloc from './ParrainageBloc'

async function Contenu({ kind, ficheId, apercu }: { kind: ProKind; ficheId: string; apercu: boolean }) {
  const [avis, parrainage] = await Promise.all([avisDuPro(kind, ficheId), etatParrainage(kind, ficheId).catch(() => null)])
  return (
    <div style={{ padding: '0 var(--dash-page-px) 40px', width: '100%', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 16, alignItems: 'start' }}>
      {parrainage && <ParrainageBloc etat={parrainage} />}
      <AvisRecus avis={avis.filter(a => a.statut !== 'retire')} lectureSeule={apercu} />
    </div>
  )
}

export default function AvisEtParrainage(props: { kind: ProKind; ficheId: string; apercu?: boolean }) {
  return (
    <Suspense fallback={null}>
      <Contenu kind={props.kind} ficheId={props.ficheId} apercu={!!props.apercu} />
    </Suspense>
  )
}
