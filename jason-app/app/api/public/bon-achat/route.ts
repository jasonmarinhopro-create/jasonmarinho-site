// « Ce bien est-il un bon achat ? » (29/12/2026), page publique de guidhote.fr.
// ?q=      communes qui correspondent à la saisie
// ?insee=&chambres=   repères de marché, règles de la ville et risques de la commune
// Aucune donnée personnelle : le prix et la surface restent dans le navigateur.
import { NextResponse } from 'next/server'
import { chercherCommunes, marcheDe } from '@/lib/investor/marche'
import { VILLE_MERE } from '@/lib/investor/geo'
import { villeSeule } from '@/lib/investor/formats'
import { lireRisques } from '@/lib/investor/risques'
import { COUNTRY_NOTES, findRegulation, LEVEL_LABELS, REGULATION_VERIFIED_AT } from '@/lib/lcd/regulation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const ORIGINES = new Set(['https://guidhote.fr', 'https://app.guidhote.fr', 'http://localhost:4173'])

/** null si Géorisques ne répond pas : la page le dit, elle n'affiche jamais « aucun risque » à tort */
async function risquesDe(insee: string): Promise<string[] | null> {
  try {
    const r = await fetch(`https://georisques.gouv.fr/api/v1/gaspar/risques?code_insee=${insee}&page_size=1`, { signal: AbortSignal.timeout(4000), next: { revalidate: 86_400 } })
    return r.ok ? lireRisques(await r.json()) : null
  } catch { return null }
}

export async function GET(req: Request) {
  const o = req.headers.get('origin'), sp = new URL(req.url).searchParams
  const headers = { 'Access-Control-Allow-Origin': o && ORIGINES.has(o) ? o : 'https://guidhote.fr', Vary: 'Origin' }
  const q = sp.get('q')
  if (q !== null) return NextResponse.json({ communes: chercherCommunes(q.slice(0, 60)) }, { headers })

  const insee = sp.get('insee') ?? '', chambres = Number(sp.get('chambres') ?? 1)
  const marche = /^\d[\dAB]\d{3}$/.test(insee) ? marcheDe(insee, Number.isInteger(chambres) ? chambres : 1) : null
  if (!marche) return NextResponse.json({ error: 'commune' }, { status: 400, headers })
  const reg = findRegulation(villeSeule(marche.nom), 'FR'), risques = await risquesDe(VILLE_MERE(insee))
  return NextResponse.json({
    marche,
    regle: reg ? { niveau: reg.niveau, titre: LEVEL_LABELS[reg.niveau], resume: reg.resume, points: reg.points, source: reg.source, verifie: REGULATION_VERIFIED_AT } : null,
    note: COUNTRY_NOTES.FR,
    risques,
  }, { headers })
}
