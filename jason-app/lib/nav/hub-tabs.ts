// Pages dont les onglets (HubTabBar) montent dans l'en-tête (30/11/2026).
// L'en-tête cache son titre dès le premier affichage sur ces pages et montre
// une forme d'attente à la place : sans ça, « Calendrier » s'affichait un
// instant avant les onglets Calendrier / Ménage (remarque de Jason).
const HUB_PREFIXES = [
  '/dashboard/calendrier',
  '/dashboard/finances',
  '/dashboard/visibilite',
  '/dashboard/entre-hotes',
  '/dashboard/actualites',
  '/dashboard/apprendre/guide',
]

export function hasHeaderTabs(pathname: string): boolean {
  return HUB_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/'))
}
