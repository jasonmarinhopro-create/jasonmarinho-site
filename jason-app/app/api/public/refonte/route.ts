// Refonte d'annonce : ventes ouvertes ou non, prix et places du moment, lus par
// guidhote.fr (page de vente et bloc après la note). Aucun chiffre en cas d'erreur.
import { NextResponse } from 'next/server'
import { offreActuelle } from '@/lib/refonte/serveur'
import { euros, PLACES, PRIX } from '@/lib/refonte/regles'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const ORIGINES = new Set(['https://guidhote.fr', 'https://app.guidhote.fr', 'http://localhost:4173'])

export async function GET(req: Request) {
  const o = req.headers.get('origin')
  const headers = { 'Access-Control-Allow-Origin': o && ORIGINES.has(o) ? o : 'https://guidhote.fr', Vary: 'Origin', 'Cache-Control': 'public, max-age=60' }
  try {
    const x = await offreActuelle()
    return NextResponse.json({ ouvert: x.ouvert, prix: euros(x.prix), ensuite: euros(PRIX.normal), restantes: x.restantes, places: PLACES }, { headers })
  } catch {
    return NextResponse.json({ ouvert: false }, { status: 503, headers: { ...headers, 'Cache-Control': 'no-store' } })
  }
}
