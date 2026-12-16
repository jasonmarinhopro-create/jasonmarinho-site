// Fiches non revendiquées encore visibles d'une ville (14/12/2026). Lu par le
// petit script du bloc « Autres … à <ville> » des pages de ville : une fiche
// retirée disparaît tout de suite pour les visiteurs, sans attendre la
// prochaine mise en ligne du site (qui la retire du HTML). Identifiants
// courts seulement, aucun nom. En cas d'erreur : 503, et la page garde ses lignes.
import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase/service'
import { idsVisibles, tousIdsVisibles } from '@/lib/revendication/service'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ALLOWED_ORIGINS = new Set(['https://guidhote.fr', 'https://www.guidhote.fr', 'http://localhost:8765'])

function headers(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED_ORIGINS.has(origin) ? origin : 'https://guidhote.fr',
    Vary: 'Origin',
    'Cache-Control': 'public, max-age=60, s-maxage=60',
  }
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, { status: 204, headers: { ...headers(req.headers.get('origin')), 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Max-Age': '86400' } })
}

export async function GET(req: Request) {
  const h = headers(req.headers.get('origin'))
  const sp = new URL(req.url).searchParams
  // ?tout=1 : tous les identifiants (annuaires, pages région et de ville)
  if (sp.get('tout') === '1') {
    try { return NextResponse.json({ visibles: await tousIdsVisibles(getServiceClient()) }, { headers: h }) }
    catch { return NextResponse.json({ error: 'indisponible' }, { status: 503, headers: { ...h, 'Cache-Control': 'no-store' } }) }
  }
  const ville = sp.get('ville') ?? ''
  if (!/^[a-z0-9-]{2,60}$/.test(ville)) return NextResponse.json({ error: 'ville' }, { status: 400, headers: h })
  try {
    return NextResponse.json({ visibles: await idsVisibles(getServiceClient(), ville) }, { headers: h })
  } catch {
    return NextResponse.json({ error: 'indisponible' }, { status: 503, headers: { ...h, 'Cache-Control': 'no-store' } })
  }
}
