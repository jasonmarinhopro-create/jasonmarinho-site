'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import {
  ArrowSquareOut, ArrowClockwise, GoogleLogo, Check,
} from '@phosphor-icons/react/dist/ssr'
import { refreshIndexationNow, markSubmitted, unmarkSubmitted, checkUrlNow } from './actions'
import { fmtInt } from '@/lib/visibility/admin-rules'

// Dupliqué (pas importé) de lib/google/search-console.ts : ce fichier
// importe le module Node `crypto` (côté serveur, via lib/security/crypto.ts),
// pas bundlable côté client.
//
// Le lien "inspect?resource_id=...&id=..." avec l'URL pré-remplie n'est pas
// un endpoint documenté par Google (juste observé dans certains emails
// Search Console) — testé deux fois avec différents encodages, 404
// systématique. On se rabat sur un lien garanti stable : la propriété elle-
// même, avec un bouton "copier l'URL" pour la coller dans la barre de
// recherche du Search Console une fois arrivé.
const SEARCH_CONSOLE_SITE_URL = 'sc-domain:guidhote.fr'
function searchConsolePropertyLink(): string {
  return `https://search.google.com/search-console?resource_id=${SEARCH_CONSOLE_SITE_URL}`
}

export interface PageStatus {
  url: string
  path: string
  lastmod: string | null
  // Famille du sitemap : pages du site, ou fiches des pros (photographes,
  // ménage, dépannage), suivies depuis le 24/11/2026
  famille: 'site' | 'pros'
  httpStatus: number | null
  coverageState: string | null
  indexed: boolean
  // Lien direct renvoyé par l'API Google pour la dernière vérification —
  // absent tant que la page n'a jamais été vérifiée via l'API.
  inspectionLink: string | null
  lastCheckedAt: string | null
  // Demande d'indexation faite à la main dans Search Console (Google n'a pas
  // d'API d'écriture pour ça) — coché par l'admin via "C'est fait" pour
  // garder le fil sur ~1 000 pages, cf. le même bouton chez Driing.
  submittedAt: string | null
  error: string | null
}

type Famille = 'tout' | 'site' | 'pros'
const PAR_PAGE = 10
type Tab = 'a_soumettre' | 'jamais' | 'pas_indexees' | 'indexees' | 'erreurs' | 'toutes'

function fmtDate(d: string | null): string {
  if (!d) return '-'
  const date = new Date(d)
  if (isNaN(date.getTime())) return d
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
}

function fmtDateTime(d: string | null): string {
  if (!d) return 'jamais'
  const date = new Date(d)
  if (isNaN(date.getTime())) return d
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })
}

// Traductions des coverageState renvoyés par l'API Search Console — liste
// non exhaustive (Google en a une trentaine), les plus fréquentes sur un
// site de ce type.
const COVERAGE_LABELS: Record<string, string> = {
  'Submitted and indexed': 'Dans Google',
  'Indexed, not submitted in sitemap': 'Dans Google',
  'Discovered - currently not indexed': 'Google la connaît, il ne l’a pas encore lue',
  'Crawled - currently not indexed': 'Google l’a lue, sans la garder',
  'URL is unknown to Google': 'Google ne la connaît pas encore',
  'Duplicate without user-selected canonical': 'Google la voit comme un doublon',
  'Duplicate, Google chose different canonical than user': 'Google la voit comme un doublon',
  'Alternate page with proper canonical tag': 'Une autre adresse est montrée à sa place, normal',
  'Excluded by ’noindex’ tag': 'Cachée à Google exprès',
  'Blocked by robots.txt': 'Bloquée par un réglage du site',
  'Not found (404)': 'Page introuvable (404)',
  'Page with redirect': 'Redirection',
}

// Statut inconnu : la dernière vérification a échoué et aucun statut
// antérieur n'est connu (lignes écrasées le 29/09/2026 par la connexion
// Google expirée). Hors des onglets « À soumettre » / « Pas encore dans
// Google » : on ne sait pas si la page est indexée.
function isUnknown(p: PageStatus): boolean {
  return !!p.error && !p.indexed && !p.coverageState
}

