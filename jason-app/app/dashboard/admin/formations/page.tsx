import { getServiceClient } from '@/lib/supabase/service'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/admin/require-admin'
import { createClient } from '@/lib/supabase/server'
import FormationsAdmin from './FormationsAdmin'

export const metadata = { title: 'Formations, Admin, Jason Marinho' }

export default async function AdminFormationsPage() {
  const supabase = await createClient()
  await requireAdmin()

  // Use service role to bypass RLS and see ALL formations (including drafts)
  const adminClient = getServiceClient()

  const { data: formations } = await adminClient
    .from('formations')
    .select('id, title, slug, description, level, duration, modules_count, lessons_count, is_published, created_at')
    .order('created_at', { ascending: false })

  // Get enrollment counts per formation
  const { data: enrollments } = await adminClient
    .from('user_formations')
    .select('formation_id')

  const enrollmentMap: Record<string, number> = {}
  enrollments?.forEach(e => {
    enrollmentMap[e.formation_id] = (enrollmentMap[e.formation_id] ?? 0) + 1
  })

  const formationsWithCounts = (formations ?? []).map(f => ({
    ...f,
    enrolled_count: enrollmentMap[f.id] ?? 0,
  }))

  return (
    <>
      <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
        <FormationsAdmin formations={formationsWithCounts} />
      </div>
    </>
  )
}
