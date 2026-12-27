'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { nouvelleAdresse } from '@/lib/nav/anciens-outils'
import Attente from '../loading'

/** Ancienne page d'outil : envoie vers la nouvelle, ancre et paramètres gardés */
export default function Renvoi({ page }: { page: string }) {
  const router = useRouter()
  useEffect(() => { router.replace(nouvelleAdresse(page, window.location.search, window.location.hash)) }, [router, page])
  return <Attente />
}
