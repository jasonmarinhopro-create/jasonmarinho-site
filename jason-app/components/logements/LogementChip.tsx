import { getActiveProperty } from '@/lib/queries/active-property'
import ScopeChip from './ScopeChip'

/** Pastille du logement affiché. Rien pour un hôte qui n'a qu'un logement. */
export default async function LogementChip({ onGreen }: { onGreen?: boolean }) {
  const { propertyId, allProperties } = await getActiveProperty()
  if (allProperties.length <= 1) return null
  return <ScopeChip choices={allProperties.map(p => ({ id: p.id, nom: p.nom }))} activeId={propertyId} onGreen={onGreen} />
}
