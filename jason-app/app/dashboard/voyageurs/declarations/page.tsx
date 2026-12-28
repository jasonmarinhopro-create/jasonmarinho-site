import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import type { PendingDeclaration } from '@/components/dashboard/DeclarationsWidget'
import DeclarationsView, { type DoneDeclaration } from './DeclarationsView'

export const metadata = { title: 'Déclarations voyageurs' }

// Déclarations obligatoires (fiche de police FR, SIBA PT…) : accès fixe
// depuis Mes voyageurs (sept. 2026). Avant, elles n'apparaissaient que dans
// le widget de l'accueil, qui disparaît une fois tout déclaré : impossible
// de retrouver une fiche de police déjà faite (à conserver 6 mois en France).
export default async function DeclarationsPage() {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  if (!profile) return null

  const since = new Date(Date.now() - 180 * 86_400_000).toISOString().slice(0, 10)
  const [{ data: pending }, { data: history }] = await Promise.all([
    supabase
      .from('guest_declarations')
      .select('id, voyageur_id, voyageur_nom, voyageur_nationalite, logement_nom, logement_pays, date_arrivee, deadline_at')
      .eq('user_id', profile.userId)
      .eq('statut', 'a_faire')
      .order('deadline_at')
      .limit(100),
    supabase
      .from('guest_declarations')
      .select('id, voyageur_id, voyageur_nom, voyageur_nationalite, logement_nom, logement_pays, date_arrivee, statut, declared_at')
      .eq('user_id', profile.userId)
      .in('statut', ['faite', 'ignoree'])
      .gte('date_arrivee', since)
      .order('date_arrivee', { ascending: false })
      .limit(200),
  ])

  // Lien d'arrivée de chaque voyageur, à copier ou renvoyer depuis la ligne
  const ids = [...new Set((pending ?? []).map(d => d.voyageur_id).filter((x): x is string => !!x))]
  const { data: voyageurs } = ids.length
    ? await supabase.from('voyageurs').select('id, prenom, telephone, email, checkin_token, checkin_completed_at').eq('user_id', profile.userId).in('id', ids)
    : { data: [] }
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://app.guidhote.fr'
  const parId = new Map((voyageurs ?? []).map(v => [v.id as string, v]))
  const todo = (pending ?? []).map((d): PendingDeclaration => {
    const v = d.voyageur_id ? parId.get(d.voyageur_id) : undefined
    return { ...d, prenom: v?.prenom ?? null, telephone: v?.telephone ?? null, email: v?.email ?? null, lien: v?.checkin_token ? `${appUrl}/checkin/${v.checkin_token}` : null, lien_rempli: v?.checkin_completed_at ?? null }
  })
  return <DeclarationsView hote={profile.full_name?.trim().split(/\s+/)[0] || null} todo={todo} done={(history ?? []) as DoneDeclaration[]} />
}
