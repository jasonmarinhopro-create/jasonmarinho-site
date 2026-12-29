// Barre du bas sur téléphone (29/11/2026, version A validée par Jason :
// encoche autour du « + », pastille qui glisse, animations légères). Calcul
// pur et testé (mobile-tabs.test.ts) : quels onglets et quelles actions du
// « + » selon l'espace ouvert. Le composant est MobileTabBar.tsx.
//
// Choix de Jason : hôtes = Accueil, Calendrier, +, Formations, Plus
// (Contrats passe dans « Plus », avec un point quand il y a quelque chose à
// traiter) ; pros = Accueil, Demandes, +, Mes ménages ou Mes clients, Plus ;
// investisseurs = Accueil, Villes, + (Estimer un bien), Rentabilité, Plus.
import { METIERS, type ProKind } from '@/lib/pros/metiers'

export type TabIcon = 'home' | 'calendar' | 'formations' | 'fiche' | 'demandes' | 'clients' | 'menages' | 'villes' | 'rentabilite' | 'overview' | 'qg' | 'users' | 'stats'
export type ActionIcon = 'reservation' | 'contrat' | 'voyageur' | 'verifier' | 'finances' | 'logement' | 'devis' | 'client' | 'partager' | 'stats' | 'ventes' | 'trafic' | 'provenance' | 'sante' | 'hotes' | 'pros' | 'investisseurs'

export interface MobileTab {
  href: string
  label: string
  icon: TabIcon
  /** Débuts d'adresse qui allument l'onglet */
  match: string[]
  /** Correspondance exacte seulement (Accueil) */
  exact?: boolean
  count?: number
}
export interface MobileAction { href: string; label: string; hint: string; icon: ActionIcon }

export type MobileSpace =
  | { kind: 'host' }
  | { kind: 'pro'; pro: ProKind }
  | { kind: 'investor' }
  | { kind: 'admin' }

export interface MobileNav {
  space: MobileSpace
  tabs: MobileTab[]
  /** « + » : une seule action = lien direct, sinon une feuille d'actions */
  actions: MobileAction[]
  /** Point sur l'onglet Plus (contrats à traiter) */
  plusDot: boolean
  /** Bouton du milieu : « + » (actions) ou graphique (admin : voir les chiffres) */
  center?: 'plus' | 'chart' | 'users'
  /** Pages ouvertes par le bouton du milieu : aucun onglet allumé dessus */
  centerMatch?: string[]
  /** Titre de la feuille du bouton du milieu */
  sheetTitle?: string
}

const PRO_BY_SLUG: Record<string, ProKind> = { photographe: 'photographer', menage: 'cleaner', depannage: 'depannage' }

/** Espace ouvert d'après l'adresse (même règle que le menu de gauche) ; null = pas de barre */
export function mobileSpace(pathname: string): MobileSpace | null {
  if (!pathname.startsWith('/dashboard')) return null
  // Mode admin (29/11/2026, Jason : « revoir la partie admin avec ce menu en bas ») :
  // les pages admin vérifient le rôle côté serveur
  if (pathname.startsWith('/dashboard/admin')) return { kind: 'admin' }
  const pro = /^\/dashboard\/ma-fiche-(photographe|menage|depannage)(\/|$)/.exec(pathname)
  if (pro) return { kind: 'pro', pro: PRO_BY_SLUG[pro[1]] }
  if (pathname.startsWith('/dashboard/investir')) return { kind: 'investor' }
  return { kind: 'host' }
}

