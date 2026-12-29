'use client'
import { useMenuLive } from './MenuLive'

import { writeAdminModeCookie } from '@/lib/admin-mode'
import { writeSidebarCollapsedCookie } from '@/lib/sidebar-collapsed'
import { useState, useEffect, useLayoutEffect, useRef, useMemo, useTransition } from 'react'
import { createPortal } from 'react-dom'
import ShellFallback from '@/components/layout/ShellFallback'
import Link from 'next/link'
import { prefetchFor } from '@/lib/nav/prefetch'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  HouseSimple, GraduationCap, FileText,
  UsersThree, SignOut, X, Gear, ShieldCheck, Heartbeat, EnvelopeSimple, Users, BookOpen, Newspaper, ListChecks,
  FacebookLogo, CaretDown, ChartBar, CalendarBlank, Heart,
  ChatsCircle, Calculator, Camera, Sparkle, Tray, AddressBook,
  CaretDoubleLeft, SidebarSimple, UserCircle, CreditCard, Question, ArrowUpRight, Star,
  ChartLineUp, MagicWand, Compass, Briefcase, ShareNetwork, PaperPlaneTilt, LinkSimple, MagnifyingGlass, CalendarCheck, Signature, Megaphone,
  Broom, Wrench, Check, Plus, ChatText, ArrowLeft, Receipt, Binoculars, PresentationChart,
  Handshake, Moon, Sun, Gift, SealCheck,
} from '@phosphor-icons/react/dist/ssr'
import { useTheme } from '@/components/ThemeProvider'
import JmLogo from '@/components/JmLogo'
import RailTip from '@/components/layout/RailTip'
import PropertySelector from '@/components/layout/PropertySelector'
import type { PropertyLite } from '@/lib/queries/active-property'
import { signOutHere } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { UserSpace } from '@/lib/queries/spaces'
import { METIERS, KINDS, type ProKind } from '@/lib/pros/metiers'

// Icône de « Ma fiche » selon le métier
const PRO_ICONS: Record<ProKind, React.ElementType> = { photographer: Camera, cleaner: Sparkle, depannage: Wrench }

// Icône de chaque espace dans le menu du compte
const SPACE_ICONS: Record<UserSpace['key'], React.ElementType> = {
  host: HouseSimple, photographer: Camera, cleaner: Broom, depannage: Wrench, investor: ChartLineUp,
}

// Sidebar refondue (Étape 2/7 du refactor — cf. docs/REFACTOR-DASHBOARD.md).
// De 20 items à 10 : bloc quotidien (7) + bloc "Faire grandir" (3).
// Les items retirés (Mes Logements, Guide LCD, Encaissements, Performances,
// Prix & Marché, Audit GBP, QR & Affiches, Groupes FB, Écosystème LCD)
// restent accessibles via leur URL directe — ils sont officiellement fusionnés
// aux étapes 4-6. Les libellés "Mes finances", "Outils", "Apprendre",
// "Entre Hôtes" pointent temporairement vers la page principale du groupe
// (fusion réelle à venir).
//
// À NE PAS PERDRE : cette structure doit toujours servir le mono-bien actif
// avec des libellés en français humain (pas de jargon hôtelier).
type NavItemDef = {
  href: string
  label: string
  icon: React.ElementType
  // Affiche un point pulsant rouge (utilisé pour Actualités quand il y a du neuf)
  pulseIf?: 'hasNewActualites' | 'hasNewFormation'
  /** Compteur affiché à droite (17/10/2026) */
  countKey?: 'contratsTodo'
  // Préfixes de pathname qui doivent aussi allumer cet item, en plus de `href`.
  // Nécessaire pour les hubs à onglets/cartes dont le href pointe sur UNE
  // sous-page (ex: Mes finances → /finances/revenus) : sans ça, l'item
  // s'éteint dès qu'on va sur un onglet frère (Encaissements, Performances…).
  activeMatch?: string[]
}
// Sept. 2026 (retours de Jason sur le menu) :
// - « Actualités » reste en 2e position : la veille est un axe fort, Jason
//   la veut visible en haut (essai de la déplacer plus bas annulé).
// - Pas d'entrée « Mes logements » : on y accède par le sélecteur de
//   logement en bas de la sidebar (« Gérer mes logements »).
// - « Mes messages » (01/10/2026, Jason : « rangé avec les outils c'est
//   bizarre ») : la séquence de messages du logement (instructions d'arrivée,
//   départ, avis) revient dans le menu, après Mes voyageurs. Rangée avant
//   dans Outils. Ce sont des messages à copier, pas une boîte de
//   réception : la page le dit dans son bandeau.
// - Le premier bloc a un titre, comme le second.
const navGroups: Array<{ label: string | null; items: NavItemDef[] }> = [
  // Menu hôte resserré (18/11/2026, proposition validée par Jason) : de 16 à
  // 12 entrées, aucune page supprimée sauf Idées.
  // - Sécurité voyageur : rangée dans le bouton SOS (en-tête), la page garde
  //   son adresse (liens des fiches voyageur, du guide, de l'accueil).
  // - Guide LCD : rejoint Actualités (onglets « Actualités » / « Guide LCD »,
  //   VeilleTabBar) ; Jason : « le guide doit aussi évoluer, comme les
  //   actualités ». Il reste ainsi en 2e position, pas caché.
  // - Entre Hôtes devient « Partenaires » (ouvre Partenaires & outils) ;
  //   Questions & réponses reste en 2e onglet : le forum fait partie des
  //   formules (2 questions par mois, illimité en Standard), sa suppression
  //   attend l'accord de Jason sur l'offre.
  // - Idées supprimée partout (personne ne s'en servait).
  // Actualités reste en 2e position (axe fort de la marque).
  {
    label: 'Au quotidien',
    items: [
      { href: '/dashboard',             label: 'Accueil',           icon: HouseSimple },
      {
        href: '/dashboard/actualites',  label: 'S\'informer', icon: Newspaper, pulseIf: 'hasNewActualites',
        activeMatch: ['/dashboard/actualites', '/dashboard/apprendre/guide', '/dashboard/guide'],
      },
      { href: '/dashboard/calendrier',  label: 'Calendrier',        icon: CalendarBlank },
      // Mes réservations : page dédiée (KPIs, filtres, détail voyageur).
      { href: '/dashboard/reservations', label: 'Mes réservations', icon: ListChecks },
    ],
  },
  {
    // Le chemin d'une réservation directe : le carnet, les messages à
    // envoyer, le contrat et le paiement.
    label: 'Mes voyageurs',
    items: [
      { href: '/dashboard/voyageurs',   label: 'Mes voyageurs',     icon: Users },
      // Mes messages (01/10/2026, Jason : « rangé avec les outils c'est
      // bizarre ») : messages à copier, pas une boîte de réception.
      { href: '/dashboard/gabarits',    label: 'Mes messages',      icon: ChatText },
      // Compteur : éléments « À traiter » de la page (lib/contracts/nav-count.ts)
      { href: '/dashboard/contrats',    label: 'Contrats & paiements', icon: Signature, countKey: 'contratsTodo' },
    ],
  },
  {
    // Ce qui sert à décider : les chiffres de l'activité et les simulateurs.
    label: 'Mes chiffres',
    items: [
      // PERF : pointe directement sur l'onglet par défaut (revenus) au lieu
      // de /dashboard/finances qui redirige côté serveur.
      { href: '/dashboard/finances/revenus', label: 'Mes finances',      icon: ChartBar, activeMatch: ['/dashboard/finances'] },
      // Outils : hub (simulateurs, prix, QR) ; les outils vivent en
      // URL de premier niveau (cf. outils/page.tsx).
      {
        href: '/dashboard/outils', label: 'Outils', icon: Calculator,
        activeMatch: ['/dashboard/outils', '/dashboard/simulateurs', '/dashboard/calculateurs', '/dashboard/outils-impression'],
      },
    ],
  },
  {
    label: 'Faire grandir mon activité',
    items: [
      // Trouver des voyageurs : groupes Facebook + fiche Google.
      {
        href: '/dashboard/visibilite', label: 'Trouver des voyageurs', icon: Megaphone,
        activeMatch: ['/dashboard/visibilite', '/dashboard/communaute', '/dashboard/audit-gbp'],
      },
      // Refaire, créer ou noter son annonce, et le suivi d'une commande (29/12/2026)
      { href: '/dashboard/annonce-airbnb', label: 'Mon annonce Airbnb', icon: MagicWand },
      // Point « du neuf » tant qu'une formation de moins de 45 jours n'a pas été vue.
      { href: '/dashboard/apprendre/formations', label: 'Formations', icon: GraduationCap, activeMatch: ['/dashboard/apprendre/formations', '/dashboard/formations'], pulseIf: 'hasNewFormation' },
      // Partenaires & outils (ancien onglet d'Entre Hôtes, adresse conservée).
      { href: '/dashboard/entre-hotes/ecosysteme', label: 'Partenaires', icon: Handshake, activeMatch: ['/dashboard/entre-hotes', '/dashboard/ecosysteme', '/dashboard/chez-nous'] },
    ],
  },
]

