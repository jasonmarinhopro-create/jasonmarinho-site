import 'server-only'
// Situation et biens du compte connecté, avec les repères de marché : lu par
// les quatre pages de l'espace investisseur.
import { createClient } from '@/lib/supabase/server'
import { ailleurs, marcheDe } from './marche'
import type { Bien, Marche, Points, PretEssaye, Situation } from './calcul'

export interface BienEtMarche { bien: Bien; marche: Marche | null; ailleurs: ReturnType<typeof ailleurs> }

export async function chargerAchat(userId: string): Promise<{ situation: Situation | null; biens: BienEtMarche[]; indisponible: boolean }> {
  const supabase = await createClient()
  const [sit, proj] = await Promise.all([
    supabase.from('investor_situation').select('statut, a_deux, revenus, credits, loyer, epargne, a_garder, duree, taux, vu_le').eq('user_id', userId).maybeSingle(),
    supabase.from('investor_projects')
      .select('id, nom, ville, code_insee, type_logement, nb_chambres, surface_m2, dpe, prix_achat, travaux, charges_mois, prix_nuit, nuits_an, loyer_lld, points, vise, logement_id, snapshot')
      .eq('user_id', userId).order('created_at', { ascending: false }),
  ])
  // Date de visite : la situation est effacée après 12 mois sans passage
  if (sit.data && Date.now() - Date.parse(sit.data.vu_le as string) > 86_400_000) {
    await supabase.from('investor_situation').update({ vu_le: new Date().toISOString() }).eq('user_id', userId)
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
      pret: (p.snapshot as { pret?: PretEssaye } | null)?.pret ?? null,
    }
    return { bien, marche: marcheDe(bien.code_insee, bien.chambres), ailleurs: ailleurs(bien.code_insee, bien.chambres) }
  })
  return { situation, biens, indisponible: !!proj.error || !!sit.error }
}
