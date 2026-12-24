import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { allRows } from '@/lib/supabase/all-rows'
import { ACTIVE_PROPERTY_COOKIE, ALL_PROPERTIES } from '@/lib/queries/active-property'

export const dynamic = 'force-dynamic'

// GET : propriétaire et adresse de mes logements, lus à l'ouverture de la liste
// pour y chercher. À part du menu, chargé sur toutes les pages. RLS + filtre.
export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ logements: [] }, { status: 401 })
  const { rows, error } = await allRows(async (from, to) => await supabase
    .from('logements')
    .select('id, adresse, proprietaire_nom, proprietaire_email, proprietaire_telephone')
    .eq('user_id', user.id).order('id').range(from, to))
  if (error) return NextResponse.json({ logements: [] }, { status: 500 })
  return NextResponse.json({ logements: rows }, { headers: { 'Cache-Control': 'private, no-store' } })
}

// POST { propertyId: string | 'all' }
// Persiste le logement actif dans un cookie 1 an. Pas besoin de valider que
// le logement appartient à l'utilisateur ici : getActiveProperty() le fait
// déjà au prochain rendu (silencieux fallback sur 'all' si invalide).
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const id = String(body?.propertyId ?? ALL_PROPERTIES)
  const cookieStore = await cookies()
  cookieStore.set({
    name: ACTIVE_PROPERTY_COOKIE,
    value: id,
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  })
  return NextResponse.json({ ok: true, propertyId: id })
}