// Sidebar admin segmentée (29/09/2026, demande de Jason : « ça commence à
// faire beaucoup ») : 4 blocs titrés. « Contenu » est replié par défaut
// (ouvert automatiquement quand on est sur une de ses pages).
type AdminItem = { href: string; label: string; Icon: React.ElementType; activeMatch?: string[]; countKey?: 'qg' | 'mails' }
// Menu admin regroupé (18/11/2026, maquette validée par Jason : « je commence
// à en avoir partout ») : 9 entrées au lieu de 19. Les pages d'un même sujet
// ont des onglets (AdminSectionTabs, app/dashboard/admin/layout.tsx) ; toutes
// les adresses restent valables. Contenu (actualités, formations, guide,
// modèles, groupes) sorti du menu à la demande de Jason (« je ne l'utilise
// jamais ») : pages gardées, sans lien.
const adminGroups: Array<{ key: string; label: string; items: AdminItem[]; collapsible?: boolean }> = [
  {
    key: 'pilotage', label: 'Pilotage', items: [
      { href: '/dashboard/admin',             label: 'Vue d\'ensemble', Icon: Gear },
      // Mails (22/12/2026) : contact@guidhote.fr (OVH) et jasonmarinho.com (Hostinger) au même endroit
      { href: '/dashboard/admin/mails',       label: 'Mails',           Icon: EnvelopeSimple, countKey: 'mails' },
      // QG : demandes d'hôtes, Driing, signalements et suggestions ; pastille = à traiter
      { href: '/dashboard/admin/qg',          label: 'QG demandes',     Icon: ShieldCheck, countKey: 'qg', activeMatch: ['/dashboard/admin/qg', '/dashboard/admin/suivi'] },
      // État de santé : paiements, cautions, Stripe, iCal, e-mails, tâches, migrations
      { href: '/dashboard/admin/sante',       label: 'État de santé',   Icon: Heartbeat },
      // Ventes : objectifs (Supabase / Vercel Pro), entonnoirs, membres à réveiller
      { href: '/dashboard/admin/ventes',      label: 'Ventes',          Icon: ChartLineUp },
      { href: '/dashboard/admin/refontes',    label: 'Annonces Airbnb', Icon: MagicWand },
    ],
  },
  {
    key: 'comptes', label: 'Utilisateurs', items: [
      { href: '/dashboard/admin/membres', label: 'Hôtes', Icon: UsersThree, activeMatch: ['/dashboard/admin/membres', '/dashboard/admin/investisseurs'] },
      { href: '/dashboard/admin/pros', label: 'Pros', Icon: Briefcase, activeMatch: ['/dashboard/admin/pros', '/dashboard/admin/photographes', '/dashboard/admin/menage', '/dashboard/admin/depannage'] },
    ],
  },
  {
    key: 'croissance', label: 'Croissance', items: [
      // Visibilité (Search Console, visites), Provenance (liens suivis), Référencement (indexation)
      { href: '/dashboard/admin/visibilite', label: 'Trafic & SEO', Icon: Binoculars, activeMatch: ['/dashboard/admin/visibilite', '/dashboard/admin/provenance', '/dashboard/admin/indexation'] },
      { href: '/dashboard/admin/prospection', label: 'Prospection',     Icon: PaperPlaneTilt },
      { href: '/dashboard/admin/social',      label: 'Réseaux sociaux', Icon: ShareNetwork },
    ],
  },
]

/** Menu des pros : demandes pas encore ouvertes et actualités du métier non vues */
export interface ProNav {
  demandes: Partial<Record<ProKind, number>>
  newActus: { photographer: boolean; cleaner: boolean }
}

interface SidebarProps {
  /** Mode admin de l'appareil lu par le serveur (cookie jm-admin-mode) : le
   *  menu admin est rendu tout de suite, sans bascule après le chargement */
  initialAdminMode?: boolean
  mobileOpen?: boolean
  /** Menu réduit d'après le cookie de l'appareil (ordinateur seulement) */
  initialCollapsed?: boolean
  onClose?: () => void
  isAdmin?: boolean
  isContributor?: boolean
  /** Date de dernière visite de la page Actualités (DB, suit le compte). */
  lastSeenActualitesAt?: string | null
  /** Pré-calculé côté serveur dans le layout : évite une requête DB à chaque navigation. */
  hasNewActualites?: boolean
  /** Date de mise en ligne de la formation la plus récente (moins de 45 jours), sinon null */
  newFormationAt?: string | null
  /** Affiche l'entrée "Encaissements" seulement si l'hôte utilise Stripe Connect.
   *  Évite le clutter pour les hôtes qui n'encaissent que via Airbnb/Booking. */
  hasStripeAccount?: boolean
  /** Liste des logements de l'utilisateur — alimente le sélecteur en bas. */
  allProperties?: PropertyLite[]
  /** UUID du logement actif (cookie) ou 'all' pour la vue agrégée. */
  activePropertyId?: string
  /** Nom complet, pour affichage dans la carte user en bas de sidebar. */
  userName?: string
  /** Label du plan (Découverte / Standard / Membre Driing / Administrateur). */
  userPlanLabel?: string
  /** userId : pour le lien vers /chez-nous/membre/[id] depuis le menu user. */
  userId?: string
  /** Espaces multi-rôles (Hôte + Photographe + Ménage) — permet de switcher
   *  entre ses fiches pro depuis le menu user en bas-gauche. */
  spaces?: Array<{ key: UserSpace['key']; label: string; href: string; subtitle?: string | null; active: boolean }>
  /** Menu des pros (17/10/2026) : compteur « Demandes reçues », point « du neuf » sur « Actualités » */
  proNav?: ProNav
  /** Menu hôte : éléments « À traiter » de Contrats & paiements */
  contratsTodo?: number
}

