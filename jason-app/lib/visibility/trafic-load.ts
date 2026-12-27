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
import { trierConseils, type ConseilFait } from './conseils'
import { buildTrafic, vraiesVisites, type DemandeRow, type PageSuivie, type TraficData } from './trafic'

async function loadDemandes(p: Period, pros: Set<string>): Promise<DemandeRow[]> {
  const db = getServiceClient()
  const de = debutJourParis(p.prevStart), a = finJourParis(p.end)
  const { data, error } = await db.from('demandes_hotes').select('created_at, acquisition, metier, ville').gte('created_at', de).lte('created_at', a).limit(1000)
  if (error) throw new Error(error.message)
  // `apercu` est un jsonb (aperçu d'une demande envoyé à un pro) : le tester comme un booléen fait échouer la lecture
  // Messages écrits directement à un pro ; ceux envoyés par une demande y sont déjà comptés
  const directs = await Promise.all(([['photographer_contacts', 'photographer_id'], ['cleaner_contacts', 'cleaner_id'], ['depannage_contacts', 'depannage_id']] as const).map(async ([t, col]) => {
    const r = await db.from(t).select(`created_at, ${col}`).is('demande_id', null).is('apercu', null).gte('created_at', de).lte('created_at', a).limit(1000)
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
    allRows<Row>((from, to) => db.from('seo_indexation_status').select('url, http_status, coverage_state, indexed, last_checked_at, submitted_at, error').like('url', 'https://guidhote.fr%').order('url').range(from, to)),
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

// Mémoire (27/12/2026, Jason : « quand je clique, ça prend vraiment beaucoup de temps ») :
// - une semaine finie ne change plus : le calcul complet est gardé 6 h, sur le
//   disque du serveur (il survit aux redémarrages) ;
// - un calcul incomplet (une source en panne) est gardé 10 min en mémoire.
//   Avant, il n'était pas gardé du tout : une seule lecture en échec faisait
//   tout relire à chaque clic ;
// - deux ouvertures en même temps partagent le même calcul.
const PARTIEL_MS = 10 * 60_000
const partiels = new Map<string, { at: number; d: TraficData }>()
const enCours = new Map<string, Promise<TraficData>>()

/** Les chiffres (gardés en mémoire), puis les conseils déjà faits, relus à chaque fois */
export async function loadTrafic(duree: Duree, today: string): Promise<TraficData> {
  const [d, faits] = await Promise.all([loadChiffres(duree, today), conseilsRegles()])
  const { aFaire, faits: deja } = trierConseils(d.conseils, faits, d.periode.end, new Date())
  return { ...d, conseils: aFaire, conseilsFaits: deja }
}

async function conseilsRegles(): Promise<ConseilFait[]> {
  const depuis = new Date(Date.now() - 45 * 86_400_000).toISOString()
  const { data, error } = await getServiceClient().from('admin_conseils').select('ref, regle_le, regle_semaine').gte('regle_le', depuis).limit(500)
  return error ? [] : ((data ?? []) as ConseilFait[])
}

/** Garde les conseils de la semaine avec leurs chiffres : relus pour les corriger, sans repasser par Google */
async function noterConseils(d: TraficData): Promise<void> {
  if (d.duree !== 'semaine' || !d.conseils.length) return
  const vu_le = new Date().toISOString()
  const lignes = d.conseils.map((c, rang) => {
    const cible = c.ref.slice(c.id.length + 1)
    const l = [d.rubriques.pages, d.rubriques.pagespros, d.rubriques.recherches].flatMap(r => r?.lignes ?? []).find(x => x.id === cible)
    return { ref: c.ref, semaine: d.periode.end, vu_le, donnees: { ...c, rang, sous: l?.sous, faits: l?.faits, recherches: l?.recherches } }
  })
  const { error } = await getServiceClient().from('admin_conseils').upsert(lignes)
  if (error) console.error('[trafic] conseils', error.message.slice(0, 120))
}

function loadChiffres(duree: Duree, today: string): Promise<TraficData> {
  const cle = `${duree}:${semainesCompletes(duree, today).end}`
  const p = partiels.get(cle)
  if (p && Date.now() - p.at < PARTIEL_MS) return Promise.resolve(p.d)
  const deja = enCours.get(cle)
  if (deja) return deja
  const lecture = lire(duree, today, cle).finally(() => enCours.delete(cle))
  enCours.set(cle, lecture)
  return lecture
}

async function lire(duree: Duree, today: string, cle: string): Promise<TraficData> {
  let partiel: TraficData | null = null
  // La clé suit la semaine affichée, pas le jour : même semaine, même calcul
  const garde = unstable_cache(async (_cle: string) => {
    void _cle
    const r = await calculer(duree, today)
    if (enPanne(r)) { partiel = r; throw new Error('trafic-partiel') }
    await noterConseils(r).catch(() => {})
    return r
  }, ['admin-trafic-v3'], { revalidate: 6 * 3600, tags: ['admin-trafic'] })
  try { const d = await garde(cle); partiels.delete(cle); return d } catch (e) {
    if (!partiel) throw e
    partiels.set(cle, { at: Date.now(), d: partiel })
    return partiel
  }
}

/** Détail des partenaires (ventes comprises), sur les mêmes semaines */
export const loadPartenaires = (duree: Duree, today: string) => loadPartenairesDe(semainesCompletes(duree, today))
