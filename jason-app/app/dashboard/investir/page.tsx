import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { ailleurs, marcheDe } from '@/lib/investor/marche'
import { ONGLETS, type Bien, type Onglet, type Points, type Situation } from '@/lib/investor/calcul'
import MonAchat, { type BienEtMarche } from './MonAchat'

export const metadata = { title: 'Mon achat, Guidhôte' }
export const dynamic = 'force-dynamic'

// Espace investisseur, refonte du 25/12/2026 (maquette validée par Jason) :
// situation, budget, biens étudiés, ce qu'ils peuvent rapporter, passage en
// hôte. Doc : docs/claude/espace-hote.md, « Espace investisseur ».
export default async function InvestirPage({ searchParams }: { searchParams: { onglet?: string } }) {
  const profile = await getProfile(), onglet = searchParams.onglet
  if (!profile?.userId) redirect('/auth/login')
  const supabase = await createClient()
  const [sit, proj] = await Promise.all([
    supabase.from('investor_situation').select('statut, a_deux, revenus, credits, loyer, epargne, a_garder, duree, taux, vu_le').eq('user_id', profile.userId).maybeSingle(),
    supabase.from('investor_projects')
      .select('id, nom, ville, code_insee, type_logement, nb_chambres, surface_m2, dpe, prix_achat, travaux, charges_mois, prix_nuit, nuits_an, loyer_lld, points, vise, logement_id')
      .eq('user_id', profile.userId).order('created_at', { ascending: false }),
  ])
  // Date de visite : la situation est effacée après 12 mois sans passage
  if (sit.data && Date.now() - Date.parse(sit.data.vu_le as string) > 86_400_000) {
    await supabase.from('investor_situation').update({ vu_le: new Date().toISOString() }).eq('user_id', profile.userId)
  }
  const s = sit.data
  const situation: Situation | null = s ? {
    statut: s.statut === 'independant' ? 'independant' : 'salarie', a_deux: !!s.a_deux, revenus: s.revenus, credits: s.credits, loyer: s.loyer,
    epargne: s.epargne, a_garder: s.a_garder, duree: s.duree, taux: s.taux === null ? null : Number(s.taux),
  } : null
  const biens: BienEtMarche[] = (proj.data ?? []).map(p => {
    const bien: Bien = {
      id: p.id, nom: p.nom, ville: p.ville ?? '', code_insee: p.code_insee, type: p.type_logement === 'maison' ? 'maison' : 'appartement',
      chambres: p.nb_chambres ?? 1, surface: p.surface_m2, dpe: p.dpe, prix: p.prix_achat ?? 0, travaux: p.travaux ?? 0, charges: p.charges_mois,
      prix_nuit: p.prix_nuit, nuits_an: p.nuits_an, loyer_lld: p.loyer_lld, points: (p.points ?? {}) as Points, vise: !!p.vise, logement_id: p.logement_id,
    }
    return { bien, marche: marcheDe(bien.code_insee, bien.chambres), ailleurs: ailleurs(bien.code_insee, bien.chambres) }
  })
  return <MonAchat situation={situation} biens={biens} depart={ONGLETS.includes(onglet as Onglet) ? onglet as Onglet : 'projet'} indisponible={!!proj.error || !!sit.error} />
}
