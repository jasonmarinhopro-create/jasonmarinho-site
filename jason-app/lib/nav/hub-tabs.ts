// Espaces à onglets (HubTabBar). L'en-tête s'en sert de deux façons :
//  - ordinateur : les onglets prennent la place du titre, caché dès le premier
//    affichage (sinon « Calendrier » s'affichait un instant avant ses onglets,
//    remarque de Jason, 30/11/2026) ;
//  - téléphone (25/12/2026) : le nom de l'espace reste dans l'en-tête, les
//    onglets sont juste dessous.
const HUBS: Array<{ prefix: string; titre: string; exact?: boolean }> = [
  { prefix: '/dashboard/calendrier', titre: 'Calendrier' },
  { prefix: '/dashboard/finances', titre: 'Mes finances' },
  { prefix: '/dashboard/visibilite', titre: 'Trouver des voyageurs' },
  { prefix: '/dashboard/entre-hotes', titre: 'Entre hôtes' },
  { prefix: '/dashboard/actualites', titre: "S'informer" },
  { prefix: '/dashboard/apprendre/guide', titre: "S'informer" },
  { prefix: '/dashboard/investir', titre: 'Mon achat', exact: true },
  // Une formation ouverte n'a pas d'onglets, seulement la bibliothèque
  { prefix: '/dashboard/formations', titre: 'Formations', exact: true },
  { prefix: '/dashboard/gabarits', titre: 'Mes messages', exact: true },
  // Admin (AdminSectionTabs)
  { prefix: '/dashboard/admin/qg', titre: 'QG demandes', exact: true },
  { prefix: '/dashboard/admin/suivi', titre: 'QG demandes', exact: true },
  { prefix: '/dashboard/admin/membres', titre: 'Hôtes', exact: true },
  { prefix: '/dashboard/admin/investisseurs', titre: 'Hôtes', exact: true },
  { prefix: '/dashboard/admin/visibilite', titre: 'Trafic & SEO', exact: true },
  { prefix: '/dashboard/admin/provenance', titre: 'Trafic & SEO', exact: true },
  { prefix: '/dashboard/admin/indexation', titre: 'Trafic & SEO', exact: true },
  { prefix: '/dashboard/admin/prospection', titre: 'Prospection', exact: true },
  { prefix: '/dashboard/admin/prospection/emails', titre: 'Prospection', exact: true },
]

const hubOf = (pathname: string) => HUBS.find(h => pathname === h.prefix || (!h.exact && pathname.startsWith(h.prefix + '/')))

export function hasHeaderTabs(pathname: string): boolean {
  return !!hubOf(pathname)
}

/** Nom de l'espace affiché dans l'en-tête sur téléphone, null hors d'un espace */
export function hubTitle(pathname: string): string | null {
  return hubOf(pathname)?.titre ?? null
}