// Erreur due à la connexion Google (jeton expiré ou révoqué), pas à la page.
function isAuthError(message: string | null): boolean {
  return !!message && /\b401\b|\b403\b|invalid_grant|UNAUTHENTICATED|OAuth|Connexion à Google/i.test(message)
}

function statut(p: PageStatus): string {
  if (p.httpStatus && p.httpStatus >= 400) return `Page en erreur (${p.httpStatus})`
  if (!p.lastCheckedAt) return 'Jamais vérifiée'
  if (isUnknown(p)) return 'Vérification à refaire'
  if (p.indexed) return 'Dans Google'
  return (p.coverageState && COVERAGE_LABELS[p.coverageState]) || p.coverageState || 'Pas dans Google'
}

export default function IndexationUI({ pages: serverPages, fetchError, lastChecked, apiConfigured, connectedAt = null }: {
  pages: PageStatus[]
  fetchError: string | null
  lastChecked: string | null
  apiConfigured: boolean
  /** Dernière (re)connexion à Google : une erreur d'accès plus ancienne est périmée */
  connectedAt?: string | null
}) {
  const [search, setSearch] = useState('')
  // Tant que l'API n'est pas configurée, tout est "jamais vérifié" — partir
  // sur cet onglet plutôt que "À soumettre" (qui affiche 0 et laisse croire
  // que tout est déjà réglé).
  const [tab, setTab] = useState<Tab>(apiConfigured ? 'a_soumettre' : 'jamais')
  const [limite, setLimite] = useState(PAR_PAGE)
  const [isPending, startTransition] = useTransition()
  const [refreshMsg, setRefreshMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  // Override optimiste par URL pour le bouton "C'est fait" — voir
  // handleMarkSubmitted plus bas.
  const [submittedOverrides, setSubmittedOverrides] = useState<Record<string, string | null>>({})
  // Résultat du bouton « Vérifier » d'une ligne, appliqué tout de suite
  // (sans recharger toute la page, qui retélécharge le sitemap)
  const [checked, setChecked] = useState<Record<string, Partial<PageStatus>>>({})
  const [checking, setChecking] = useState<Set<string>>(new Set())
  const allPages = useMemo(() => serverPages.map(p => (checked[p.url] ? { ...p, ...checked[p.url] } : p)), [serverPages, checked])

  const router = useRouter()
  const searchParams = useSearchParams()
  const googleConnected = searchParams.get('google_connected') === '1'
  // Le message « connecté » ne doit pas rester affiché à chaque rechargement
  useEffect(() => {
    if (!googleConnected && !searchParams.get('google_error')) return
    const t = setTimeout(() => router.replace('/dashboard/admin/indexation', { scroll: false }), 8000)
    return () => clearTimeout(t)
  }, [googleConnected, searchParams, router])
  const googleError = searchParams.get('google_error')
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null)

  function effectiveSubmittedAt(p: PageStatus): string | null {
    return p.url in submittedOverrides ? submittedOverrides[p.url] : p.submittedAt
  }

  /** Pas de lien direct tant que la page n'a jamais été vérifiée : l'adresse est copiée, à coller dans la barre de Search Console */
  function copierEtOuvrir(url: string) {
    navigator.clipboard.writeText(url).then(() => setCopiedUrl(url)).catch(() => {})
    window.open(searchConsolePropertyLink(), '_blank', 'noopener')
  }

  const [famille, setFamille] = useState<Famille>('tout')
  const pages = useMemo(() => famille === 'tout' ? allPages : allPages.filter(p => p.famille === famille), [allPages, famille])
  const notPublished = useMemo(() => pages.filter(p => p.httpStatus && p.httpStatus >= 400), [pages])
  const live = useMemo(() => pages.filter(p => !p.httpStatus || p.httpStatus < 400), [pages])
  const neverChecked = useMemo(() => live.filter(p => !p.lastCheckedAt), [live])
  const notIndexed = useMemo(() => live.filter(p => p.lastCheckedAt && !p.indexed && !isUnknown(p)), [live])
  const indexed = useMemo(() => live.filter(p => p.indexed), [live])
  const errored = useMemo(() => live.filter(p => p.error), [live])
  // Erreur d'accès enregistrée avant la dernière reconnexion : la page attend
  // simplement d'être revérifiée, la connexion n'est plus en cause.
  const isStaleAuth = (p: PageStatus) => isAuthError(p.error) && !!connectedAt && (!p.lastCheckedAt || p.lastCheckedAt < connectedAt)
  const authErrored = useMemo(() => errored.filter(p => isAuthError(p.error) && !isStaleAuth(p)).length, [errored, connectedAt]) // eslint-disable-line react-hooks/exhaustive-deps
  const toRecheck = useMemo(() => errored.filter(isStaleAuth).length, [errored, connectedAt]) // eslint-disable-line react-hooks/exhaustive-deps
  const [authExpired, setAuthExpired] = useState(false)
  const showReconnect = apiConfigured && (authExpired || authErrored >= 5)
  // Pas indexées ET jamais encore demandées à Google — la vraie file
  // d'action, contrairement à "Pas encore dans Google" qui garde aussi
  // celles déjà demandées (en attente que Google les traite).
  const aSoumettre = useMemo(
    () => notIndexed.filter(p => !(p.url in submittedOverrides ? submittedOverrides[p.url] : p.submittedAt)),
    [notIndexed, submittedOverrides],
  )

  const byTab: Record<Tab, PageStatus[]> = useMemo(() => ({
    a_soumettre: aSoumettre,
    jamais: neverChecked,
    pas_indexees: notIndexed,
    indexees: indexed,
    erreurs: errored,
    toutes: pages,
  }), [aSoumettre, neverChecked, notIndexed, indexed, errored, pages])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = byTab[tab]
    if (!q) return list
    return list.filter(p => p.path.toLowerCase().includes(q))
  }, [byTab, tab, search])

  // Une passe (~50s) ne suffit pas pour les ~500 URLs du sitemap — on
  // rappelle l'action tant qu'il reste des pages à vérifier, pour que le
  // clic unique aille jusqu'au bout sans manip supplémentaire. Plafond de
  // sécurité (30 passes) pour ne jamais boucler indéfiniment en cas de bug.
  function handleRefresh() {
    setRefreshMsg(null)
    startTransition(async () => {
      let totalChecked = 0
      let lastRemaining = Infinity
      for (let pass = 0; pass < 30; pass++) {
        // Un raté réseau ponctuel en appelant la server action elle-même
        // (pas une erreur métier renvoyée par checkAllUrls, qui est déjà
        // gérée via res.error) ne doit pas faire planter toute la page avec
        // l'écran d'erreur générique Next.js — on l'affiche proprement et on
        // arrête la boucle, l'utilisateur peut recliquer.
        let res
        try {
          res = await refreshIndexationNow()
        } catch {
          setRefreshMsg({ type: 'err', text: `${totalChecked} vérifiées avant l'interruption, réessaie.` })
          router.refresh()
          return
        }
        if (res.error) {
          if (res.authExpired) setAuthExpired(true)
          setRefreshMsg({ type: 'err', text: res.error })
          router.refresh()
          return
        }
        setAuthExpired(false)
        totalChecked += res.checked ?? 0
        const remaining = res.remaining ?? 0
        // Pages qui restent en erreur d'une passe à l'autre : on s'arrête
        // au lieu de les revérifier 30 fois de suite.
        if (remaining > 0 && remaining < lastRemaining) {
          lastRemaining = remaining
          setRefreshMsg({ type: 'ok', text: `${totalChecked} vérifiées, ${remaining} restantes… (ne quitte pas la page)` })
          router.refresh()
        } else {
          setRefreshMsg({ type: 'ok', text: remaining > 0 ? `${totalChecked} vérifiées, ${remaining} toujours en erreur (choix « En erreur »).` : `${totalChecked} pages vérifiées.` })
          router.refresh()
          return
        }
      }
    })
  }

  // Google n'a pas d'API d'écriture pour demander l'indexation d'une page
  // classique — on ouvre Search Console (inspectionLink) où l'admin clique
  // "Demander une indexation" à la main, puis revient cocher "C'est fait"
  // ici pour ne pas reperdre le fil sur ~500 pages.
  //
  // Pattern optimiste (cf. CLAUDE.md) : router.refresh() re-déclenche la
  // page serveur entière, qui re-télécharge le sitemap.xml en direct et
  // re-requête ~500 lignes — sensible en latence pour un simple clic. La
  // ligne change d'état tout de suite côté client ; le serveur suit derrière,
  // avec retour en arrière si l'écriture échoue.
  function handleMarkSubmitted(url: string) {
    const now = new Date().toISOString()
    setSubmittedOverrides(prev => ({ ...prev, [url]: now }))
    markSubmitted(url).then(res => {
      if (res.error) {
        setSubmittedOverrides(prev => ({ ...prev, [url]: null }))
        setRefreshMsg({ type: 'err', text: res.error! })
      }
    })
  }

  function handleCheckOne(p: PageStatus) {
    setChecking(prev => new Set(prev).add(p.url))
    setRefreshMsg(null)
    checkUrlNow(p.url).then(res => {
      if (res.result) {
        const r = res.result
        setChecked(prev => ({ ...prev, [p.url]: { httpStatus: r.httpStatus, coverageState: r.coverageState, indexed: r.indexed, inspectionLink: r.inspectionLink, lastCheckedAt: r.lastCheckedAt, error: null } }))
        const label = statut({ ...p, httpStatus: r.httpStatus, coverageState: r.coverageState, indexed: r.indexed, lastCheckedAt: r.lastCheckedAt, error: null })
        setRefreshMsg({ type: 'ok', text: `${p.path} : ${label}.` })
      } else {
        if (res.authExpired) setAuthExpired(true)
        setRefreshMsg({ type: 'err', text: `${p.path} : ${res.error ?? 'vérification impossible'}` })
      }
    }).catch(() => {
      setRefreshMsg({ type: 'err', text: `${p.path} : vérification interrompue, réessaie.` })
    }).finally(() => {
      setChecking(prev => { const n = new Set(prev); n.delete(p.url); return n })
    })
  }

  function handleUnmarkSubmitted(url: string, previous: string | null) {
    setSubmittedOverrides(prev => ({ ...prev, [url]: null }))
    unmarkSubmitted(url).then(res => {
      if (res.error) {
        setSubmittedOverrides(prev => ({ ...prev, [url]: previous }))
        setRefreshMsg({ type: 'err', text: res.error! })
      }
    })
  }

  const choix = ([
    ['a_soumettre', 'À demander à Google'], ['pas_indexees', 'Pas encore dans Google'], ['jamais', 'Jamais vérifiées'],
    ['erreurs', 'En erreur'], ['indexees', 'Dans Google'], ['toutes', 'Toutes les pages'],
  ] as Array<[Tab, string]>).filter(([k]) => byTab[k].length > 0 || k === tab)

  return (
    <>
      {googleConnected && <div role="status" className="tf-al tf-12"><span>Google est connecté. Touche « Tout revérifier » pour lancer une première vérification.</span></div>}
      {googleError && <div role="alert" className="tf-al tf-12"><span>La connexion à Google a échoué ({googleError}).</span></div>}
      {(showReconnect || !apiConfigured) && (
        <div role="status" className="tf-lc tf-12" style={{ marginTop: 0 }}>
          <div><b>{apiConfigured ? 'La connexion à Google a expiré' : 'Google n’est pas connecté'}</b>{apiConfigured ? 'Tes pages n’ont pas de problème. Refais la connexion, puis touche « Tout revérifier ».' : 'Connecte Search Console pour savoir quelles pages sont dans Google.'}</div>
          <a href="/api/google/connect" className="tf-cta"><GoogleLogo size={15} weight="bold" />{apiConfigured ? 'Refaire la connexion' : 'Connecter Google'}</a>
        </div>
      )}
      {fetchError && <div role="alert" className="tf-al tf-12"><span>La liste des pages du site n’a pas pu être lue ({fetchError}).</span></div>}

      <section className="tf-c tf-12">
        <h2 className="tf-h">Page par page</h2>
        <p className="tf-txt">Touche « Montrer à Google », puis « Demander une indexation » chez Google, et reviens cocher « C’est fait ». Une dizaine par jour au plus.</p>
        <div className="tf-fi">
          <select className="tf-in" aria-label="Pages à afficher" value={tab} onChange={e => { setTab(e.target.value as Tab); setLimite(PAR_PAGE) }}>
            {choix.map(([k, label]) => <option key={k} value={k}>{label}, {byTab[k].length}</option>)}
          </select>
          <select className="tf-in" aria-label="Type de pages" value={famille} onChange={e => { setFamille(e.target.value as Famille); setLimite(PAR_PAGE) }}>
            <option value="tout">Site et fiches des pros</option>
            <option value="site">Pages du site</option>
            <option value="pros">Fiches des pros</option>
          </select>
          <input className="tf-in q" type="search" aria-label="Chercher une page" placeholder="Chercher une page…" value={search} onChange={e => { setSearch(e.target.value); setLimite(PAR_PAGE) }} />
        </div>
        {refreshMsg && <p role="status" className="tf-txt" style={{ margin: '0 0 10px', color: refreshMsg.type === 'ok' ? 'var(--accent-text)' : 'var(--danger-text)' }}>{refreshMsg.text}</p>}

        {filtered.length === 0 && <p className="tf-txt">{tab === 'a_soumettre' && !search ? 'Rien à demander à Google.' : 'Aucune page ici.'}</p>}
        {filtered.slice(0, limite).map(p => {
          const demande = effectiveSubmittedAt(p)
          return (
            <div key={p.url} className="tf-li">
              <div>
                <b><a href={p.url} target="_blank" rel="noopener" style={{ color: 'inherit', textDecoration: 'none' }}>{p.path}</a></b>
                <small>
                  {statut(p)}{p.lastCheckedAt && <span suppressHydrationWarning>, vérifiée le {fmtDate(p.lastCheckedAt)}</span>}{demande && <span suppressHydrationWarning>, demandée le {fmtDate(demande)}</span>}
                  {p.error && `. ${isStaleAuth(p) ? 'Erreur d’avant ta reconnexion, à revérifier' : isAuthError(p.error) ? 'Connexion à Google expirée' : p.error}`}
                </small>
              </div>
              <div className="act">
                {!p.indexed && (p.inspectionLink
                  ? <a href={p.inspectionLink} target="_blank" rel="noopener noreferrer" className="tf-ch"><ArrowSquareOut size={14} />Montrer à Google</a>
                  : <button type="button" className="tf-ch" onClick={() => copierEtOuvrir(p.url)}><ArrowSquareOut size={14} />{copiedUrl === p.url ? 'Adresse copiée, colle-la' : 'Montrer à Google'}</button>)}
                {!p.indexed && (demande
                  ? <button type="button" className="tf-ch on" title="Annuler" onClick={() => handleUnmarkSubmitted(p.url, demande)}><Check size={14} weight="bold" />Demandée</button>
                  : <button type="button" className="tf-ch" onClick={() => handleMarkSubmitted(p.url)}><Check size={14} />C’est fait</button>)}
                {apiConfigured && (
                  <button type="button" className="tf-ch" disabled={checking.has(p.url) || isPending} onClick={() => handleCheckOne(p)}>{checking.has(p.url) ? 'Vérification…' : 'Vérifier'}</button>
                )}
              </div>
            </div>
          )
        })}
        {filtered.length > limite && <button type="button" className="tf-more" onClick={() => setLimite(x => x + PAR_PAGE)}>Voir la suite, encore {fmtInt(filtered.length - limite)}</button>}

        <div className="tf-fa" style={{ alignItems: 'center' }}>
          <button type="button" className="tf-ch" disabled={isPending || !apiConfigured} onClick={handleRefresh} style={{ opacity: isPending || !apiConfigured ? 0.55 : 1 }}>
            <ArrowClockwise size={14} weight="bold" />{isPending ? 'Vérification en cours…' : 'Tout revérifier'}
          </button>
          <span suppressHydrationWarning>Dernière vérification : {fmtDateTime(lastChecked)}</span>
          {!showReconnect && toRecheck > 0 && !isPending && <span>{fmtInt(toRecheck)} pages à revérifier depuis ta reconnexion</span>}
          {notPublished.length > 0 && <span>{fmtInt(notPublished.length)} pages en erreur sur le site, à voir dans « Toutes les pages »</span>}
          {apiConfigured && !showReconnect && <a href="/api/google/connect" style={{ color: 'var(--accent-text)', fontWeight: 600, textDecoration: 'none' }}>Refaire la connexion à Google</a>}
        </div>
      </section>
    </>
  )
}