export function mobileNav(pathname: string, opts: {
  contratsTodo?: number
  hasLogement?: boolean
  demandes?: Partial<Record<ProKind, number>>
  qgCount?: number
  mailCount?: number
} = {}): MobileNav | null {
  const space = mobileSpace(pathname)
  if (!space) return null

  if (space.kind === 'admin') {
    // Priorités de l'admin (29/11/2026, 2e version de Jason) : la vue
    // d'ensemble, les demandes à traiter (QG), les chiffres ; le bouton du
    // milieu ouvre les utilisateurs (choisir Hôtes, Pros ou Investisseurs).
    return {
      space,
      tabs: [
        { href: '/dashboard/admin', label: 'Accueil', icon: 'overview', match: ['/dashboard/admin'], exact: true },
        { href: '/dashboard/admin/qg', label: 'QG', icon: 'qg', match: ['/dashboard/admin/qg', '/dashboard/admin/demandes'], count: opts.qgCount ?? 0 },
        { href: '/dashboard/admin/ventes', label: 'Stats', icon: 'stats', match: ['/dashboard/admin/ventes', '/dashboard/admin/visibilite', '/dashboard/admin/provenance', '/dashboard/admin/sante'] },
      ],
      actions: [
        { href: '/dashboard/admin/membres', label: 'Hôtes', hint: 'Comptes et parcours', icon: 'hotes' },
        { href: '/dashboard/admin/pros', label: 'Pros', hint: 'Fiches et demandes', icon: 'pros' },
        { href: '/dashboard/admin/investisseurs', label: 'Investisseurs', hint: 'Projets et budgets', icon: 'investisseurs' },
      ],
      plusDot: (opts.mailCount ?? 0) > 0,
      center: 'users',
      centerMatch: ['/dashboard/admin/membres', '/dashboard/admin/pros', '/dashboard/admin/investisseurs', '/dashboard/admin/photographes', '/dashboard/admin/menage', '/dashboard/admin/depannage'],
      sheetTitle: 'Voir les utilisateurs',
    }
  }

  if (space.kind === 'pro') {
    const base = METIERS[space.pro].espace
    const fourth: MobileTab = space.pro === 'cleaner'
      ? { href: `${base}/planning`, label: 'Mes ménages', icon: 'menages', match: [`${base}/planning`] }
      : { href: `${base}/clients`, label: 'Mes clients', icon: 'clients', match: [`${base}/clients`] }
    return {
      space,
      tabs: [
        { href: `${base}/accueil`, label: 'Accueil', icon: 'home', match: [`${base}/accueil`] },
        { href: `${base}/demandes`, label: 'Demandes', icon: 'demandes', match: [`${base}/demandes`], count: opts.demandes?.[space.pro] ?? 0 },
        fourth,
      ],
      actions: [
        { href: `${base}/devis/nouveau`, label: 'Nouveau devis', hint: 'Envoyé par lien', icon: 'devis' },
        { href: `${base}/clients?new=1`, label: 'Ajouter un client', hint: 'Dans ton carnet', icon: 'client' },
        { href: `${base}/accueil#partager`, label: 'Partager ma fiche', hint: 'Le lien à envoyer', icon: 'partager' },
        { href: `${base}/statistiques`, label: 'Mes statistiques', hint: 'Vues et demandes', icon: 'stats' },
      ],
      plusDot: false,
    }
  }

  if (space.kind === 'investor') {
    return {
      space,
      tabs: [
        { href: '/dashboard/investir', label: 'Accueil', icon: 'home', match: ['/dashboard/investir'], exact: true },
        { href: '/dashboard/investir/comparateur', label: 'Villes', icon: 'villes', match: ['/dashboard/investir/comparateur'] },
        { href: '/dashboard/investir/simulateurs', label: 'Rentabilité', icon: 'rentabilite', match: ['/dashboard/investir/simulateurs'] },
      ],
      actions: [{ href: '/dashboard/investir/estimateur', label: 'Estimer un bien', hint: 'Rentabilité et PDF', icon: 'stats' }],
      plusDot: false,
    }
  }

  const logement: MobileAction = { href: '/dashboard/logements?new=1', label: 'Ajouter un logement', hint: opts.hasLogement === false ? 'Le premier pas' : 'Un logement de plus', icon: 'logement' }
  const actions: MobileAction[] = [
    { href: '/dashboard/reservations?new=1', label: 'Nouvelle réservation', hint: 'Un séjour en direct', icon: 'reservation' },
    { href: '/dashboard/contrats?new=1', label: 'Nouveau contrat', hint: 'À faire signer en ligne', icon: 'contrat' },
    { href: '/dashboard/voyageurs?new=1', label: 'Ajouter un voyageur', hint: 'Sa fiche et ses papiers', icon: 'voyageur' },
    { href: '/dashboard/securite', label: 'Vérifier un voyageur', hint: 'Avant d’accepter', icon: 'verifier' },
    { href: '/dashboard/finances/journal?new=revenu', label: 'Saisir un revenu', hint: 'Ou une charge', icon: 'finances' },
  ]
  // Sans logement, c'est le premier geste : en tête (sinon en dernier)
  if (opts.hasLogement === false) actions.unshift(logement)
  else actions.push(logement)
  return {
    space,
    tabs: [
      { href: '/dashboard', label: 'Accueil', icon: 'home', match: ['/dashboard'], exact: true },
      { href: '/dashboard/calendrier', label: 'Calendrier', icon: 'calendar', match: ['/dashboard/calendrier', '/dashboard/reservations'] },
      { href: '/dashboard/apprendre/formations', label: 'Formations', icon: 'formations', match: ['/dashboard/apprendre/formations', '/dashboard/formations'] },
    ],
    actions,
    plusDot: (opts.contratsTodo ?? 0) > 0,
  }
}

