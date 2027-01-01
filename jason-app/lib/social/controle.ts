// Ce qui est réellement en ligne sur la Page et le compte Instagram, comparé à
// la base (02/01/2027). Lecture seule, nombres seulement : le journal du
// workflow « Réseaux sociaux » (tâche « controle ») est public.
import { getServiceClient as serviceClient } from '@/lib/supabase/service'
import { decryptToken } from '@/lib/security/crypto'
import { compareEnLigne, ms } from '@/lib/social/reprise'
import { derniersMediasInstagram, derniersPostsFacebook, storiesInstagramEnLigne } from '@/lib/social/meta'

export async function controleEnLigne(): Promise<Record<string, unknown>> {
  const db = serviceClient()
  const depuis = Date.now() - 5 * 86_400_000
  const [{ data: cibles }, { data: comptes }] = await Promise.all([
    db.from('social_post_targets').select('platform, external_post_id, body_override, published_at, social_posts(body)').eq('status', 'published').gte('published_at', new Date(depuis).toISOString()).in('platform', ['facebook', 'instagram', 'instagram_story']),
    db.from('social_accounts').select('platform, external_account_id, access_token').eq('status', 'active').in('platform', ['facebook', 'instagram']),
  ])
  const out: Record<string, unknown> = {}
  for (const c of comptes ?? []) {
    const reseau = c.platform as 'facebook' | 'instagram'
    try {
      const token = decryptToken(c.access_token)
      const medias = reseau === 'instagram' ? await derniersMediasInstagram(c.external_account_id, token) : await derniersPostsFacebook(c.external_account_id, token)
      const base = (cibles ?? []).filter(x => x.platform === reseau).map(x => ({ id: x.external_post_id as string | null, legende: (x.body_override as string | null) || (x.social_posts as unknown as { body?: string } | null)?.body || '' }))
      // Une heure de marge : le réseau date le post un peu avant la base
      out[reseau] = compareEnLigne(medias, base, depuis - 3_600_000)
      if (reseau === 'instagram') {
        const enLigne = await storiesInstagramEnLigne(c.external_account_id, token)
        const ids = (cibles ?? []).filter(x => x.platform === 'instagram_story' && ms(x.published_at as string) > Date.now() - 86_400_000).flatMap(x => String(x.external_post_id ?? '').split(',').filter(Boolean))
        out.stories_instagram = { ecrans_en_ligne: enLigne.length, ecrans_en_base: ids.length, hors_base: enLigne.filter(i => !ids.includes(i)).length }
      }
    } catch (err) {
      out[reseau] = { erreur: (err instanceof Error ? err.message : String(err)).replace(/\d{6,}/g, '…').slice(0, 200) }
    }
  }
  return out
}
