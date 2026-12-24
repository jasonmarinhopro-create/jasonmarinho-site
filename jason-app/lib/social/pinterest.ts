// Compte Pinterest de Guidhôte (24/12/2026) : lecture seule des statistiques.
// Les épingles sont publiées par les flux RSS (scripts/pinterest/), l'API sert à
// lire les vues, enregistrements et clics. API v5, accès d'essai : 1 000 appels
// par jour, nos propres données. Description officielle :
// github.com/pinterest/api-description (pins/list avec pin_metrics, user_account,
// user_account/analytics, oauth/token).
// Variables : PINTEREST_APP_ID, PINTEREST_APP_SECRET (secrets GitHub, recopiés sur
// le serveur par « Guidhôte : mise en ligne »).

const API = 'https://api.pinterest.com/v5'

export const PINTEREST_SCOPES = ['user_accounts:read', 'boards:read', 'pins:read']

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20_000), ...init })
  const json = await res.json().catch(() => ({})) as T & { message?: string }
  if (!res.ok) throw new Error(`Pinterest ${res.status} : ${json.message ?? 'réponse inattendue'}`)
  return json
}
const get = <T>(path: string, token: string) => call<T>(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } })

export function buildPinterestAuthorizeUrl(redirectUri: string, state: string): string {
  const q = new URLSearchParams({ client_id: process.env.PINTEREST_APP_ID ?? '', redirect_uri: redirectUri, response_type: 'code', scope: PINTEREST_SCOPES.join(','), state })
  return `https://www.pinterest.com/oauth/?${q}`
}

export interface PinterestTokens { accessToken: string; refreshToken: string | null; expiresIn: number }

async function token(params: Record<string, string>): Promise<PinterestTokens> {
  const basic = Buffer.from(`${process.env.PINTEREST_APP_ID ?? ''}:${process.env.PINTEREST_APP_SECRET ?? ''}`).toString('base64')
  const r = await call<{ access_token: string; refresh_token?: string; expires_in: number }>(`${API}/oauth/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${basic}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  })
  return { accessToken: r.access_token, refreshToken: r.refresh_token ?? null, expiresIn: r.expires_in }
}
export const exchangePinterestCode = (code: string, redirectUri: string) => token({ grant_type: 'authorization_code', code, redirect_uri: redirectUri })
/** Nouveau jeton (et nouveau jeton de renouvellement, valable 60 jours). */
export const refreshPinterestToken = (refreshToken: string) => token({ grant_type: 'refresh_token', refresh_token: refreshToken })

export async function getPinterestAccount(accessToken: string): Promise<{ id: string; username: string; abonnes: number | null }> {
  const r = await get<{ id?: string; username?: string; follower_count?: number | null }>('/user_account', accessToken)
  if (!r.id && !r.username) throw new Error('Pinterest : compte illisible')
  return { id: String(r.id ?? r.username), username: r.username ?? 'Pinterest', abonnes: r.follower_count ?? null }
}

export interface PinStat { pin_id: string; slug: string | null; titre: string; vues: number; enregistrements: number; clics: number; clics_site: number; cree_le: string | null }

interface ApiPin { id: string; title?: string | null; link?: string | null; created_at?: string | null; pin_metrics?: Record<string, Record<string, number | null> | null> | null }

/** Article visé par une épingle, d'après son lien (/blog/<slug>), sinon null. */
export function slugOfPin(link: string | null | undefined): string | null {
  return /^https:\/\/(?:www\.)?(?:guidhote\.fr|jasonmarinho\.com)\/blog\/([a-z0-9-]+)/.exec(link ?? '')?.[1] ?? null // ancien-domaine
}

/** Chiffres depuis la création de l'épingle (à défaut, 90 jours) ; noms de mesures en minuscules ou majuscules. */
export function toPinStat(p: ApiPin): PinStat {
  const m = p.pin_metrics?.lifetime_metrics ?? p.pin_metrics?.['90d'] ?? {}
  const n = (...keys: string[]) => { for (const k of keys) { const v = m[k] ?? m[k.toUpperCase()]; if (typeof v === 'number') return Math.round(v) } return 0 }
  return { pin_id: String(p.id), slug: slugOfPin(p.link), titre: (p.title ?? '').slice(0, 200), vues: n('impression'), enregistrements: n('save'), clics: n('pin_click'), clics_site: n('clickthrough', 'outbound_click'), cree_le: p.created_at ?? null }
}

/** Toutes les épingles du compte (250 par page, 10 pages au plus). */
export async function listPinStats(accessToken: string): Promise<PinStat[]> {
  const out: PinStat[] = []
  let bookmark: string | null = null
  for (let i = 0; i < 10; i++) {
    const q = new URLSearchParams({ page_size: '250', pin_metrics: 'true', ...(bookmark ? { bookmark } : {}) })
    const r: { items: ApiPin[]; bookmark?: string | null } = await get(`/pins?${q}`, accessToken)
    out.push(...(r.items ?? []).map(toPinStat))
    bookmark = r.bookmark ?? null
    if (!bookmark) break
  }
  return out
}

export interface CompteStat { vues: number; enregistrements: number; clics: number; clics_site: number; abonnes: number | null; releve_le: string }

/** Totaux du compte sur 30 jours. */
export async function getAccount30(accessToken: string, now = new Date()): Promise<Omit<CompteStat, 'abonnes' | 'releve_le'>> {
  const day = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString().slice(0, 10)
  const q = new URLSearchParams({ start_date: day(30), end_date: day(0), metric_types: 'IMPRESSION,SAVE,PIN_CLICK,OUTBOUND_CLICK' })
  const r = await get<Record<string, { summary_metrics?: Record<string, number> }>>(`/user_account/analytics?${q}`, accessToken)
  const m = (r.all ?? Object.values(r)[0])?.summary_metrics ?? {}
  return { vues: Math.round(m.IMPRESSION ?? 0), enregistrements: Math.round(m.SAVE ?? 0), clics: Math.round(m.PIN_CLICK ?? 0), clics_site: Math.round(m.OUTBOUND_CLICK ?? 0) }
}

/** Somme par article : la même épingle peut être sur deux tableaux. */
export function statsBySlug(rows: PinStat[]): Map<string, Pick<PinStat, 'vues' | 'enregistrements' | 'clics' | 'clics_site'>> {
  const by = new Map<string, Pick<PinStat, 'vues' | 'enregistrements' | 'clics' | 'clics_site'>>()
  for (const r of rows) {
    if (!r.slug) continue
    const s = by.get(r.slug) ?? { vues: 0, enregistrements: 0, clics: 0, clics_site: 0 }
    s.vues += r.vues; s.enregistrements += r.enregistrements; s.clics += r.clics; s.clics_site += r.clics_site
    by.set(r.slug, s)
  }
  return by
}
