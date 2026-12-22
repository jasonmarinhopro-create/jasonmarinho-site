import ProAccueil from '@/components/pros/accueil/ProAccueil'

export const metadata = { title: 'Accueil, Photographe' }
export const dynamic = 'force-dynamic'

export default function Page() {
  return <ProAccueil kind="photographer" />
}
