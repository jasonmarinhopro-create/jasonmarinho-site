// Travaux de fond déclenchés par la base (pg_cron, app_jobs_ping, migration
// 178) toutes les 10 minutes, seulement quand il y a quelque chose à faire :
//   ?site=1 : reconstruction du site en attente (fiches publiées regroupées)
//   ?ical=1 : calendriers Airbnb / Booking / Vrbo pas synchronisés depuis 1 h
//   ?trafic=1 : chiffres de Trafic & SEO prêts d'avance (crontab du serveur, une
//     fois par heure ; gardés 6 h, donc 4 vrais calculs par jour au plus)
//   ?messages=1 : rappel du soir des messages pas encore envoyés aux voyageurs
//   ?auto=1 : envois automatiques allumés par les hôtes et les pros, à 10 h (Paris)
// Même secret que /api/cron/social-dispatch.
import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase/service'
import { flushPendingRebuild } from '@/lib/pros/site-rebuild'
import { syncStaleFeeds } from '@/lib/ical/background'
import { loadTrafic } from '@/lib/visibility/trafic-load'
import { rappelsMessagesDuSoir } from '@/lib/notifications/rules'
import { envoisAutomatiques } from '@/lib/notifications/auto'
import { parisToday } from '@/lib/stripe/deposit-window'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: Request) {
  const auth = req.headers.get('authorization')
  const valid = [process.env.CRON_SECRET, process.env.SOCIAL_CRON_SECRET].filter(Boolean)
  if (!valid.length || !valid.some(s => auth === `Bearer ${s}`)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const url = new URL(req.url)
  const out: Record<string, unknown> = {}
  if (url.searchParams.get('site') === '1') out.site = await flushPendingRebuild()
  if (url.searchParams.get('ical') === '1') {
    out.ical = await syncStaleFeeds(getServiceClient(), { staleMinutes: 60, budgetMs: 45_000, concurrency: 6, limit: 120, skipFailing: true })
  }
  if (url.searchParams.get('trafic') === '1') out.trafic = (await loadTrafic('semaine', parisToday())).conseils.length
  if (url.searchParams.get('messages') === '1') out.messages = await rappelsMessagesDuSoir()
  if (url.searchParams.get('auto') === '1') out.auto = await envoisAutomatiques()
  return NextResponse.json({ ok: true, ...out })
}
