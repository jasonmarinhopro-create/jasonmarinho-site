import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { chargerAchat } from '@/lib/investor/charger'
import { ONGLETS, type Onglet } from '@/lib/investor/calcul'
import MonAchat from './MonAchat'

export const metadata = { title: 'Mon achat, Guidhôte' }
export const dynamic = 'force-dynamic'

// Espace investisseur, refonte du 25/12/2026 (maquette validée par Jason) :
// situation, budget, biens étudiés, ce qu'ils peuvent rapporter, passage en
// hôte. Doc : docs/claude/espace-hote.md, « Espace investisseur ».
export default async function InvestirPage({ searchParams }: { searchParams: { onglet?: string } }) {
  const profile = await getProfile(), onglet = searchParams.onglet
  if (!profile?.userId) redirect('/auth/login')
  const { situation, biens, indisponible } = await chargerAchat(profile.userId)
  return <MonAchat situation={situation} biens={biens} depart={ONGLETS.includes(onglet as Onglet) ? onglet as Onglet : 'projet'} indisponible={indisponible} />
}
