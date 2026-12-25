// Clics de l'app vers les partenaires (25/12/2026) : nom du partenaire, page et
// date, rien sur le membre. Écrits dans affiliate_clicks comme ceux du site,
// avec une page qui commence par « /app/ ». Pur et testé (clics.test.ts).

/** Pages de l'app comptées : jamais l'adresse complète, qui peut contenir un identifiant. */
export const PAGES_APP: Record<string, string> = {
  '/app/partenaires': 'Partenaires',
  '/app/finances': 'Mes finances',
  '/app/voyageurs': 'Mes voyageurs',
  '/app/formations': 'Formations',
  '/app/pros': 'Espace des pros',
  '/app/autre': 'Autre page',
}

export function pageDeLApp(pathname: string): string {
  if (/^\/dashboard\/(entre-hotes\/)?ecosysteme(\/|$)/.test(pathname)) return '/app/partenaires'
  if (/^\/dashboard\/(finances|revenus)(\/|$)/.test(pathname)) return '/app/finances'
  if (/^\/dashboard\/voyageurs(\/|$)/.test(pathname)) return '/app/voyageurs'
  if (/^\/dashboard\/formations(\/|$)/.test(pathname)) return '/app/formations'
  if (/^\/dashboard\/ma-fiche-/.test(pathname)) return '/app/pros'
  return '/app/autre'
}

export const estClicApp = (path: string) => path.startsWith('/app/')

// Mêmes identifiants que api/track/[type].js (site) : la synchro est testée.
const LIENS_COURTS: Record<string, string> = { 'urlr.me/FEqNfy': 'indy' }
const PROGRAMMES: Record<string, string> = {
  '651c0d1e40e2d575f87b3b27': 'tiime', '5ce4f2a2b6302009e29d84f3': 'qonto', '638f1671f395b825518bc665': 'orange-travel',
  '6328744364f6832673b8624c': 'payfit', '5e622799cc1b3e6f1b4d066b': 'samboat', '67dbe370a4020252a7a43dc0': 'bankin',
}
const NUMEROS: Record<string, string> = { '2226': 'shine-facture', '244': 'jd2m', '936': 'keobiz', '410': 'sport-decouverte', '933': 'legalstart' }

export function partenaireDuLien(href: string): string {
  try {
    const url = new URL(href)
    const hote = url.hostname.toLowerCase()
    const direct = LIENS_COURTS[hote + url.pathname] ?? NUMEROS[url.searchParams.get('ae') ?? '']
    if (direct) return direct
    if (hote === 'lb.affilae.com') return PROGRAMMES[url.searchParams.get('p') ?? ''] ?? partenaireDuLien(url.searchParams.get('lp') ?? '')
    return hote.split('.').slice(-2)[0] ?? ''
  } catch { return '' }
}
