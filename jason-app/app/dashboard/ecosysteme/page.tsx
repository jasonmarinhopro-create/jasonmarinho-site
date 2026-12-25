import { BESOINS, CONSEILS } from '@/lib/ecosysteme/besoins'
import PartenairesView from './PartenairesView'

export default function PartenairesPage() {
  return <PartenairesView besoins={BESOINS} conseils={CONSEILS} />
}
