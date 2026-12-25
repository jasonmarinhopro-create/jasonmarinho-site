import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { allRows } from '@/lib/supabase/all-rows'
import { loadStays } from '@/lib/logements/stays'
import { nuits14, resume30, situationLogement } from '@/lib/logements/situation'
import { parisToday } from '@/lib/stripe/deposit-window'

export const dynamic = 'force-dynamic'

export interface LogementSituation { id: string; phrase: string; resume: string; nuits: Array<{ jour: number; prise: boolean }> }

// GET : où en est chacun de mes logements, lu seulement à l'ouverture du panneau
// du menu (jamais au chargement d'une page). RLS + filtre explicite.
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ logements: [] }, { status: 401 })
  const { rows, error } = await allRows(async (from, to) => await supabase
    .from('logements').select('id, nom, ical_airbnb, ical_booking, ical_vrbo, ical_autre')
    .eq('user_id', user.id).order('id').range(from, to))
  if (error) return NextResponse.json({ logements: [] }, { status: 500 })
  const today = parisToday()
  const { stays, error: ko } = await loadStays(supabase, user.id, rows as never, today)
  // Lecture ratée : ne rien dire plutôt qu'annoncer un logement libre à tort
  if (ko) return NextResponse.json({ logements: [] }, { status: 500 })
  const logements: LogementSituation[] = (rows as Array<{ id: string; nom: string }>).map(l => {
    const s = stays[l.nom] ?? []
    return { id: l.id, phrase: situationLogement(s, today), resume: resume30(s, today), nuits: nuits14(s, today) }
  })
  return NextResponse.json({ logements }, { headers: { 'Cache-Control': 'private, no-store' } })
}
