import JournalScreen from './JournalScreen'

export const metadata = { title: 'Le journal de l’hôte, Guidhôte' }

export interface Actualite {
  id: string
  title: string
  summary: string
  source_url: string | null
  category: string
  published_at: string | null
  created_at: string
  deadline_date?: string | null
  is_pinned?: boolean | null
  regions?: string[] | null
  read_time_minutes?: number | null
}

export default function ActualitesPage() {
  return <JournalScreen />
}
