import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { loadTrafic, loadPartenaires } from '@/lib/visibility/trafic-load'
import { parseVisRub, type TraficData } from '@/lib/visibility/trafic'
import { parseDuree, type Duree } from '@/lib/visibility/semaines'
import { parisToday } from '@/lib/stripe/deposit-window'
import { perfTimer } from '@/lib/perf/server-timing'
import Cadre from '../_trafic/Cadre'
import Accueil from '../_trafic/Accueil'
import RubriqueVue from '../_trafic/RubriqueVue'
import { Conseils } from '../_trafic/parts'
import PartenairesTab from './PartenairesTab'
import AnalysesCard from './AnalysesCard'

// Trafic & SEO (26/12/2026, maquette validée par Jason) : un menu de rubriques
// commun à visibilite, provenance et indexation ; ici la vue d'ensemble, les
// conseils et les rubriques de Google. Calculs : lib/visibility/trafic.ts.
export const metadata = { title: 'Trafic & SEO, Admin' }
export const dynamic = 'force-dynamic'
// Première lecture de Google : jusqu'à ~20 s (ensuite en cache)
export const maxDuration = 60

export default async function VisibilitePage({ searchParams }: { searchParams: { periode?: string; onglet?: string } }) {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  if (profile.role !== 'admin') redirect('/dashboard')

  const rub = parseVisRub(searchParams.onglet)
  const duree = parseDuree(searchParams.periode)
  const today = parisToday()
  const t = perfTimer('/dashboard/admin/visibilite')
  const d = await loadTrafic(duree, today)
  t.done()

  return <Cadre d={d} rub={rub}><Contenu d={d} rub={rub} duree={duree} today={today} /></Cadre>
}

function Contenu({ d, rub, duree, today }: { d: TraficData; rub: ReturnType<typeof parseVisRub>; duree: Duree; today: string }) {
  if (rub === 'ensemble') return <Accueil d={d} />
  if (rub === 'conseils') {
    return (
      <section className="tf-c tf-12">
        <h1 className="tf-t">Mes conseils</h1>
        <p className="tf-txt">{d.conseils.length ? 'Du plus utile au moins urgent. Chacun vient d’un chiffre de la période.' : 'Rien d’urgent sur la période. Regarde sur 4 semaines pour un avis plus large.'}</p>
        {d.conseils.length > 0 && <div style={{ marginTop: 16 }}><Conseils l={d.conseils} tous /></div>}
      </section>
    )
  }
  const r = d.rubriques[rub]
  return (
    <>
      {r ? <RubriqueVue key={`${rub}-${duree}`} r={r} conseil={d.conseils.find(c => c.rub === rub)} /> : <p className="tf-txt tf-12">Cette rubrique attend une réponse. Réessaie dans quelques minutes.</p>}
      {rub === 'partenaires' && (
        <details className="tf-c tf-12 tf-pli">
          <summary>Le détail : ventes, pages et besoins</summary>
          <div><Suspense fallback={<p className="tf-txt">Lecture des ventes…</p>}><DetailPartenaires duree={duree} today={today} /></Suspense></div>
        </details>
      )}
      {rub === 'pages' && (
        <details className="tf-c tf-12 tf-pli">
          <summary>Mes deux analyses gratuites : annonce Airbnb et fiche Google</summary>
          <div><Suspense fallback={<p className="tf-txt">Lecture…</p>}><AnalysesCard outil="airbnb" /><AnalysesCard outil="gbp" /></Suspense></div>
        </details>
      )}
    </>
  )
}

async function DetailPartenaires({ duree, today }: { duree: Duree; today: string }) {
  const v = await loadPartenaires(duree, today)
  if (!v.partenaires) return <p className="tf-txt">Détail indisponible pour l’instant.</p>
  return <PartenairesTab d={v.partenaires} clicksOk={v.affClicks.ok} clicksError={v.affClicks.ok ? undefined : v.affClicks.error} gscOk={v.gsc.ok} />
}
