// Page serveur « Trouver des clients » commune aux 3 métiers (07/11/2026) :
// la fiche du pro (prénom, ville, lien public), ses groupes rejoints et les
// groupes de son métier. Client utilisateur : la RLS limite la lecture à sa
// propre fiche et à ses adhésions ; la liste des groupes vient du cache public.
import { redirect } from 'next/navigation'
import type { FicheApercu } from '@/lib/pros/apercu'
import { getServiceClient } from '@/lib/supabase/service'
import { createClient } from '@/lib/supabase/server'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { getCachedCommunityGroups } from '@/lib/queries/cache'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { ficheShareUrl, groupsFor } from '@/lib/pros/groupes-clients'
import { isLegacyPhoto, thumbPath, PORTFOLIO_BUCKET } from '@/lib/pros/fiche-vitrine'
import TrouverClients from './TrouverClients'

export default async function TrouverClientsPage({ kind, apercu }: { kind: ProKind; apercu?: FicheApercu }) {
  const m = METIERS[kind]
  const user = await getAuthIdentity()
  if (!user) redirect(`/auth/login?as=${m.slug}`)

  // Vue admin : fiche et groupes de ce pro (accès vérifié par ApercuPro)
  const supabase = apercu ? getServiceClient() : await createClient()
  const userId = apercu ? apercu.user_id ?? '00000000-0000-0000-0000-000000000000' : user.id
  const [proRes, memRes, allGroups] = await Promise.all([
    supabase.from(m.table).select('id, slug, ville, pseudo, full_name, status, is_public, portfolio_photos').eq(apercu ? 'id' : 'user_id', apercu ? apercu.id : user.id).maybeSingle(),
    supabase.from('user_community_memberships').select('group_id, status').eq('user_id', userId),
    getCachedCommunityGroups(),
  ])
  const pro = proRes.data as { id: string; slug: string | null; ville: string | null; pseudo: string | null; full_name: string | null; status: string | null; is_public: boolean | null; portfolio_photos: unknown } | null
  if (!pro) redirect(m.espace)

  const memberships: Record<string, 'joined' | 'dismissed'> = {}
  for (const r of (memRes.data ?? []) as Array<{ group_id: string; status: string }>) {
    if (r.status === 'joined' || r.status === 'dismissed') memberships[r.group_id] = r.status
  }
  const groups = groupsFor(allGroups, m.slug).map(g => ({
    id: g.id, name: g.name, description: g.description ?? '', members_count: g.members_count ?? 0, tag: g.tag,
  }))
  const online = pro.status === 'active' && pro.is_public !== false
  const prenom = (pro.pseudo || pro.full_name || '').trim().split(/\s+/)[0] || null

  const premiere = (Array.isArray(pro.portfolio_photos) ? pro.portfolio_photos.map(String) : []).find(x => !isLegacyPhoto(x))
  const affiche = String(pro.pseudo || pro.full_name || 'Ma fiche')

  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <TrouverClients
        metier={m.slug}
        groups={groups}
        initialMemberships={memberships}
        prenom={prenom}
        ville={pro.ville}
        nom={prenom || 'Toi'}
        titre={`${affiche}${pro.ville ? `, ${pro.ville}` : ''}`}
        photo={premiere ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PORTFOLIO_BUCKET}/${thumbPath(premiere)}` : null}
        ficheUrl={online ? ficheShareUrl(m.slug, pro.slug) : null}
      />
    </div>
  )
}
