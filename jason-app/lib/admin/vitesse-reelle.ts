// Vitesse réelle du site vitrine (29/12/2026) : temps avant que le contenu
// principal soit visible (LCP) chez les vrais visiteurs, 7 derniers jours.
// Remplace la mesure de Vercel, arrêtée avec le passage au serveur OVH.
// Repères de Google, au 75e centile (3 visites sur 4) : 2,5 s bon, 4 s lent.
import type { HealthCheck, HealthItem } from './health'

export interface MesureVitesse { path: string; device: string | null; lcp_ms: number }

export const LCP_BON_MS = 2500
export const LCP_LENT_MS = 4000
/** En dessous, un seul visiteur mal connecté fait basculer le chiffre */
export const MESURES_MIN = 20

export function centile75(xs: number[]): number {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.ceil(s.length * 0.75) - 1]
}

export function familleDePage(path: string): string {
  const p = path.replace(/\/+$/, '') || '/'
  if (p === '/') return 'Accueil'
  if (/^\/(photographe|menage|depannage)-lcd-|^\/devenir-hote-airbnb-/.test(p)) return 'Pages de ville'
  if (/^\/blog(\/|$)/.test(p)) return 'Blog'
  if (/^\/annuaires(\/|$)/.test(p)) return 'Annuaires'
  return 'Autres pages'
}

const s = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`
const avis = (ms: number) => (ms <= LCP_BON_MS ? 'rapide' : ms <= LCP_LENT_MS ? 'correct' : 'lent')

export function vitesseSiteCheck(mesures: MesureVitesse[]): HealthCheck {
  const base = { key: 'vitesse-site', title: 'Vitesse réelle du site (7 jours)' }
  const ok = mesures.filter(m => m.lcp_ms > 0 && m.lcp_ms < 60_000)
  if (ok.length < MESURES_MIN) {
    return { ...base, level: 'ok', summary: `Mesure en cours : ${ok.length} visite${ok.length > 1 ? 's' : ''} sur les ${MESURES_MIN} nécessaires`, items: [] }
  }
  const groupes: Array<[string, MesureVitesse[]]> = [
    ['Sur téléphone', ok.filter(m => m.device === 'mobile')],
    ['Sur ordinateur et tablette', ok.filter(m => m.device !== 'mobile')],
    ...['Accueil', 'Pages de ville', 'Blog', 'Annuaires', 'Autres pages']
      .map(f => [f, ok.filter(m => familleDePage(m.path) === f)] as [string, MesureVitesse[]]),
  ]
  const items: HealthItem[] = groupes.filter(([, v]) => v.length >= MESURES_MIN).map(([label, v]) => {
    const p = centile75(v.map(m => m.lcp_ms))
    return { label, detail: `${s(p)}, ${avis(p)} (${v.length} visites)`, level: p > LCP_LENT_MS ? 'warn' : 'ok' }
  })
  const p75 = centile75(ok.map(m => m.lcp_ms))
  const lent = p75 > LCP_LENT_MS || items.some(i => i.level === 'warn')
  return {
    ...base,
    level: lent ? 'warn' : 'ok',
    summary: `3 visites sur 4 voient le contenu en moins de ${s(p75)} (Google conseille ${s(LCP_BON_MS)})`,
    items,
    advice: lent ? 'Alléger les images et les polices du haut des pages signalées.' : undefined,
  }
}