/**
 * Onglet allumé : 0 et 1 à gauche du « + », 2 à droite, 3 = Plus (toute autre
 * page de l'espace). Le plus long début d'adresse gagne.
 */
export function activeTab(nav: MobileNav, pathname: string): number {
  if (nav.centerMatch?.some(m => pathname === m || pathname.startsWith(m + '/'))) return -1
  let best = -1, len = -1
  nav.tabs.forEach((t, i) => {
    for (const m of t.match) {
      const hit = t.exact ? pathname === m : pathname === m || pathname.startsWith(m + '/')
      if (hit && m.length > len) { best = i; len = m.length }
    }
  })
  return best === -1 ? 3 : best
}

// ── Menu « Plus » (01/12/2026, maquette validée par Jason : fenêtre compacte
// collée à la barre, au lieu de la page plein écran du 29/11) : les pages
// principales visibles, le reste dans deux groupes repliés (autres pages, compte).
export type MoreIcon = 'refontes' | 'mails' | 'hotes' | 'pros' | 'investisseurs' | 'prospection' | 'social' | 'ventes' | 'sante' | 'contrat' | 'voyageurs' | 'messages' | 'securite' | 'actus' | 'reservations' | 'finances' | 'outils'
  | 'trouver' | 'partenaires' | 'compte' | 'abonnement' | 'aide' | 'stats' | 'clients' | 'devis' | 'estimer' | 'formations' | 'parrainage' | 'avis'
export interface MoreItem { href: string; label: string; icon: MoreIcon; count?: number; dot?: boolean }
export interface MoreMenu {
  /** Toujours visibles */
  main: MoreItem[]
  /** Groupe replié (null = aucun) */
  others: { label: string; items: MoreItem[] } | null
  /** Groupe « Mon compte », replié */
  account: MoreItem[]
}

const ACCOUNT: MoreItem[] = [
  { href: '/dashboard/profil', label: 'Mon compte et réglages', icon: 'compte' },
  { href: '/dashboard/abonnement', label: 'Mon abonnement', icon: 'abonnement' },
  { href: '/dashboard/aide', label: 'Centre d’aide', icon: 'aide' },
]

/** Un groupe replié porte un point si une de ses lignes a du nouveau */
export function groupHasNews(items: MoreItem[]): boolean {
  return items.some(i => i.dot || (i.count ?? 0) > 0)
}

