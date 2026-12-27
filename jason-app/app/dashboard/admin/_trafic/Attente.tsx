'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { rubDeAdresse } from '@/lib/visibility/trafic'
import { parseDuree } from '@/lib/visibility/semaines'
import Cadre, { memoire } from './Cadre'

/** Pendant qu'une des 3 pages se charge : la rubrique déjà lisible. */
export default function Attente({ children }: { children: React.ReactNode }) {
  const chemin = usePathname(), params = useSearchParams()
  const but = rubDeAdresse(`${chemin}?${params}`)
  const { tout } = memoire
  if (!but || !tout || tout.duree !== parseDuree(params.get('periode') ?? undefined)) return <>{children}</>
  return <Cadre tout={tout} rub={but.rub} enAttente />
}
