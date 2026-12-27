// Chargement de la page Trafic & SEO (26/12/2026). Service role : n'appeler
// qu'après avoir vérifié le rôle admin. Un seul calcul pour toutes les
// rubriques, gardé 1 h : passer d'une rubrique à l'autre ne relit pas la base.
// Une source en panne n'est jamais gardée, et n'empêche pas les autres.
import 'server-only'
import { unstable_cache } from 'next/cache'
import { getServiceClient } from '@/lib/supabase/service'
import { allRows } from '@/lib/supabase/all-rows'
import { fetchSitemapEntries } from '@/lib/seo/sitemap'
import { loadLiensEtInscrits } from '@/lib/acquisition/load'
import { cleanAcquisition } from '@/lib/acquisition/rules'
import { loadSources, loadPartenaires as loadPartenairesDe } from './admin-load'
import { buildVisibility } from './admin-build'
import { pathOf, type Period } from './rules'
import { semainesCompletes, debutJourParis, finJourParis, type Duree } from './semaines'
import { buildTrafic, vraiesVisites, type DemandeRow, type PageSuivie, type TraficData } from './trafic'

async function loadDemandes(p: Period, pros: Set<string>): Promise<DemandeRow[]> {
  const db = getServiceClient()
  const de = debutJourParis(p.prevStart), a = finJourParis(p.end)
  const { data, error } = await db.from('demandes_hotes').select('created_at, acquisition, metier, ville').gte('created_at', de).lte('created_at', a).limit(1000)
  if (error) throw new Error(error.message)
  // Messages écrits directement à un pro ; ceux envoyés par une demande y sont déjà comptés
  const directs = await Promise.all(([['photographer_contacts', 'photographer_id'], ['cleaner_contacts', 'cleaner_id'], ['depannage_contacts', 'depannage_id']] as const).map(async ([t, col]) => {
    const r = await db.from(t).select(`created_at, ${col}`).is('demande_id', null).not('apercu', 'is', true).gte('created_at', de).lte('created_at', a).limit(1000)
    if (r.error) throw new Error(r.error.message)
    return ((r.data ?? []) as unknown as Array<Record<string, string>>).filter(x => pros.has(x[col])).map((x): DemandeRow => ({ created_at: x.created_at, acquisition: null, metier: null, ville: null }))
  }))
  return [...((data ?? []) as DemandeRow[]), ...directs.flat()]
}

async function loadPagesSuivies(): Promise<PageSuivie[]> {
  const db = getServiceClient()
  type Row = { url: string; http_status: number | null; coverage_state: string | null; indexed: boolean | null; last_checked_at: string | null; submitted_at: string | null; error: string | null }
  const [entrees, { rows, error }] = await Promise.all([
    fetchSitemapEntries(),
    allRows<Row>((from, to) => db.from('seo_indexation_status').select('url, http_status, coverage_state, indexed, last_checked_at, submitted_at, error').order('url').range(from, to)),
  ])
  if (error) throw new Error(error.message)
  const parUrl = new Map(rows.map(r => [r.url, r]))
  // Mêmes règles que la page Pages dans Google (IndexationUI) : page en erreur écartée, statut inconnu ni fait ni à faire
  return entrees.flatMap(e => {
    const r = parUrl.get(e.url)
    if (r?.http_status && r.http_status >= 400) return []
    const inconnu = !!r?.error && !r.indexed && !r.coverage_state
    return [{ path: pathOf(e.url), indexee: !!r?.indexed, aDemander: !!r?.last_checked_at && !r.indexed && !inconnu && !r.submitted_at }]
  })
}

const ouNull = <T,>(p: Promise<T>): Promise<T | null> => p.catch(e => { console.error('[trafic]', String((e as Error)?.message ?? e).slice(0, 160)); return null })

async function calculer(duree: Duree, today: string): Promise<TraficData> {
  const periode = semainesCompletes(duree, today)
  const [src, liens, pagesSuivies] = await Promise.all([loadSources(periode), ouNull(loadLiensEtInscrits()), ouNull(loadPagesSuivies())])
  const ids = new Set(src.prosRes.ok ? [...src.prosRes.photographers, ...src.prosRes.cleaners, ...src.prosRes.depannage].map(p => p.id) : [])
  const demandes = await ouNull(loadDemandes(periode, ids))
  const clics = src.affClicksRes.ok ? src.affClicksRes.cur : [], clicsAvant = src.affClicksRes.ok ? src.affClicksRes.prev : []
  const cur = vraiesVisites(src.visitsRes.ok ? src.visitsRes.rows : [], new Set(clics.map(c => c.session_id)))
  const prev = vraiesVisites(src.prevVisitsRes.rows, new Set(clicsAvant.map(c => c.session_id)))
  const vis = buildVisibility({
    periodKey: periode.key, tab: 'tout', ...src,
    visitsRes: src.visitsRes.ok ? { ok: true, rows: cur.rows } : src.visitsRes,
    prevVisitsRes: src.prevVisitsRes.ok ? { ok: true, rows: prev.rows } : src.prevVisitsRes,
    affilae: null, partnerstack: null,
  })
  return buildTrafic({
    periode, duree, vis, visites: cur.rows, visitesAvant: prev.rows, visitesOk: src.visitsRes.ok, visitesAvantOk: src.prevVisitsRes.ok, ecartes: cur.ecartes,
    clics, clicsAvant, liens, pagesSuivies, demandes: demandes?.map(d => ({ ...d, acquisition: cleanAcquisition(d.acquisition) })) ?? null,
  })
}

const enPanne = (d: TraficData) => !!d.alertes.google || !!d.alertes.visites || d.alertes.autres.length > 0

export async function loadTrafic(duree: Duree, today: string): Promise<TraficData> {
  let partiel: TraficData | null = null
  const lire = unstable_cache(async (d: Duree, t: string) => {
    const r = await calculer(d, t)
    if (enPanne(r)) { partiel = r; throw new Error('trafic-partiel') }
    return r
  }, ['admin-trafic-v1'], { revalidate: 3600, tags: ['admin-trafic'] })
  try { return await lire(duree, today) } catch (e) {
    if (partiel) return partiel
    throw e
  }
}

/** Détail des partenaires (ventes comprises), sur les mêmes semaines */
export const loadPartenaires = (duree: Duree, today: string) => loadPartenairesDe(semainesCompletes(duree, today))