export default function Sidebar({ initialAdminMode = false, initialCollapsed = false, mobileOpen, onClose, isAdmin, isContributor, lastSeenActualitesAt, hasNewActualites: initialHasNewActualites = false, newFormationAt = null, hasStripeAccount = false, allProperties, activePropertyId, userName, userPlanLabel, userId, spaces = [], proNav: proNavProp, contratsTodo: contratsTodoProp = 0 }: SidebarProps) {
  const pathname = usePathname()
  // Surlignage qui glisse d'un lien du menu à l'autre (30/11/2026, Jason :
  // « sur le menu, trouve quelque chose de sympa ») : une seule pastille,
  // déplacée dès le clic vers le lien choisi, sans attendre la page.
  const navRef = useRef<HTMLElement | null>(null)
  const [clickedHref, setClickedHref] = useState<string | null>(null)
  const [navHl, setNavHl] = useState<{ top: number; left: number; width: number; height: number } | null>(null)
  useEffect(() => { setClickedHref(null) }, [pathname])
  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const el = nav.querySelector<HTMLElement>('.jm-nav-item--active')
    if (!el) { if (navHl) setNavHl(null); return }
    const nr = nav.getBoundingClientRect(), er = el.getBoundingClientRect()
    const next = { top: er.top - nr.top + nav.scrollTop, left: er.left - nr.left, width: er.width, height: er.height }
    if (!navHl || navHl.top !== next.top || navHl.left !== next.left || navHl.width !== next.width || navHl.height !== next.height) setNavHl(next)
  })
  // Compteurs arrivés après le cadre (MenuLive), sinon ceux passés en props
  const live = useMenuLive()
  const proNav = live?.proNav ?? proNavProp
  const contratsTodo = live?.contratsTodo ?? contratsTodoProp
  // Le rôle pro est dérivé du pathname côté client : le layout (server) est
  // mémorisé par le router cache entre routes sœurs, donc une prop calculée
  // depuis `headers()` reste figée après un client-nav. usePathname() lui
  // change à chaque navigation, ce qui garantit que la sidebar suit l'espace.
  const proRole: ProKind | null = KINDS.find(k => pathname?.startsWith(METIERS[k].espace)) ?? null
  // Espace investisseur : nav dédiée et DÉTACHÉE des opérations hôte
  // (pas de Calendrier/Réservations/Voyageurs). Pour les comptes qui ne
  // viennent que pour investir, on ne mélange pas les deux univers.
  const investorMode = pathname?.startsWith('/dashboard/investir') ?? false
  const router = useRouter()
  const [hasNewActualites, setHasNewActualites] = useState(initialHasNewActualites)
  const [proNewActus, setProNewActus] = useState<Record<string, boolean>>(proNav?.newActus ?? { photographer: false, cleaner: false })
  // Le menu reste monté d'une page à l'autre : on suit les nouvelles valeurs du
  // serveur (une actualité publiée pendant la visite fait apparaître le point)
  const newPhoto = proNav?.newActus.photographer ?? false
  const newMenage = proNav?.newActus.cleaner ?? false
  useEffect(() => { setProNewActus({ photographer: newPhoto, cleaner: newMenage }) }, [newPhoto, newMenage])
  useEffect(() => { setHasNewActualites(initialHasNewActualites) }, [initialHasNewActualites])

  // Point « du neuf » sur Formations : une formation récente pas encore vue
  // (date de la dernière visite du catalogue gardée dans ce navigateur)
  const [hasNewFormation, setHasNewFormation] = useState(false)
  useEffect(() => {
    if (!newFormationAt) { setHasNewFormation(false); return }
    const onCatalogue = pathname?.startsWith('/dashboard/apprendre/formations') || pathname?.startsWith('/dashboard/formations')
    try {
      if (onCatalogue) { localStorage.setItem('formations-vues-le', new Date().toISOString()); setHasNewFormation(false); return }
      setHasNewFormation((localStorage.getItem('formations-vues-le') ?? '') < newFormationAt)
    } catch { setHasNewFormation(false) }
  }, [newFormationAt, pathname])

  // ── Collapse sidebar (mode icônes seulement) ──
  // Persisté en localStorage. Update la CSS var --sidebar-w globale pour
  // que Header + main content s'ajustent automatiquement.
  // État initial lu par le serveur dans le cookie (05/12/2026) : le menu sort
  // directement à la bonne largeur, sans saut au chargement
  const [collapsed, setCollapsed] = useState(!!initialCollapsed && mobileOpen === undefined)
  // Menu de l'ordinateur (pas le tiroir du téléphone, qui reçoit mobileOpen) :
  // menu du compte sur le côté et bouton clair / sombre en bas (29/11/2026)
  const isDrawer = mobileOpen !== undefined
  const { theme, toggleTheme } = useTheme()
  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('sidebar-collapsed') : null
    // Le tiroir du téléphone n'est jamais réduit
    if (mobileOpen !== undefined) return
    setCollapsed(stored === 'true')
    writeSidebarCollapsedCookie(stored === 'true')
  }, [mobileOpen])
  useEffect(() => {
    if (typeof window === 'undefined' || mobileOpen !== undefined) return
    document.documentElement.style.setProperty('--sidebar-w', collapsed ? '68px' : '252px')
  }, [collapsed, mobileOpen])
  function toggleCollapsed() {
    setCollapsed(v => {
      const next = !v
      try { localStorage.setItem('sidebar-collapsed', String(next)) } catch {}
      writeSidebarCollapsedCookie(next)
      return next
    })
  }

  // ── Mode Admin toggle ──
  // Quand actif (admin uniquement), remplace la sidebar hôte par une
  // sidebar admin dédiée. Persisté en localStorage. Toggle depuis menu user.
  // 25/11/2026 (« 3 flashs » à l'ouverture en mode admin) : état initial lu
  // par le serveur dans le cookie. Avant : toujours faux au premier rendu, le
  // menu hôte s'affichait puis basculait sur le menu admin après le chargement.
  const [adminMode, setAdminMode] = useState(initialAdminMode && !!isAdmin)
  const [contentOpen, setContentOpen] = useState(false)
  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('admin-mode') : null
    const active = stored === 'true' && !!isAdmin
    setAdminMode(active)
    writeAdminModeCookie(active)
    // Reconnexion avec le mode admin resté actif : la sidebar bascule sur
    // "Vue d'ensemble" mais le login redirige toujours vers /dashboard
    // (l'accueil hôte) — incohérent (sidebar admin + contenu hôte affichés
    // ensemble). On aligne le contenu sur la sidebar au lieu de forcer un
    // retour silencieux en mode hôte.
    if (active && pathname === '/dashboard') router.replace('/dashboard/admin')
  }, [isAdmin, pathname, router])
  // Passage d'un mode à l'autre : la page d'arrivée peut mettre plusieurs
  // secondes à se calculer (Accueil hôte : 6 à 11 s pendant les ralentissements
  // de Supabase du 30/09/2026). Sans rien à l'écran, l'ancienne page restait
  // affichée et Jason croyait que le passage n'avait pas marché.
  // L'écran n'apparaît qu'au-delà de 0,45 s (sinon flash de 0,1 s quand la
  // page est rapide, pris pour un bug) et s'efface en fondu à l'arrivée.
  const [switching, startSwitch] = useTransition()
  const [switchTarget, setSwitchTarget] = useState<'admin' | 'hote' | null>(null)
  const [switchScreen, setSwitchScreen] = useState<'off' | 'on' | 'out'>('off')
  useEffect(() => {
    if (switching) {
      const t = window.setTimeout(() => setSwitchScreen('on'), 450)
      return () => window.clearTimeout(t)
    }
    setSwitchScreen(prev => (prev === 'on' ? 'out' : 'off'))
    const t = window.setTimeout(() => { setSwitchScreen('off'); setSwitchTarget(null) }, 450)
    return () => window.clearTimeout(t)
  }, [switching])
  function prefetchAdminTarget() {
    try { router.prefetch(adminMode ? '/dashboard' : '/dashboard/admin') } catch { /* ignore */ }
  }
  function toggleAdminMode() {
    const next = !adminMode
    setSwitchTarget(next ? 'admin' : 'hote')
    setAdminMode(next)
    try { localStorage.setItem('admin-mode', String(next)) } catch {}
    writeAdminModeCookie(next)
    // Navigation auto vers la page pertinente : entrer en mode admin
    // ouvre la Vue d'ensemble admin ; en sortir revient a l'Accueil hote.
    // Sinon Jason restait sur la derniere page consultee dans l'autre mode,
    // ce qui etait deroutant (ex : reste sur /admin/photographes en mode
    // hote alors que le user n'a plus le contexte admin).
    // (Hors du setState : un effet de bord dans une fonction de mise à jour
    // peut être rejoué par React.)
    startSwitch(() => router.push(next ? '/dashboard/admin' : '/dashboard'))
  }

  // Téléphone : les liens du menu ne sont pas visibles tant que le tiroir est
  // fermé, donc Next ne les précharge jamais. À l'ouverture, on précharge
  // chaque page du menu : au toucher, son squelette s'affiche tout de suite
  // au lieu d'attendre le serveur (remarqué par Jason : « la navigation est longue »).
  useEffect(() => {
    if (!mobileOpen) return
    const hrefs = adminMode
      ? adminGroups.flatMap(g => g.items.map(i => i.href))
      : navGroups.flatMap(g => g.items.map(i => i.href))
          // Mes finances (layout qui calcule les chiffres) et Accueil (calcul
          // complet) : trop lourds à précharger (lib/nav/prefetch.ts)
          .filter(h => prefetchFor(h) !== false)
    const t = window.setTimeout(() => hrefs.forEach(h => { try { router.prefetch(h) } catch { /* ignore */ } }), 150)
    return () => window.clearTimeout(t)
  }, [mobileOpen, adminMode, router])

  // ── Menu user (bas de sidebar, s'ouvre vers le haut) ──
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  // Le préchargement de la page d'arrivée du mode admin se faisait à chaque
  // ouverture de ce menu (Vue d'ensemble : 4 à 8 s de calcul serveur). Depuis
  // le 18/11/2026 la bascule est sous le logo : préchargement au survol de la
  // bascule seulement (prefetchAdminTarget).
  const userMenuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!userMenuOpen) return
    function handler(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [userMenuOpen])

  useEffect(() => {
    const proPage = pathname === '/dashboard/ma-fiche-photographe/actualites' ? 'photographer'
      : pathname === '/dashboard/ma-fiche-menage/actualites' ? 'cleaner'
      : pathname === '/dashboard/ma-fiche-depannage/actualites' ? 'depannage' : null
    if (pathname !== '/dashboard/actualites' && !proPage) return
    // L'utilisateur visite la page : on efface le badge immédiatement côté client.
    if (proPage) setProNewActus(prev => ({ ...prev, [proPage]: false }))
    else setHasNewActualites(false)
    fetch('/api/me/mark-seen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: proPage === 'photographer' ? 'actualites_photographe' : proPage === 'cleaner' ? 'actualites_menage' : proPage === 'depannage' ? 'actualites_depannage' : 'actualites' }),
    }).catch(() => {})
  }, [pathname])

  async function handleSignOut() {
    await signOutHere()
    // Redirection DURE (pas router.push) : force le rechargement complet pour
    // purger la session côté serveur + le router cache. Un router.push laissait
    // le layout authentifié en cache → il fallait cliquer plusieurs fois.
    window.location.assign('/auth/login')
  }

  const searchParams = useSearchParams()

  // Collecte tous les hrefs de la sidebar (nav principale + admin) pour la
  // resolution de l'active state. Regle : le href avec le match le plus
  // profond gagne — sinon `/dashboard/admin` (Vue d'ensemble) serait actif
  // en meme temps que `/dashboard/admin/photographes` quand on est sur la
  // sous-page (les 2 sont prefixes valides du pathname).
  const allHrefs = useMemo(() => [
    ...navGroups.flatMap(g => g.items.map(i => i.href)),
    ...adminGroups.flatMap(g => g.items.flatMap(i => [i.href, ...(i.activeMatch ?? [])])),
    // Pages admin sans entrée dans le menu (18/11/2026 : Contenu retiré, pages
    // ouvertes depuis le QG) : sinon « Vue d'ensemble » s'allume dessus.
    ...['actualites', 'formations', 'guides', 'gabarits', 'communaute', 'demandes', 'driing', 'signalements', 'sos-feedback', 'suggestions'].map(x => `/dashboard/admin/${x}`),
    // Espaces pros : necessaires au "match le plus profond gagne", sinon
    // "Ma fiche" reste active sur /demandes (les 2 items allumes).
    '/dashboard/ma-fiche-photographe',
    // Bas du menu des pros (06/12/2026) : Parrainage et Mes avis
    ...KINDS.map(k => `${METIERS[k].espace}/accueil`),
    ...KINDS.flatMap(k => [`${METIERS[k].espace}/parrainage`, `${METIERS[k].espace}/avis`]),
    '/dashboard/ma-fiche-photographe/demandes',
    '/dashboard/ma-fiche-photographe/clients',
    '/dashboard/ma-fiche-photographe/trouver-des-clients',
    '/dashboard/ma-fiche-menage/trouver-des-clients',
    '/dashboard/ma-fiche-photographe/devis',
    '/dashboard/ma-fiche-photographe/facturation',
    '/dashboard/ma-fiche-photographe/statistiques',
    '/dashboard/ma-fiche-photographe/actualites',
    '/dashboard/ma-fiche-menage',
    '/dashboard/ma-fiche-menage/demandes',
    '/dashboard/ma-fiche-menage/clients',
    '/dashboard/ma-fiche-menage/devis',
    '/dashboard/ma-fiche-menage/facturation',
    '/dashboard/ma-fiche-menage/planning',
    '/dashboard/ma-fiche-menage/statistiques',
    '/dashboard/ma-fiche-menage/actualites',
    ...['', '/demandes', '/clients', '/trouver-des-clients', '/devis', '/facturation', '/statistiques'].map(p => `${METIERS.depannage.espace}${p}`),
    // Espace investisseur : idem, sinon "Accueil" reste actif sur /estimateur.
    '/dashboard/investir',
    '/dashboard/investir/estimateur',
    '/dashboard/investir/comparateur',
    '/dashboard/investir/simulateurs',
  ], [])

  function NavItem({ href, label, Icon, adminColor, notifDot, activeMatch, count }: { href: string; label: string; Icon: React.ElementType; adminColor?: boolean; notifDot?: boolean; activeMatch?: string[]; count?: number }) {
    // Active state :
    // - /dashboard exact (sinon toutes les pages seraient "active")
    // - Si href contient une querystring (ex Mes reservations = /calendrier?view=list),
    //   on compare pathname + querystring
    // - Sinon match exact OU match prefix (sur `href`, ou sur chaque préfixe
    //   `activeMatch` fourni pour les hubs à onglets/cartes) avec regle
    //   "match le plus profond gagne"
    let active: boolean
    if (href === '/dashboard') {
      active = pathname === '/dashboard'
    } else if (href.includes('?')) {
      const [hrefPath, hrefQs] = href.split('?')
      const wanted = new URLSearchParams(hrefQs)
      let qsMatch = true
      wanted.forEach((val, key) => { if (searchParams?.get(key) !== val) qsMatch = false })
      active = pathname === hrefPath && qsMatch
    } else {
      // Cas special : sur /calendrier?view=list, "Calendrier" ne doit pas
      // etre actif (c'est "Mes reservations" qui l'est via matching qs).
      const onCalendrierList = pathname === '/dashboard/calendrier' && searchParams?.get('view') === 'list'
      if (href === '/dashboard/calendrier' && onCalendrierList) {
        active = false
      } else {
        const prefixes = activeMatch ?? [href]
        active = prefixes.some(p => {
          if (pathname === p) return true
          if (!pathname.startsWith(p + '/')) return false
          // Match prefix : actif SEULEMENT si aucun autre href de la sidebar
          // ne fait un match plus profond. Ex : sur /dashboard/admin/photographes,
          // /dashboard/admin fait un prefix match mais /dashboard/admin/photographes
          // fait un match exact plus profond → /dashboard/admin n'est PAS actif.
          const hasDeeperMatch = allHrefs.some(other =>
            other !== href
            && other.startsWith(p + '/')
            && (pathname === other || pathname.startsWith(other + '/')),
          )
          return !hasDeeperMatch
        })
      }
    }
    if (clickedHref) active = href === clickedHref
    return (
      <Link
        href={href}
        prefetch={prefetchFor(href)}
        onClick={(e) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) setClickedHref(href); onClose?.() }}
        className={active ? 'jm-nav-item jm-nav-item--active' : 'jm-nav-item'}
        aria-label={collapsed ? `${label}${count ? ` (${count})` : ''}` : undefined}
        data-tip={collapsed ? label : undefined}
        data-tip-plus={collapsed ? (count ? `${count} à traiter` : notifDot ? 'du neuf' : undefined) : undefined}
        style={{
          ...styles.navItem,
          ...(active ? styles.navItemActive : {}),
          ...(!active && adminColor ? { color: 'var(--nav-admin-color)' } : {}),
        }}
      >
        <div style={{ position: 'relative', flexShrink: 0, display: 'flex' }}>
          <Icon size={collapsed ? 20 : 18} weight={active ? 'fill' : 'regular'} />
          {notifDot && !active && <span style={collapsed ? { ...styles.notifDot, background: 'var(--accent-text)' } : styles.notifDot} />}
        </div>
        {collapsed && !!count && count > 0 && <span className="jm-rail-n" aria-hidden>{count > 99 ? '99+' : count}</span>}
        {/* Une seule ligne (30/11/2026) : « Contrats & paiements » + compteur passait sur deux lignes */}
        {!collapsed && <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>}
        {/* Compteur (demandes pas encore ouvertes) : à la place du point actif */}
        {!!count && count > 0 && !collapsed && (
          <span style={styles.navCount} aria-label={`${count} nouvelle${count > 1 ? 's' : ''}`}>{count > 99 ? '99+' : count}</span>
        )}
        {active && !collapsed && !(count && count > 0) && <div style={styles.activeDot} />}
      </Link>
    )
  }

  return (
    <>
      {switchScreen !== 'off' && switchTarget && typeof document !== 'undefined' && createPortal(
        <ShellFallback
          variant={switchScreen === 'out' ? 'out' : 'instant'}
          message={switchTarget === 'admin' ? 'Passage en mode admin…' : 'Retour à ton espace hôte…'}
        />,
        document.body,
      )}
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            zIndex: 98, backdropFilter: 'blur(4px)',
          }}
        />
      )}

      <aside
        className={`dash-sidebar${mobileOpen ? ' open' : ''}${collapsed ? ' collapsed' : ''}`}
        data-collapsed={collapsed ? 'true' : 'false'}
        style={styles.sidebar}
      >
        {/* Logo + bouton collapse. Layout adaptatif :
            - Étendu : logo à gauche + bouton chevron à droite
            - Réduit : logo centré en haut + bouton chevron centré en-dessous
            Ça garantit que le bouton reste TOUJOURS visible pour permettre
            de ré-étendre la sidebar. */}
        <div style={{ ...styles.logoWrap, ...(collapsed ? { flexDirection: 'column' as const, gap: '8px', padding: '10px 6px 6px', borderBottom: 'none' } : {}) }}>
          {collapsed ? (
            // Menu réduit (22/12/2026) : le logo devient, au survol, le bouton qui rouvre le menu
            <button type="button" className="jm-rail-logo" onClick={toggleCollapsed} aria-label="Agrandir le menu" data-tip="Agrandir le menu">
              <span className="jm-rail-mark"><JmLogo size={34} adaptive /></span>
              <span className="jm-rail-open"><SidebarSimple size={21} /></span>
            </button>
          ) : (
            <a href="https://guidhote.fr" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', flex: 1, minWidth: 0 }}>
              {/* Icône et nom Guidhôte (13/12/2026) */}
              <JmLogo size={34} adaptive />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="jm-logo-dark" src="/marque/guidhote-texte-sombre.svg" alt="Guidhôte" height={22} style={{ height: 22, width: 'auto' }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="jm-logo-light" src="/marque/guidhote-texte-clair.svg" alt="" height={22} style={{ height: 22, width: 'auto' }} />
            </a>
          )}
          {/* Bouton collapse (desktop uniquement — mobile utilise le close X) */}
          {!onClose && !collapsed && (
            <button
              onClick={toggleCollapsed}
              style={styles.collapseBtn}
              title="Réduire le menu"
              aria-label="Réduire le menu"
            >
              <CaretDoubleLeft size={15} weight="bold" />
            </button>
          )}
          {onClose && (
            <button onClick={onClose} style={styles.closeBtn} className="dash-close-btn">
              <X size={18} />
            </button>
          )}
        </div>

        {/* Bascule Hôte | Admin (18/11/2026, maquette validée par Jason, comme
            le « mode test » de Stripe) : un clic, toujours visible, dans le
            cadre. Comptes admin seulement (profile.role === 'admin', 2 comptes) ;
            rien n'est rendu pour les autres. Menu réduit : deux icônes. */}
        {isAdmin && (collapsed ? (
          <div role="radiogroup" aria-label="Mode d'affichage" className="jm-rail-mode" onPointerEnter={prefetchAdminTarget}>
            <span aria-hidden style={{ transform: adminMode ? 'translateY(100%)' : 'none' }} />
            {([
              { admin: false, label: proRole || investorMode ? 'Mon espace' : 'Mode hôte', Icon: proRole ? PRO_ICONS[proRole] : investorMode ? ChartLineUp : HouseSimple },
              { admin: true, label: 'Mode admin', Icon: ShieldCheck },
            ]).map(o => (
              <button key={o.label} type="button" role="radio" aria-checked={adminMode === o.admin} aria-label={o.label} data-tip={o.label}
                onClick={() => { if (adminMode !== o.admin) toggleAdminMode() }}>
                <o.Icon size={18} weight={adminMode === o.admin ? 'fill' : 'regular'} />
              </button>
            ))}
          </div>
        ) : (
          <div role="radiogroup" aria-label="Mode d'affichage" style={styles.modeSeg} onPointerEnter={prefetchAdminTarget} onTouchStart={prefetchAdminTarget}>
            {/* Pastille qui glisse d'un côté à l'autre (30/11/2026, Jason : « un joli glissé ») */}
            <span aria-hidden style={{ ...styles.modePill, transform: adminMode ? 'translateX(calc(100% + 2px))' : 'none' }} />
            {([
              { admin: false, label: proRole === 'photographer' ? 'Photo' : proRole === 'cleaner' ? 'Ménage' : proRole === 'depannage' ? 'Dépannage' : investorMode ? 'Investir' : 'Hôte' },
              { admin: true, label: 'Admin' },
            ]).map(o => {
              const on = adminMode === o.admin
              return (
                <button
                  key={o.label}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => { if (!on) toggleAdminMode() }}
                  style={{
                    ...styles.modeSegBtn,
                    background: 'transparent',
                    color: on ? 'var(--bg)' : 'var(--nav-item)',
                    cursor: on ? 'default' : 'pointer',
                  }}
                >
                  {o.label}
                </button>
              )
            })}
          </div>
        ))}

        {/* Navigation */}
        <nav style={collapsed ? { ...styles.nav, padding: '8px 6px' } : styles.nav} ref={navRef}>
          {navHl && <span aria-hidden className="jm-nav-hl" style={{ top: navHl.top, left: navHl.left, width: navHl.width, height: navHl.height }} />}
          {investorMode ? (
            /* Sidebar dédiée à l'espace investisseur — détachée de l'hôte.
               Volontairement minimale (on l'enrichira) : le cœur du parcours
               pré-achat (estimer → prévisionnel PDF → projets) reste ici. */
            <div>
              {!collapsed && <div style={styles.sectionLabel}>Mon espace investisseur</div>}
              <div style={styles.navSection}>
                <NavItem href="/dashboard/investir" label="Mon achat" Icon={Compass} />
                <NavItem href="/dashboard/investir/estimateur" label="Estimer un bien + PDF" Icon={ChartLineUp} />
                <NavItem href="/dashboard/investir/comparateur" label="Comparer les villes" Icon={ChartBar} />
                <NavItem href="/dashboard/investir/simulateurs" label="Rentabilité & fiscalité" Icon={Calculator} />
              </div>
            </div>
          ) : proRole ? (
            /* Menu des pros (17/10/2026, proposition validée par Jason) : blocs
               titrés comme l'espace hôte. Ménage : « Au quotidien » (planning)
               en tête ; puis Ma vitrine, Mes clients (avec le compteur des
               demandes pas encore ouvertes), Rester informé (point « du neuf »
               sur les actualités du métier). */
            (() => {
              const base = METIERS[proRole].espace
              // Vue admin de l'espace d'un pro (?id=, 22/12/2026) : le même menu
              // que le pro, chaque lien garde ?id= (sinon il mènerait à la fiche
              // de l'admin). Les pages masquent noms et messages (ApercuPro).
              const apercu = isAdmin ? searchParams?.get('id') ?? null : null
              const q = apercu ? `?id=${encodeURIComponent(apercu)}` : ''
              // Actualités : les 3 métiers (dépannage depuis le 31/10/2026). Idées supprimée le 18/11/2026.
              const veille = true
              const groups: Array<{ label: string; items: React.ReactNode }> = [
                ...(apercu ? [{ label: 'Vue admin', items: (
                  <NavItem
                    href={`/dashboard/admin/${proRole === 'photographer' ? 'photographes' : METIERS[proRole].slug}`}
                    label={proRole === 'photographer' ? 'Tous les photographes' : proRole === 'cleaner' ? 'Toutes les équipes' : 'Tous les pros du dépannage'}
                    Icon={ArrowLeft}
                  />
                ) }] : []),
                ...(proRole === 'cleaner' ? [{ label: 'Au quotidien', items: <NavItem href={`${base}/planning${q}`} label="Mes ménages" Icon={CalendarCheck} /> }] : []),
                { label: '', items: <NavItem href={`${base}/accueil${q}`} label="Accueil" Icon={HouseSimple} /> },
                { label: 'Ma vitrine', items: <>
                  <NavItem href={`${base}${q}`} label="Ma fiche" Icon={PRO_ICONS[proRole]} />
                  <NavItem href={`${base}/statistiques${q}`} label="Mes statistiques" Icon={PresentationChart} />
                </> },
                { label: 'Mes clients', items: <>
                  {/* Groupes Facebook où trouver des clients (07/11/2026, comme « Trouver des voyageurs » des hôtes) */}
                  <NavItem href={`${base}/trouver-des-clients${q}`} label="Trouver des clients" Icon={Megaphone} />
                  <NavItem href={`${base}/demandes${q}`} label="Demandes reçues" Icon={Tray} count={apercu ? 0 : proNav?.demandes[proRole] ?? 0} />
                  <NavItem href={`${base}/clients${q}`} label="Mes clients" Icon={AddressBook} />
                  <NavItem href={`${base}/devis${q}`} label="Devis" Icon={Receipt} />
                </> },
                ...(veille ? [{ label: 'Rester informé', items: <>
                  <NavItem href={`${base}/actualites${q}`} label="Actualités" Icon={Newspaper} notifDot={!apercu && ((proNewActus as Record<string, boolean>)[proRole] ?? false)} />
                </> }] : []),
              ]
              return (
                <div>
                  {groups.map((g, i) => (
                    <div key={g.label}>
                      {collapsed && i > 0 && <div style={{ height: 12 }} />}
                      {!collapsed && g.label && <div style={styles.sectionLabel}>{g.label}</div>}
                      <div style={styles.navSection}>{g.items}</div>
                    </div>
                  ))}
                </div>
              )
            })()
          ) : adminMode && isAdmin ? (
            /* Mode admin : seulement le menu admin (plus bas). « Mode admin » et
               « Retour mode hôte » retirés le 18/11/2026 : la bascule Hôte | Admin
               sous le logo fait les deux. */
            null
          ) : (
            <>
              {navGroups.map((group, i) => (
                <div key={i}>
                  {collapsed && i > 0 && <div style={{ height: 12 }} />}
                  {group.label && !collapsed && (
                    <div style={styles.sectionLabel}>{group.label}</div>
                  )}
                  <div style={{ ...styles.navSection, ...(i === 0 ? { marginBottom: '4px' } : {}) }}>
                    {group.items.map(({ href, label, icon: Icon, pulseIf, activeMatch, countKey }) => (
                      <NavItem
                        key={href}
                        href={href}
                        label={label}
                        Icon={Icon}
                        notifDot={(pulseIf === 'hasNewActualites' && hasNewActualites) || (pulseIf === 'hasNewFormation' && hasNewFormation)}
                        activeMatch={activeMatch}
                        count={countKey === 'contratsTodo' ? contratsTodo : undefined}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Section admin, visible UNIQUEMENT quand adminMode est actif
              (bascule via le menu user en bas-gauche). Avant l'Étape 3, elle
              était toujours affichée pour les admins — trop de bruit visuel
              pour l'usage quotidien hôte. Masquée aussi dans les espaces
              pro (photographe/ménage) et investisseur : ces sidebars sont
              volontairement détachées, les entrées admin n'y ont pas leur
              place même quand le mode admin est resté actif. */}
          {isAdmin && adminMode && !proRole && !investorMode && (
            <>
              {/* Divider "Admin" retire quand on est deja en mode admin :
                  le header "Mode admin" au-dessus + le bouton retour hote
                  suffisent a signaler le contexte. Pas la peine de dupliquer.
                  En mode reduit on garde juste une fine ligne pour separer. */}
              {adminGroups.map(g => {
                const open = !g.collapsible || contentOpen || g.items.some(i => pathname?.startsWith(i.href))
                return (
                  <div key={g.key}>
                    {!collapsed && (g.collapsible ? (
                      <button type="button" onClick={() => setContentOpen(o => !o)} aria-expanded={open} style={{ ...styles.sectionLabel, ...styles.sectionToggle }}>
                        {g.label}
                        <CaretDown size={10} weight="bold" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                      </button>
                    ) : (
                      <div style={styles.sectionLabel}>{g.label}</div>
                    ))}
                    {collapsed && g.key !== 'pilotage' && <div style={{ height: 12 }} />}
                    {(open || collapsed) && (
                      <div style={styles.navSection}>
                        {g.items.map(({ href, label, Icon, activeMatch, countKey }) => (
                          <NavItem key={href} href={href} label={label} Icon={Icon} activeMatch={activeMatch} count={countKey === 'qg' ? live?.qgCount ?? 0 : countKey === 'mails' ? live?.mailCount ?? 0 : undefined} />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </>
          )}
        </nav>

        {/* Bas du menu des pros (06/12/2026, Jason, comme sur Driing) : juste
            au-dessus du profil. En vue admin, ils gardent ?id=. */}
        {proRole && (
          <div className="jm-nav-bas" style={{ padding: collapsed ? '6px 6px 4px' : '6px 12px 4px', borderTop: '1px solid var(--nav-border)', flex: 'none' }}>
            <div style={styles.navSection}>
              <NavItem href={`${METIERS[proRole].espace}/parrainage${isAdmin && searchParams?.get('id') ? `?id=${encodeURIComponent(searchParams.get('id') ?? '')}` : ''}`} label="Parrainage" Icon={Gift} />
              <NavItem href={`${METIERS[proRole].espace}/avis${isAdmin && searchParams?.get('id') ? `?id=${encodeURIComponent(searchParams.get('id') ?? '')}` : ''}`} label="Mes avis" Icon={SealCheck} />
            </div>
          </div>
        )}

        {/* Sélecteur de logement (bas de sidebar, dropdown vers le haut).
            Masqué en espace investisseur : un investisseur pré-achat n'a
            pas de logement à sélectionner. */}
        {!proRole && !investorMode && !(adminMode && isAdmin) && allProperties && (
          <PropertySelector allProperties={allProperties} currentId={activePropertyId ?? 'all'} collapsed={collapsed} drawer={isDrawer} onPicked={onClose} />
        )}

        {/* Bas du menu (refonte du 18/11/2026, Jason : « il y en a trop »,
            « le mode admin, j'y vais très souvent »). La carte du compte
            ouvre un menu plus large que la colonne (300 px, il déborde sur la
            page comme les menus de compte de Linear, Notion ou Vercel). Le
            mode admin est la bascule « Hôte | Admin » sous le logo. */}
        <div ref={userMenuRef} style={collapsed ? { ...styles.userWrap, padding: '8px 6px' } : styles.userWrap}>
          {userMenuOpen && (
            <div style={{
              ...styles.userMenu,
              // Ordinateur (29/11/2026, Jason : « l'ouverture du menu sur le côté ») :
              // le menu du compte s'ouvre à droite du menu, aligné sur le bas
              ...(!isDrawer || collapsed ? { left: 'calc(100% + 14px)', bottom: 6 } : {}),
            }} role="menu">
              <div style={styles.userMenuHead}>
                <div style={styles.userMenuAvatar}>
                  {(userName || '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={styles.userMenuName}>{userName || 'Mon compte'}</div>
                  <div style={styles.userMenuPlan}>
                    {userPlanLabel === 'Découverte' ? (
                      <>Découverte · <Link href="/dashboard/abonnement" onClick={() => setUserMenuOpen(false)} style={styles.userMenuUpgrade}>Passer en Standard</Link></>
                    ) : (
                      userPlanLabel === 'Administrateur' ? userPlanLabel : `Formule ${userPlanLabel || 'Découverte'}`
                    )}
                  </div>
                </div>
              </div>

              {/* Espaces : la liste n'apparaît que si on en a au moins 2. Une
                  ligne par espace (nom de la fiche à droite, en gris). */}
              {(() => {
                const activeSpaces = spaces.filter(s => s.active)
                const canAdd = !isAdmin && ['photographer', 'cleaner', 'investor'].some(k => !activeSpaces.some(s => s.key === k))
                if (activeSpaces.length < 2 && !canAdd) return null
                return (
                  <>
                    <div style={styles.userMenuDivider} />
                    {activeSpaces.length >= 2 && (
                      <>
                        <div style={styles.userMenuSection}>Changer d&apos;espace</div>
                        {activeSpaces.map(s => {
                          const isCurrent = !(adminMode && isAdmin) && (
                            s.key === 'photographer' ? (pathname?.startsWith('/dashboard/ma-fiche-photographe') ?? false)
                            : s.key === 'cleaner'    ? (pathname?.startsWith('/dashboard/ma-fiche-menage') ?? false)
                            : s.key === 'depannage'  ? (pathname?.startsWith('/dashboard/ma-fiche-depannage') ?? false)
                            : s.key === 'investor'   ? (pathname?.startsWith('/dashboard/investir') ?? false)
                            : !pathname?.startsWith('/dashboard/ma-fiche-') && !pathname?.startsWith('/dashboard/investir'))
                          const SpaceIcon = SPACE_ICONS[s.key]
                          return (
                            <Link
                              key={s.key}
                              href={s.href}
                              onClick={() => {
                                setUserMenuOpen(false)
                                // Choisir un espace quitte le mode admin (17/10/2026, remarqué
                                // par Jason : l'interrupteur restait allumé, il fallait le
                                // couper puis le rallumer pour revenir à l'admin)
                                if (adminMode) {
                                  setAdminMode(false)
                                  try { localStorage.setItem('admin-mode', 'false') } catch {}
                                  writeAdminModeCookie(false)
                                }
                              }}
                              aria-current={isCurrent ? 'page' : undefined}
                              title={s.subtitle ? `${s.label} · ${s.subtitle}` : s.label}
                              style={{
                                ...styles.userMenuItem,
                                background: isCurrent ? 'var(--accent-bg)' : 'transparent',
                                color: isCurrent ? 'var(--accent-text)' : 'var(--text-2)',
                                fontWeight: isCurrent ? 600 : 400,
                              }}
                            >
                              <SpaceIcon size={15} weight={isCurrent ? 'fill' : 'regular'} style={{ flexShrink: 0 }} />
                              <span style={{ whiteSpace: 'nowrap' }}>{s.label}</span>
                              {s.subtitle && <span style={styles.userMenuSub}>{s.subtitle}</span>}
                              {isCurrent && <Check size={13} weight="bold" style={{ flexShrink: 0, marginLeft: s.subtitle ? 0 : 'auto' }} />}
                            </Link>
                          )
                        })}
                      </>
                    )}
                    {canAdd && (
                      <Link href="/dashboard/espaces" onClick={() => setUserMenuOpen(false)} style={{ ...styles.userMenuItem, color: 'var(--text-3)' }}>
                        <Plus size={15} />Ajouter un espace
                      </Link>
                    )}
                  </>
                )
              })()}

              <div style={styles.userMenuDivider} />
              <Link href="/dashboard/profil" onClick={() => setUserMenuOpen(false)} style={styles.userMenuItem}>
                <UserCircle size={15} />Mon compte
              </Link>
              <Link href="/dashboard/abonnement" onClick={() => setUserMenuOpen(false)} style={styles.userMenuItem}>
                <CreditCard size={15} />Mon abonnement
              </Link>
              {/* Centre d'aide gardé ici : c'est aussi là qu'on écrit à Jason.
                  « Installer l'app » est passé dans le Centre d'aide (18/11/2026). */}
              <Link href="/dashboard/aide" onClick={() => setUserMenuOpen(false)} style={styles.userMenuItem}>
                <Question size={15} />Centre d&apos;aide
              </Link>
              <a href="https://g.page/r/CcLzE7IbhS5_EAE/review" target="_blank" rel="noopener noreferrer" onClick={() => setUserMenuOpen(false)} style={styles.userMenuItem}>
                <Star size={15} />Laisser un avis Google
              </a>
              <div style={styles.userMenuDivider} />
              <button onClick={() => { setUserMenuOpen(false); handleSignOut() }} style={{ ...styles.userMenuItem, width: '100%', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', color: 'var(--text-3)', fontFamily: 'inherit' }}>
                <SignOut size={15} />Se déconnecter
              </button>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexDirection: collapsed ? 'column-reverse' : 'row' }}>
          <button
            type="button"
            onClick={() => setUserMenuOpen(v => !v)}
            style={{ ...styles.userCard, justifyContent: collapsed ? 'center' : 'flex-start', flex: 1, minWidth: 0 }}
            aria-haspopup="menu"
            aria-expanded={userMenuOpen}
            aria-label={collapsed ? 'Mon compte' : undefined}
            data-tip={collapsed ? userName || 'Mon compte' : undefined}
          >
            <div style={styles.userAvatar}>
              {userName ? (userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)) : <UserCircle size={18} />}
            </div>
            {!collapsed && (
              <>
                <div style={{ flex: 1, minWidth: 0, textAlign: 'left' as const }}>
                  <div style={styles.userCardName}>{userName || 'Mon compte'}</div>
                  <div style={styles.userCardPlan}>{userPlanLabel || 'Découverte'}</div>
                </div>
                <CaretDown size={11} style={{ color: 'var(--text-3)', transform: userMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s', flexShrink: 0 }} />
              </>
            )}
          </button>
          {/* Clair / sombre (29/11/2026) : réglage qu'on change rarement, rangé en
              bas du menu comme sur Affilae, au lieu de l'en-tête (ordinateur) */}
          {!isDrawer && (
            <button
              type="button"
              onClick={toggleTheme}
              style={collapsed ? { ...styles.themeBtn, width: 44, height: 40, border: 'none', borderRadius: 13 } : styles.themeBtn}
              className={collapsed ? 'jm-rail-btn' : undefined}
              data-tip={collapsed ? (theme === 'light' ? 'Mode sombre' : 'Mode clair') : undefined}
              aria-label={theme === 'light' ? 'Passer en mode sombre' : 'Passer en mode clair'}
              title={collapsed ? undefined : theme === 'light' ? 'Passer en mode sombre' : 'Passer en mode clair'}
            >
              {theme === 'light' ? <Moon size={collapsed ? 20 : 16} /> : <Sun size={collapsed ? 20 : 16} />}
            </button>
          )}
          </div>
        </div>
        {collapsed && <RailTip />}
      </aside>
    </>
  )
}

const styles: Record<string, React.CSSProperties> = {
  sidebar: {
    position: 'fixed', top: 0, left: 0,
    width: 'var(--sidebar-w)',
    // Fond (--shell-bg) et bordure : .dash-sidebar (globals.css, « Cadre du
    // dashboard », 18/11/2026) : le menu et le fond ne font qu'un.
    display: 'flex', flexDirection: 'column',
    zIndex: 99,
    // backdrop-filter retiré : --nav-bg est >=95% opaque sur les 3 thèmes
    // donc le blur ne flouterait rien de visible (pur cargo cult "frosted
    // glass"), mais déclenchait un bug Chrome de ghosting/streaks dans le
    // canvas main quand on hover les nav items (repaint compositor leak).
    transition: 'background 0.25s ease, border-color 0.25s ease, transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    overscrollBehavior: 'contain',
    // height géré dans globals.css avec fallbacks (100vh / -webkit-fill-available / 100dvh)
  },
  logoWrap: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '20px 20px 16px',
    borderBottom: '1px solid var(--nav-border)',
  },
  closeBtn: {
    background: 'none', border: 'none', cursor: 'pointer',
    color: 'var(--text-3)', padding: '4px',
    alignItems: 'center', justifyContent: 'center',
  },
  nav: {
    position: 'relative',
    flex: '1 1 0',
    padding: '12px 12px',
    display: 'flex', flexDirection: 'column', gap: '0',
    overflowY: 'auto',
    minHeight: 0,
    WebkitOverflowScrolling: 'touch',
    overscrollBehavior: 'contain',
    // hauteur explicite en fallback iOS via la classe CSS
  },
  sectionLabel: {
    fontSize: '10px', fontWeight: 600, letterSpacing: '0.9px',
    textTransform: 'uppercase', color: 'var(--text-muted)',
    padding: '14px 8px 6px',
  },
  sectionToggle: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%',
    background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' as const,
  },
  navSection: {
    display: 'flex', flexDirection: 'column', gap: '2px',
  },
  navDivider: {
    display: 'flex', alignItems: 'center', gap: '8px',
    padding: '14px 4px 10px',
  },
  navDividerLine: {
    flex: 1, height: '1px', background: 'var(--nav-border)',
  },
  navDividerLabel: {
    fontSize: '10px', fontWeight: 600, letterSpacing: '0.9px',
    textTransform: 'uppercase', color: 'var(--text-muted)',
    whiteSpace: 'nowrap', flexShrink: 0,
  },
  navItem: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '9px 12px', borderRadius: 'var(--r-md)',
    fontSize: 'var(--t-base)', fontWeight: 400,
    color: 'var(--nav-item)',
    textDecoration: 'none',
    transition: 'background var(--d-base) var(--ease-smooth), color var(--d-base) var(--ease-smooth)',
    position: 'relative',
  },
  navItemActive: {
    // Fond et trait à gauche : portés par la pastille qui glisse (.jm-nav-hl)
    color: 'var(--nav-active-color)',
    fontWeight: 600,
  },
  activeDot: {
    position: 'absolute', right: '12px',
    width: '5px', height: '5px',
    background: 'var(--nav-active-color)', borderRadius: '50%',
  },
  subMenu: {
    marginLeft: '12px',
    paddingLeft: '12px',
    borderLeft: '1px solid var(--nav-border)',
    display: 'flex', flexDirection: 'column', gap: '2px',
    marginBottom: '4px',
  },
  navCount: {
    marginLeft: 'auto', minWidth: 18, height: 18, padding: '0 5px', borderRadius: 999, flexShrink: 0,
    background: 'var(--accent-text)', color: 'var(--bg)', fontSize: 10.5, fontWeight: 700,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1,
  },
  notifDot: {
    position: 'absolute',
    top: '-3px', right: '-3px',
    width: '7px', height: '7px',
    background: '#EF4444',
    borderRadius: '50%',
    border: '1.5px solid var(--nav-bg)',
  },
  // ── Mode admin : header + bouton "Retour mode hôte" ──
  // Aligne sur la DA : accent-text (jaune) au lieu de purple, badge subtle,
  // helper text pour rappeler le contexte, button avec chip icon type
  // "back button" moderne.
  adminModeHeader: {
    padding: '10px 12px 14px',
    marginBottom: 6,
    borderBottom: '1px solid var(--nav-border)',
    display: 'flex', flexDirection: 'column' as const, gap: 8,
  },
  adminBadge: {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    padding: '4px 9px',
    background: 'var(--accent-bg)',
    border: '1px solid var(--accent-border)',
    borderRadius: 999,
    width: 'fit-content',
    color: 'var(--accent-text)',
    fontSize: 10, fontWeight: 700, letterSpacing: 0.8,
    textTransform: 'uppercase' as const,
  },
  adminBadgeDot: {
    width: 6, height: 6, borderRadius: '50%',
    background: 'var(--accent-text)',
    boxShadow: '0 0 0 3px rgba(255,213,107,0.20)',
  },
  adminBadgeLabel: { lineHeight: 1 },
  adminHelper: {
    fontSize: 11, color: 'var(--nav-text-muted)',
    lineHeight: 1.5,
  },
  backToHostBtn: {
    cursor: 'pointer',
    background: 'var(--accent-bg)',
    border: '1px solid var(--accent-border)',
    color: 'var(--accent-text)',
    marginBottom: 10,
    width: '100%', textAlign: 'left' as const,
    fontFamily: 'inherit',
    transition: 'background 0.15s, transform 0.15s',
  },
  backToHostIco: {
    width: 22, height: 22, flexShrink: 0,
    background: 'rgba(255,213,107,0.15)',
    border: '1px solid var(--accent-border)',
    borderRadius: 6,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    color: 'var(--accent-text)',
  },
  backToHostLabel: {
    fontWeight: 600, fontSize: 13,
    color: 'var(--accent-text)',
  },
  collapseBtn: {
    // Bouton chevron collapse — visible et cliquable comme un vrai
    // bouton, pas juste une icône fantôme. Fond + border accent.
    background: 'rgba(255,213,107,0.10)',
    border: '1px solid var(--accent-border)',
    cursor: 'pointer',
    color: 'var(--accent-text)',
    padding: '6px', borderRadius: '7px',
    width: '28px', height: '28px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
    transition: 'background 0.15s, transform 0.15s',
  },
  // Carte user cliquable en bas-gauche (remplace l'ancien footer)
  themeBtn: {
    width: 34, height: 34, flexShrink: 0, borderRadius: 10,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'transparent', border: '1px solid var(--nav-border)',
    color: 'var(--nav-item)', cursor: 'pointer',
  },
  userWrap: {
    position: 'relative',
    padding: '10px 12px',
    paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
    borderTop: '1px solid var(--nav-border)',
    flexShrink: 0,
    marginTop: 4,
  },
  userCard: {
    display: 'flex', alignItems: 'center', gap: '10px',
    width: '100%', padding: '6px 8px',
    background: 'none', border: '1px solid transparent',
    borderRadius: 'var(--r-md)',
    cursor: 'pointer', color: 'var(--text)',
    fontFamily: 'inherit',
    transition: 'background 0.15s, border-color 0.15s',
  },
  userAvatar: {
    width: '32px', height: '32px', flexShrink: 0,
    background: 'rgba(0,76,63,0.5)',
    border: '1px solid var(--accent-border)',
    borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: 'var(--accent-text)', fontWeight: 600, fontSize: '12px',
    fontFamily: 'var(--font-fraunces), serif',
  },
  userCardName: {
    fontSize: '13px', fontWeight: 500, color: 'var(--text)',
    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
  },
  userCardPlan: {
    fontSize: '10.5px', color: 'var(--text-muted)',
    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
  },
  // Plus large que la colonne (300 px) : il déborde sur la page, comme les
  // menus de compte de Linear, Notion ou Vercel. Fond « flottant » opaque.
  userMenu: {
    position: 'absolute',
    bottom: 'calc(100% - 4px)', left: '10px',
    width: 300, maxWidth: 'calc(100vw - 20px)',
    background: 'var(--floating-surface)',
    border: '1px solid var(--floating-border)',
    borderRadius: '14px',
    padding: '6px',
    boxShadow: '0 16px 48px rgba(0,0,0,0.18), 0 2px 6px rgba(0,0,0,0.08)',
    zIndex: 50,
  },
  userMenuSub: {
    flex: 1, minWidth: 0, textAlign: 'right',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
    fontSize: 11.5, color: 'var(--text-3)', fontWeight: 400,
  },
  modePill: {
    position: 'absolute', top: 3, bottom: 3, left: 3, width: 'calc(50% - 4px)', borderRadius: 8,
    background: 'var(--accent-text)', transition: 'transform .32s cubic-bezier(.4,0,.2,1)', pointerEvents: 'none',
  },
  modeSeg: {
    position: 'relative',
    display: 'flex', gap: 2, margin: '12px 12px 2px', padding: 3, flexShrink: 0,
    borderRadius: 10, border: '1px solid var(--panel-border)',
    background: 'color-mix(in srgb, var(--text) 4%, transparent)',
  },
  modeSegBtn: {
    position: 'relative',
    flex: 1, height: 28, borderRadius: 8, border: 'none',
    fontSize: 12.5, fontWeight: 600, fontFamily: 'inherit',
    transition: 'color .25s ease',
  },
  userMenuHead: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '10px 12px',
  },
  userMenuAvatar: {
    width: '36px', height: '36px', flexShrink: 0,
    background: 'rgba(0,76,63,0.5)',
    border: '1.5px solid var(--accent-border)',
    borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: 'var(--accent-text)', fontWeight: 600, fontSize: '13px',
    fontFamily: 'var(--font-fraunces), serif',
  },
  userMenuName: { fontSize: '13.5px', fontWeight: 600, color: 'var(--text)' },
  userMenuPlan: { fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' },
  userMenuUpgrade: { color: 'var(--accent-text)', fontWeight: 600, textDecoration: 'none' },
  userMenuSection: { padding: '10px 12px 4px', fontSize: 10, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--text-3)' },
  switchTrack: { width: '30px', height: '16px', borderRadius: '999px', padding: '2px', flexShrink: 0, transition: 'background 0.15s' },
  switchThumb: { display: 'block', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--surface)', transition: 'transform 0.15s', boxShadow: '0 1px 2px rgba(0,0,0,0.2)' },
  userMenuDivider: { height: '1px', background: 'var(--border)', margin: '4px 0' },
  userMenuItem: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '8px 12px', borderRadius: '7px',
    fontSize: '13px', color: 'var(--text-2)',
    textDecoration: 'none', cursor: 'pointer',
    transition: 'background 0.12s, color 0.12s',
  },
  userMenuBadge: {
    marginLeft: 'auto',
    fontSize: '9px', fontWeight: 700, letterSpacing: '0.4px',
    color: 'var(--accent-text)',
    background: 'var(--accent-bg)',
    border: '1px solid var(--accent-border)',
    borderRadius: '999px', padding: '2px 7px',
  },
}
