import { requireAdmin } from '@/lib/admin/require-admin'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { fetchSitemapEntries } from '@/lib/seo/sitemap'
import { allRows } from '@/lib/supabase/all-rows'
import { isConfigured, connectedAt } from '@/lib/google/search-console'
import { loadTrafic } from '@/lib/visibility/trafic-load'
import { parseDuree } from '@/lib/visibility/semaines'
import { parisToday } from '@/lib/stripe/deposit-window'
import Cadre from '../_trafic/Cadre'
import { cadreDe } from '../_trafic/cadre-data'
import RubriqueVue from '../_trafic/RubriqueVue'
import IndexationUI, { type PageStatus } from './IndexationUI'

export const metadata = { title: 'Trafic & SEO, Admin' }
export const dynamic = 'force-dynamic'
// Le bouton "Vérifier l'indexation" (action serveur) peut interroger ~1 000
// URLs (5 sitemaps depuis le 24/11/2026) — s'exécute dans la même fonction que cette page, même budget que le
// cron (60s).
export const maxDuration = 60

export default async function IndexationPage({ searchParams }: { searchParams: { periode?: string } }) {
  await requireAdmin()
  const trafic = loadTrafic(parseDuree(searchParams.periode), parisToday())
  trafic.catch(() => {}) // attendu plus bas

  let entries: Awaited<ReturnType<typeof fetchSitemapEntries>> = []
  let fetchError: string | null = null
  try {
    entries = await fetchSitemapEntries()
  } catch (e) {
    fetchError = e instanceof Error ? e.message : 'Erreur inconnue'
  }

  const service = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
  // Plus de 1 000 pages depuis les fiches des pros (24/11/2026) : Supabase n'en
  // renvoie que 1 000 par requête, les autres s'affichaient « Jamais vérifiées »
  // et la date de dernière vérification restait bloquée (Jason, 28/11/2026).
  const { rows: statusRows } = await allRows<{ url: string; http_status: number | null; coverage_state: string | null; indexed: boolean | null; inspection_link: string | null; last_checked_at: string | null; submitted_at: string | null; error: string | null }>((from, to) =>
    service.from('seo_indexation_status')
      .select('url, http_status, coverage_state, indexed, inspection_link, last_checked_at, submitted_at, error')
      .like('url', 'https://guidhote.fr%').order('url').range(from, to))
  const statusByUrl = new Map((statusRows ?? []).map(r => [r.url, r]))

  const pages: PageStatus[] = entries.map(e => {
    const s = statusByUrl.get(e.url)
    return {
      url: e.url,
      path: e.url.replace('https://guidhote.fr', '') || '/',
      lastmod: e.lastmod,
      famille: e.famille,
      httpStatus: s?.http_status ?? null,
      coverageState: s?.coverage_state ?? null,
      indexed: s?.indexed ?? false,
      inspectionLink: s?.inspection_link ?? null,
      lastCheckedAt: s?.last_checked_at ?? null,
      submittedAt: s?.submitted_at ?? null,
      error: s?.error ?? null,
    }
  })

  const lastChecked = pages.reduce<string | null>((max, p) => {
    if (!p.lastCheckedAt) return max
    return !max || p.lastCheckedAt > max ? p.lastCheckedAt : max
  }, null)

  const d = await trafic
  return (
    <Cadre c={cadreDe(d)} rub="controle">
      {d.rubriques.controle && <RubriqueVue r={d.rubriques.controle} duree={d.duree} />}
      <IndexationUI pages={pages} fetchError={fetchError} lastChecked={lastChecked} apiConfigured={await isConfigured()} connectedAt={await connectedAt()} />
    </Cadre>
  )
}
