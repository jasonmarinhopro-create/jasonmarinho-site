import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/admin/require-admin'
import ActualitesAdmin from './ActualitesAdmin'

export const metadata = { title: 'Actualités, Admin, Jason Marinho' }

export default async function AdminActualitesPage() {
  const supabase = await createClient()
  await requireAdmin()

  const cols = 'id, title, summary, source_url, category, is_published, published_at, created_at, read_time_minutes'
  // Public (migration 20261017_137), relu sans la colonne si elle manque
  type Row = { id: string; title: string; summary: string; source_url: string | null; category: string; is_published: boolean; published_at: string | null; created_at: string; read_time_minutes: number | null; audience?: string[] | null }
  const first = await supabase.from('actualites').select(`${cols}, audience`).order('created_at', { ascending: false })
  const articles = (first.error
    ? (await supabase.from('actualites').select(cols).order('created_at', { ascending: false })).data
    : first.data) as Row[] | null

  return (
    <>
      <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
        <ActualitesAdmin articles={articles ?? []} />
      </div>
    </>
  )
}
