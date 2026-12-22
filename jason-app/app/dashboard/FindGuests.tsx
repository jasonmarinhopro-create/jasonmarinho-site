// Carte « Trouver des voyageurs » de l'Accueil (22/12/2026, Jason : « mettre
// le petit texte à copier directement ici, ils peuvent même le modifier ») :
// le post de l'hôte (enregistré, sinon le premier modèle), ses dates libres et
// ses groupes rejoints. Chargée à part pour ne pas retarder la page.

import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getCachedTemplatesCatalog } from '@/lib/queries/cache'
import { freeRanges, rangeLabel, type HubStayIn } from '@/lib/home/host-hub'
import { PostEditor, type PostLogement } from './HostHubClient'

export default async function FindGuests({ userId, stays, today, groups, joinedCount }: {
  userId: string
  stays: HubStayIn[]
  today: string
  groups: Array<{ name: string; url: string }>
  joinedCount: number
}) {
  const supabase = await createClient()
  const [templates, logRes, postsRes] = await Promise.all([
    getCachedTemplatesCatalog(),
    supabase.from('logements').select('id, nom, lien_driing, lien_site_direct').eq('user_id', userId).order('nom'),
    supabase.from('user_facebook_posts').select('id, logement_id, content').eq('user_id', userId),
  ])
  const template = templates.find(t => t.category === 'facebook')?.content ?? ''
  const rows = (logRes.data ?? []) as Array<{ id: string; nom: string | null; lien_driing: string | null; lien_site_direct: string | null }>
  const posts = (postsRes.data ?? []) as Array<{ id: string; logement_id: string | null; content: string }>
  const logements: PostLogement[] = (rows.length > 0 ? rows : [{ id: '', nom: '', lien_driing: null, lien_site_direct: null }]).map(l => {
    const post = posts.find(p => p.logement_id === (l.id || null))
    const driing = l.lien_driing || (l.lien_site_direct && /driing\.co/i.test(l.lien_site_direct) ? l.lien_site_direct : null)
    return {
      id: l.id,
      nom: l.nom ?? 'Mon logement',
      postId: post?.id ?? null,
      text: post?.content ?? (driing ? template.replace(/\[LIEN_ANNONCE_DRIING\]/g, driing) : template),
      free: l.nom ? freeRanges(stays, l.nom, today).map(r => rangeLabel(r.from, r.to)) : [],
    }
  })

  return (
    <div className="hh-voyg">
      <div>
        <div className="hh-ct" style={{ marginTop: 0 }}>Remplis tes dates libres sans commission</div>
        <ol className="hh-how">
          <li>Ajuste ton annonce, elle est déjà écrite</li>
          <li>Copie le texte</li>
          <li>Colle-le dans un groupe Facebook de voyageurs</li>
        </ol>
        <p className="hh-note">
          {joinedCount > 0 ? `${joinedCount} groupe${joinedCount > 1 ? 's' : ''} rejoint${joinedCount > 1 ? 's' : ''}.` : 'Tu n’as pas encore indiqué de groupe rejoint.'}
        </p>
        <Link href="/dashboard/visibilite/facebook" prefetch={false} className="hh-cta l">{joinedCount > 0 ? 'Tous mes groupes' : 'Découvrir les groupes'}</Link>
      </div>
      <PostEditor logements={logements} groups={groups} />
    </div>
  )
}
