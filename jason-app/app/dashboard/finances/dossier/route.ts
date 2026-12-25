import { NextResponse } from 'next/server'
import { loadFinances } from '@/lib/finances/load'
import { getServiceClient } from '@/lib/supabase/service'
import { FACTURES_BUCKET, factureDe } from '@/lib/finances/factures'
import { ficheDe } from '@/lib/finances/reste'
import { csvDossier, nomFacture, pdfDossier } from '@/lib/finances/dossier'
import { zipper, type FichierZip } from '@/lib/finances/zip'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

// Dossier de l'année (25/12/2026) : résumé PDF, toutes les lignes en tableau et
// les factures, dans un seul .zip envoyé au fil de l'eau.
export async function GET(req: Request) {
  const data = await loadFinances()
  if (!data) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  const year = Number(data.today.slice(0, 4)), voulu = Number(new URL(req.url).searchParams.get('annee'))
  const annee = voulu === year - 1 ? voulu : year
  // Logements gérés pour un propriétaire : dans le dossier seulement s'ils sont choisis
  const aMoi = (x: { logementId: string | null; logementNom: string }) => !!data.logement?.gere || !ficheDe(x, data.logements)?.gere
  const lignes = data.lines.filter(l => aMoi(l) && !l.horsRevenus && l.date.startsWith(String(annee)) && l.date <= data.today).sort((a, b) => a.date.localeCompare(b.date))
  const charges = data.charges.filter(c => aMoi(c) && c.date.startsWith(String(annee)) && c.date <= data.today).sort((a, b) => a.date.localeCompare(b.date))
  const factures = new Map<string, string>()
  for (const c of charges) if (factureDe(data.userId, c.facture) && !factures.has(c.facture)) factures.set(c.facture, nomFacture(c, factures.size + 1))

  const entree = { annee, today: data.today, lieu: data.scope.logement?.nom ?? 'Tous mes logements', lignes, charges, factures }
  const pdf = await pdfDossier(entree)
  const bucket = getServiceClient().storage.from(FACTURES_BUCKET)
  async function* fichiers(): AsyncGenerator<FichierZip> {
    yield { nom: `resume-${annee}.pdf`, data: pdf }
    yield { nom: `toutes-les-lignes-${annee}.csv`, data: new TextEncoder().encode(csvDossier(entree)) }
    const ratees: string[] = []
    for (const [chemin, nom] of factures) {
      const { data: f, error } = await bucket.download(chemin)
      if (error || !f) { ratees.push(nom); continue }
      yield { nom: `factures/${nom}`, data: new Uint8Array(await f.arrayBuffer()) }
    }
    // Une facture illisible se dit, elle ne disparaît pas en silence
    if (ratees.length) yield { nom: 'a-verifier.txt', data: new TextEncoder().encode(`Ces factures n'ont pas pu être ajoutées. Retélécharge le dossier plus tard :\n${ratees.join('\n')}\n`) }
  }
  const it = zipper(fichiers())
  const stream = new ReadableStream<Uint8Array>({
    async pull(c) { try { const { value, done } = await it.next(); if (done) c.close(); else c.enqueue(value) } catch (e) { c.error(e) } },
    async cancel() { await it.return(undefined) },
  })
  return new Response(stream, { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="dossier-${annee}.zip"`, 'Cache-Control': 'private, no-store' } })
}
