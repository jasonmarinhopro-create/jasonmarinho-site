'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { rubDeAdresse } from '@/lib/visibility/trafic'
import { parseDuree } from '@/lib/visibility/semaines'
import Cadre, { memoire } from './Cadre'

/** Pendant qu'une des 3 pages se charge : même menu, même place, rubrique déjà lisible. */
export default function Attente({ children }: { children: React.ReactNode }) {
  const chemin = usePathname(), params = useSearchParams()
  const but = rubDeAdresse(`${chemin}?${params}`)
  const { c, tout } = memoire
  if (!but || !c || !tout || c.duree !== parseDuree(params.get('periode') ?? undefined)) return <>{children}</>
  return <Cadre c={c} tout={tout} rub={but.rub} enAttente />
}