export function moreSections(space: MobileSpace, opts: { contratsTodo?: number; hasNewActualites?: boolean; proNewActus?: boolean; mailCount?: number } = {}): MoreMenu {
  if (space.kind === 'admin') {
    return {
      main: [
        { href: '/dashboard/admin/mails', label: 'Mails', icon: 'mails', count: opts.mailCount ?? 0 },
        { href: '/dashboard/admin/visibilite', label: 'Trafic & SEO', icon: 'trouver' },
        { href: '/dashboard/admin/prospection', label: 'Prospection', icon: 'prospection' },
        { href: '/dashboard/admin/social', label: 'Réseaux sociaux', icon: 'social' },
        { href: '/dashboard/admin/ventes', label: 'Ventes', icon: 'ventes' },
        { href: '/dashboard/admin/refontes', label: 'Annonces Airbnb', icon: 'refontes' },
        { href: '/dashboard/admin/sante', label: 'État de santé', icon: 'sante' },
      ],
      others: {
        label: 'Utilisateurs',
        items: [
          { href: '/dashboard/admin/membres', label: 'Hôtes', icon: 'hotes' },
          { href: '/dashboard/admin/pros', label: 'Pros', icon: 'pros' },
          { href: '/dashboard/admin/investisseurs', label: 'Investisseurs', icon: 'investisseurs' },
        ],
      },
      account: [{ href: '/dashboard/profil', label: 'Mon compte et réglages', icon: 'compte' }],
    }
  }
  if (space.kind === 'pro') {
    const base = METIERS[space.pro].espace
    return {
      main: [
        // Ma fiche : l'Accueil a pris sa place dans la barre (22/12/2026)
        { href: base, label: 'Ma fiche', icon: 'compte' },
        { href: `${base}/statistiques`, label: 'Mes statistiques', icon: 'stats' },
        { href: `${base}/trouver-des-clients`, label: 'Trouver des clients', icon: 'trouver' },
        ...(space.pro === 'cleaner' ? [{ href: `${base}/clients`, label: 'Mes clients', icon: 'clients' as const }] : []),
        { href: `${base}/devis`, label: 'Devis', icon: 'devis' },
        { href: `${base}/actualites`, label: 'Actualités', icon: 'actus', dot: !!opts.proNewActus },
        // Comme en bas du menu de l'ordinateur (07/12/2026, Jason : « oublié sur le téléphone »)
        { href: `${base}/parrainage`, label: 'Parrainage', icon: 'parrainage' },
        { href: `${base}/avis`, label: 'Mes avis', icon: 'avis' },
      ],
      others: null,
      account: ACCOUNT,
    }
  }
  if (space.kind === 'investor') {
    return { main: [{ href: '/dashboard/investir/estimateur', label: 'Estimer un bien', icon: 'estimer' }], others: null, account: ACCOUNT }
  }
  // Hôtes : les 4 pages les plus utiles visibles (choix validé par Jason le 01/12/2026)
  return {
    main: [
      { href: '/dashboard/contrats', label: 'Contrats & paiements', icon: 'contrat', count: opts.contratsTodo ?? 0 },
      { href: '/dashboard/voyageurs', label: 'Mes voyageurs', icon: 'voyageurs' },
      { href: '/dashboard/reservations', label: 'Mes réservations', icon: 'reservations' },
      { href: '/dashboard/finances/revenus', label: 'Mes finances', icon: 'finances' },
    ],
    others: {
      label: 'Autres pages',
      items: [
        { href: '/dashboard/gabarits', label: 'Mes messages', icon: 'messages' },
        { href: '/dashboard/securite', label: 'Vérifier un voyageur', icon: 'securite' },
        { href: '/dashboard/actualites', label: 'S’informer', icon: 'actus', dot: !!opts.hasNewActualites },
        { href: '/dashboard/outils', label: 'Outils', icon: 'outils' },
        { href: '/dashboard/visibilite', label: 'Trouver des voyageurs', icon: 'trouver' },
        { href: '/dashboard/annonce-airbnb', label: 'Mon annonce Airbnb', icon: 'refontes' },
        { href: '/dashboard/entre-hotes/ecosysteme', label: 'Partenaires', icon: 'partenaires' },
      ],
    },
    account: ACCOUNT,
  }
}
