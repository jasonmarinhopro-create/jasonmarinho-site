// Cron quotidien (vercel.json, 9 h 07 UTC : en journée pour les hôtes) du 06/12/2026 :
// relance des hôtes 48 h après leur demande, demandes d'avis après une mise en
// relation confirmée, rattrapage du parrainage (filleuls payants pas encore
// récompensés). Chaque étape est indépendante ; une panne n'envoie rien en double
// (chaque envoi est marqué en base avant de partir).
import { NextResponse } from 'next/server'
import { envoyerRelancesHotes } from '@/lib/demandes/relance-serveur'
import { suivreDemandes } from '@/lib/demandes/suite-serveur'
import { envoyerDemandesAvis } from '@/lib/avis/serveur'
import { rattraperParrainages } from '@/lib/parrainage/serveur'
import { envoyerExemplaires } from '@/lib/suivi/exemplaires'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'
export const maxDuration = 60
const log = logger('cron/suivi-demandes')

export async function GET(req: Request) {
  const auth = req.headers.get('authorization')
  const valid = [process.env.CRON_SECRET, process.env.SOCIAL_CRON_SECRET].filter(Boolean)
  if (!valid.length || !valid.some(s => auth === `Bearer ${s}`)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  // Exemplaires des e-mails pour relecture (workflow lancé à la main) : rien d'autre
  if (new URL(req.url).searchParams.get('exemplaires') === '1') return NextResponse.json({ ok: true, ...(await envoyerExemplaires()) })
  const out: Record<string, unknown> = {}
  try { out.relances = await envoyerRelancesHotes() } catch (e) { out.relances = 'erreur'; log.error('relances', { err: String(e) }) }
  // Jour 5 (2e e-mail à l'hôte, « Où en es-tu ? » au pro) et rangement au jour 14 (26/12/2026)
  try { out.suite = await suivreDemandes() } catch (e) { out.suite = 'erreur'; log.error('suite des demandes', { err: String(e) }) }
  try { out.avis = await envoyerDemandesAvis() } catch (e) { out.avis = 'erreur'; log.error('avis', { err: String(e) }) }
  try { out.parrainages = await rattraperParrainages() } catch (e) { out.parrainages = 'erreur'; log.error('parrainages', { err: String(e) }) }
  return NextResponse.json({ ok: true, ...out })
}
