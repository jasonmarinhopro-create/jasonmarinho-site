import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { loadTrafic, loadPartenaires } from '@/lib/visibility/trafic-load'
import { parseVisRub } from '@/lib/visibility/trafic'
import { parseDuree, type Duree } from '@/lib/visibility/semaines'
import { loadCockpitTraffic } from '@/lib/acquisition/load'
import { parisToday } from '@/lib/stripe/deposit-window'
import { perfTimer } from '@/lib/perf/server-timing'
import Cadre from '../_trafic/Cadre'
import PartenairesTab from './PartenairesTab'
import AnalysesCard from './AnalysesCard'

// Trafic & SEO (26/12/2026, maquette validée par Jason) : un accueil en
// cartes commun à visibilite, provenance et indexation ; ici l'accueil, les
// conseils et les rubriques de Google. Calculs : lib/visibility/trafic.ts.
export const metadata = { title: 'Trafic & SEO, Admin' }
export const dynamic = 'force-dynamic'
// Première lecture de Google : jusqu'à ~20 s (ensuite en cache)
export const maxDuration = 60

export default async function VisibilitePage({ searchParams }: { searchParams: { periode?: string; onglet?: string; detail?: string } }) {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  if (profile.role !== 'admin') redirect('/dashboard')

  const rub = parseVisRub(searchParams.onglet)
  const duree = parseDuree(searchParams.periode)
  const today = parisToday()
  const t = perfTimer('/dashboard/admin/visibilite')
  const d = await loadTrafic(duree, today)
  t.done()

  const detail = searchParams.detail === '1'

  // Tout part en une fois : changer de rubrique ne rappelle plus le serveur.
  // Ventes des partenaires et analyses : lues seulement quand on les demande.
  return (
    <Cadre rub={rub} tout={d} direct={rub === 'ensemble' ? <Suspense fallback="En direct"><EnDirect /></Suspense> : undefined}>
      {detail && rub === 'partenaires' && <div className="tf-outil" id="detail"><Suspense fallback={<p className="tf-c tf-txt">Lecture des ventes…</p>}><DetailPartenaires duree={duree} today={today} /></Suspense></div>}
      {detail && rub === 'pages' && <div className="tf-outil" id="detail"><Suspense fallback={<p className="tf-c tf-txt">Lecture…</p>}><AnalysesCard outil="airbnb" /><AnalysesCard outil="gbp" /></Suspense></div>}
    </Cadre>
  )
}

/** Même lecture (gardée en mémoire) que l'accueil de l'admin */
async function EnDirect() {
  const n = (await loadCockpitTraffic().catch(() => null))?.today.liveNow
  return <>{n ? `${n} ${n > 1 ? 'personnes' : 'personne'} en direct` : 'En direct'}</>
}

async function DetailPartenaires({ duree, today }: { duree: Duree; today: string }) {
  const v = await loadPartenaires(duree, today)
  if (!v.partenaires) return <p className="tf-txt">Détail indisponible pour l’instant.</p>
  return <PartenairesTab d={v.partenaires} clicksOk={v.affClicks.ok} clicksError={v.affClicks.ok ? undefined : v.affClicks.error} gscOk={v.gsc.ok} />
}
