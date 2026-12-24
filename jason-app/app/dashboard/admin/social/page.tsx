import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/admin/require-admin'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import SocialAdmin, { type SocialAccountRow, type SocialPostRow } from './SocialAdmin'
import type { SocialCommentRow } from './SocialHome'
import { PINTEREST_COMPTE } from '@/lib/social/pinterest-sync'
import type { CompteStat, PinStat } from '@/lib/social/pinterest'
import { loadCmDocs } from '@/lib/social/cm-docs'
import { allRows } from '@/lib/supabase/all-rows'

export const metadata = { title: 'Réseaux sociaux, Admin' }
export const dynamic = 'force-dynamic'
// La publication Instagram attend le traitement du média (jusqu'à ~40s,
// voir waitForMediaReady dans lib/social/meta.ts) — au-delà du timeout
// par défaut des Server Actions.
export const maxDuration = 60

export default async function SocialAdminPage() {
  const supabase = await createClient()
  await requireAdmin()

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )

  const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString()
  const [{ data: accounts }, { data: posts }, { data: targets }, { data: cadence }, { data: comments }, cmDocs, visitRows, { data: pinStats }, { data: pinCompte }] = await Promise.all([
    admin.from('social_accounts')
      .select('id, platform, external_account_id, display_name, status, token_expires_at, created_at')
      .order('created_at', { ascending: true }),
    admin.from('social_posts')
      .select('id, body, media_urls, platforms, scheduled_at, status, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(120),
    admin.from('social_post_targets')
      .select('id, post_id, platform, status, external_post_id, error, published_at, body_override, like_count, comment_count, view_count, stats_updated_at'),
    admin.from('social_cadence').select('weekdays, time_of_day').limit(1).maybeSingle(),
    // Commentaires relevés et réponses du community manager (migration 155 ; table absente : liste vide)
    admin.from('social_comments')
      .select('id, platform, text, reply_text, reply_status, reply_error, created_at, replied_at')
      .order('created_at', { ascending: false })
      .limit(60),
    loadCmDocs(),
    // Visites du site venues des réseaux (liens suivis utm_source), 30 derniers jours
    allRows<{ utm_source: string | null; utm_campaign: string | null; created_at: string }>((from, to) => admin.from('site_visits')
      .select('utm_source, utm_campaign, created_at').in('utm_source', ['facebook', 'instagram', 'threads', 'linkedin', 'pinterest', 'youtube'])
      .gte('created_at', since30).order('id').range(from, to), 20_000).then(r => r.rows).catch(() => []),
    // Statistiques Pinterest (migration 235 ; table absente : liste vide)
    admin.from('pinterest_pins').select('pin_id, slug, titre, vues, enregistrements, clics, clics_site, cree_le').order('vues', { ascending: false }).limit(1000),
    admin.from('social_settings').select('value').eq('key', PINTEREST_COMPTE).maybeSingle(),
  ])
  let pinTotals: CompteStat | null = null
  try { pinTotals = pinCompte?.value ? JSON.parse(pinCompte.value as string) as CompteStat : null } catch { /* valeur illisible */ }
  const visits = ((visitRows ?? []) as Array<{ utm_source: string | null; utm_campaign: string | null; created_at: string }>)
    .map(v => ({ source: v.utm_source ?? '', campaign: v.utm_campaign ?? '', at: v.created_at }))

  const targetsByPost = new Map<string, typeof targets>()
  for (const t of targets ?? []) {
    const list = targetsByPost.get(t.post_id) ?? []
    list.push(t)
    targetsByPost.set(t.post_id, list)
  }

  const postRows: SocialPostRow[] = ((posts ?? []) as any[]).map(p => ({
    ...p,
    targets: targetsByPost.get(p.id) ?? [],
  }))

  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <SocialAdmin
        accounts={(accounts ?? []) as SocialAccountRow[]}
        posts={postRows}
        cadence={cadence ? { weekdays: cadence.weekdays as number[], timeOfDay: cadence.time_of_day as string } : null}
        comments={(comments ?? []) as SocialCommentRow[]}
        cmReport={cmDocs.report}
        cmLearnings={cmDocs.learnings}
        pins={cmDocs.pins}
        videos={cmDocs.videos}
        visits={visits}
        pinStats={(pinStats ?? []) as PinStat[]}
        pinTotals={pinTotals}
      />
    </div>
  )
}
