'use client'
import { useMenuLive } from './MenuLive'

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import {
  List, Bell, UserCircle, SignOut, CreditCard,
  Question, CaretDown, ArrowUpRight, Sun, Moon, Star, Lifebuoy,
} from '@phosphor-icons/react/dist/ssr'
import Link from 'next/link'
import Sidebar, { type ProNav } from './Sidebar'
import MobileTabBar from './MobileTabBar'
import NotificationPanel from './NotificationPanel'
import { charger, chargerSiVieux, nombre, nombreMemorise, useCloche } from '@/components/notifications/cloche'
import SOSModal from '@/components/sos/SOSModal'
import { signOutHere } from '@/lib/supabase/client'
import { useRouter, usePathname } from 'next/navigation'
import { hasHeaderTabs, hubTitle } from '@/lib/nav/hub-tabs'
import { useTheme } from '@/components/ThemeProvider'
import { subscribeDashboardTitle } from '@/lib/dashboard-title-store'
import type { UserSpace } from '@/lib/queries/spaces'

// Mapping pathname → titre du header (routes statiques)
const PATH_TITLES: Record<string, string> = {
  '/dashboard': 'Accueil',
  '/dashboard/audit-gbp': 'Fiche Google',
  '/dashboard/audit-gbp/import-url': 'Import URL',
  '/dashboard/audit-gbp/import-csv': 'Audit Express',
  '/dashboard/outils': 'Outils',
  '/dashboard/outils/impots': 'Impôts',
  '/dashboard/outils/prix': 'Mes prix',
  '/dashboard/outils/ville': 'Une ville',
  '/dashboard/outils/taxe-de-sejour': 'Taxe de séjour',
  '/dashboard/outils/affiche': 'Affiche et QR code',
  '/dashboard/investir/estimateur': 'Estimer un bien',
  '/dashboard/investir/comparateur': 'Comparer les villes',
  '/dashboard/investir/simulateurs': 'Rentabilité & fiscalité',
  '/dashboard/reservations': 'Mes réservations',
  // Note : /dashboard/calendrier affiche "Calendrier" par defaut, mais quand
  // ?view=list dans l'URL le titre reste "Calendrier" (la tab bar interieure
  // Mois/Liste indique le sous-mode). L'entree sidebar "Mes reservations"
  // pointe vers /calendrier?view=list pour aller directement en vue Liste.
  '/dashboard/apprendre': 'Apprendre',
  '/dashboard/apprendre/formations': 'Formations',
  '/dashboard/apprendre/guide': 'Guide LCD',
  '/dashboard/entre-hotes': 'Entre Hôtes',
  '/dashboard/entre-hotes/forum': 'Entre Hôtes',
  '/dashboard/visibilite': 'Trouver des voyageurs',
  '/dashboard/annonce-airbnb': 'Mon annonce Airbnb',
  '/dashboard/visibilite/facebook': 'Trouver des voyageurs',
  '/dashboard/visibilite/google': 'Trouver des voyageurs',
  '/dashboard/entre-hotes/ecosysteme': 'Partenaires',
  '/dashboard/voyageurs': 'Mes Voyageurs',
  '/dashboard/voyageurs/declarations': 'Déclarations voyageurs',
  '/dashboard/contrats': 'Contrats & paiements',
  '/dashboard/communaute': 'Groupes Facebook',
  '/dashboard/securite': 'Sécurité',
  '/dashboard/gabarits': 'Mes messages',
  '/dashboard/aide': "Centre d'aide",
  '/dashboard/espaces': 'Mes espaces',
  '/dashboard/revenus': 'Revenus',
  '/dashboard/encaissements': 'Encaissements',
  '/dashboard/finances': 'Mes finances',
  '/dashboard/finances/revenus': 'Mes finances',
  '/dashboard/finances/encaissements': 'Mes finances',
  '/dashboard/finances/performances': 'Mes finances',
  '/dashboard/finances/journal': 'Mes finances',
  '/dashboard/finances/fiscalite': 'Mes finances',
  '/dashboard/performances': 'Performances',
  '/dashboard/profil': 'Mon compte',
  '/dashboard/abonnement': 'Abonnement',
  '/dashboard/actualites': 'Actualités',
  '/dashboard/ma-fiche-photographe/trouver-des-clients': 'Trouver des clients',
  '/dashboard/ma-fiche-menage/trouver-des-clients': 'Trouver des clients',
  '/dashboard/ma-fiche-depannage/trouver-des-clients': 'Trouver des clients',
  '/dashboard/ma-fiche-photographe/actualites': 'Actualités',
  '/dashboard/ma-fiche-menage/actualites': 'Actualités',
  '/dashboard/actualites/favoris': 'Mes favoris',
  '/dashboard/nouveautes': 'Nouveautés',
  '/dashboard/chez-nous': 'Entre Hôtes',
  '/dashboard/chez-nous/notifications': 'Notifications',
  '/dashboard/notifications': 'Notifications',
  '/dashboard/logements': 'Mes logements',
  '/dashboard/calendrier': 'Calendrier',
  '/dashboard/calendrier/menage': 'Ménage',
  '/dashboard/formations': 'Formations',
  '/dashboard/ecosysteme': 'Partenaires',
  '/dashboard/guide': 'Guide LCD',
  '/dashboard/admin': 'Administration',
  '/dashboard/admin/membres': 'Hôtes',
  '/dashboard/admin/pros': 'Pros',
  '/dashboard/admin/qg': 'QG demandes',
  '/dashboard/admin/suivi': 'Résultats et avis',
  '/dashboard/admin/sante': 'État de santé',
  '/dashboard/admin/ventes': 'Ventes',
  '/dashboard/admin/refontes': 'Annonces Airbnb',
  '/dashboard/admin/driing': 'Membres Driing',
  '/dashboard/admin/signalements': 'Signalements',
  '/dashboard/admin/suggestions': 'Suggestions',
  '/dashboard/admin/communaute': 'Communauté',
  '/dashboard/admin/gabarits': 'Gabarits',
  '/dashboard/admin/actualites': 'Actualités',
  '/dashboard/admin/formations': 'Formations',
  '/dashboard/admin/guides': 'Guide LCD',
  '/dashboard/admin/social': 'Réseaux sociaux',
  '/dashboard/admin/visibilite': 'Trafic & SEO',
  '/dashboard/admin/provenance': 'Trafic & SEO',
  '/dashboard/admin/indexation': 'Trafic & SEO',
}

// Routes dynamiques : titre par défaut tant que TitleSetter n'a pas envoyé le titre spécifique
const PATH_TITLE_PATTERNS: Array<[RegExp, string]> = [
  [/^\/dashboard\/voyageurs\/[^/]+$/,                'Voyageur'],
  [/^\/dashboard\/logements\/[^/]+$/,                'Logement'],
  [/^\/dashboard\/formations\/parcours\/[^/]+$/,     'Parcours'],
  [/^\/dashboard\/admin\/formations\/[^/]+$/,        'Édition formation'],
  [/^\/dashboard\/admin\/membres\/[^/]+$/,           'Fiche membre'],
  [/^\/dashboard\/audit-gbp\/resultats\/[^/]+$/,     'Fiche Google'],
  [/^\/dashboard\/chez-nous\/membre\/[^/]+$/,        'Profil membre'],
  [/^\/dashboard\/chez-nous\/[^/]+$/,                'Entre Hôtes'],
]

function resolveTitle(pathname: string): string {
  if (PATH_TITLES[pathname]) return PATH_TITLES[pathname]
  for (const [rx, label] of PATH_TITLE_PATTERNS) {
    if (rx.test(pathname)) return label
  }
  return 'Mon espace'
}

const PLAN_COLORS: Record<string, { bg: string; color: string; dot: string }> = {
  'Découverte':    { bg: 'var(--border)', color: 'var(--text-3)',  dot: '#6b7280' },
  'Standard':      { bg: 'var(--success-bg)',  color: 'var(--success-1)',       dot: 'var(--success-1)' },
  'Membre Driing': { bg: 'var(--accent-bg-2)',    color: 'var(--accent-text)', dot: 'var(--accent-text)' },
  'Administrateur':{ bg: 'rgba(192,132,252,0.12)', color: '#C084FC',       dot: '#C084FC' },
}

interface HeaderProps {
  /** Mode admin de l'appareil (cookie), transmis au menu du téléphone */
  initialAdminMode?: boolean
  /** Optionnel : titre forcé. Si absent, dérivé du pathname (+ override via TitleSetter pour les routes dynamiques). */
  title?: string
  userName?: string
  currentPlan?: string
  /** Passé depuis le layout. Évite un useEffect qui refait 2 queries Supabase à chaque navigation. */
  isAdmin?: boolean
  /** Pour le lien "Profil forum" dans le dropdown */
  userId?: string
  /** Date de dernière ouverture du panneau Nouveautés (DB, suit le compte). */
  /** Point « du neuf » sur Formations (transmis au menu mobile) */
  newFormationAt?: string | null
  /** Date de dernière visite Actualités, transmise au Sidebar mobile. */
  lastSeenActualitesAt?: string | null
  /** Badge Actualités pré-calculé côté serveur, transmis au Sidebar mobile. */
  hasNewActualites?: boolean
  /** Menu des pros (compteur des demandes, actualités du métier), transmis au Sidebar mobile. */
  proNav?: ProNav
  /** Compteur hôte de Contrats & paiements, transmis au Sidebar mobile. */
  contratsTodo?: number
  /** Affiche le bouton Parcours (onboarding non terminé). */
  showOnboardingBtn?: boolean
  /** Forwarded à la sidebar mobile : masque "Encaissements" si pas de Stripe. */
  hasStripeAccount?: boolean
  /** Espaces auxquels l'utilisateur a accès (multi-rôles). Si plus d'un, un sélecteur s'affiche dans le dropdown. */
  spaces?: Array<{ key: UserSpace['key']; label: string; href: string; subtitle?: string | null; active: boolean }>
  /** Forwarded a la sidebar mobile — pour que le menu user affiche les bonnes infos */
  isContributor?: boolean
  /** Compteurs calculés côté serveur (comme hasNewActualites) — évite au badge
      de rester à 0 le temps de l'aller-retour client au montage. */
  /** Forwarded a la sidebar mobile — sélecteur logement */
  allProperties?: Array<{ id: string; nom: string; ville: string | null }>
  /** Forwarded a la sidebar mobile — sélecteur logement */
  activePropertyId?: string
}

const prefetchCloche = () => void charger()

export default function Header({ initialAdminMode = false, title: titleOverrideProp, userName: initialUserName, currentPlan = 'Découverte', isAdmin: isAdminProp = false, userId, newFormationAt = null, lastSeenActualitesAt = null, hasNewActualites = false, proNav: proNavProp, contratsTodo: contratsTodoProp = 0, hasStripeAccount = false, spaces = [], isContributor = false, allProperties, activePropertyId }: HeaderProps) {
  // Compteurs du menu arrivés après le cadre (MenuLive, 14/11/2026)
  const live = useMenuLive()
  const proNav = live?.proNav ?? proNavProp
  const contratsTodo = live?.contratsTodo ?? contratsTodoProp
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [sosOpen, setSosOpen] = useState(false)
  // Mapping du label plan vers la valeur technique attendue par SOSModal.
  // Admin a accès complet aux scénarios (équivalent Driing).
  const sosPlan: 'decouverte' | 'standard' | 'driing' =
    currentPlan === 'Membre Driing' || currentPlan === 'Administrateur' ? 'driing'
    : currentPlan === 'Standard' ? 'standard'
    : 'decouverte'

  // Cloche (28/12/2026) : le chiffre = ce qu'il y a à faire ; un simple point
  // quand il y a seulement du nouveau. Chiffre mémorisé, puis relu.
  const cloche = useCloche()
  const [memo, setMemo] = useState(0)
  useEffect(() => { setMemo(nombreMemorise()) }, [])
  const aFaire = cloche.todos ? nombre(cloche) : memo
  const duNouveau = cloche.feed.some(i => !i.read)
  const [userName] = useState(initialUserName ?? '')
  const [titleFromStore, setTitleFromStore] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const isAdmin = isAdminProp
  // Espace courant dérivé du pathname côté client (cf. Sidebar : le layout
  // server est mémorisé par le router cache entre routes sœurs, un calcul
  // server-side resterait figé après un client-nav).
  const currentSpaceKey: UserSpace['key'] =
    pathname?.startsWith('/dashboard/ma-fiche-photographe') ? 'photographer'
    : pathname?.startsWith('/dashboard/ma-fiche-menage') ? 'cleaner'
    : pathname?.startsWith('/dashboard/ma-fiche-depannage') ? 'depannage'
    : pathname?.startsWith('/dashboard/investir') ? 'investor'
    : 'host'

  // La cloche s'ouvre tout de suite : liste lue une fois la page affichée, puis
  // au survol, au retour sur l'onglet et en changeant de page (au plus toutes
  // les 5 minutes, jamais de minuteur).
  useEffect(() => {
    if (!userId) return
    const relire = () => { if (document.visibilityState === 'visible') chargerSiVieux() }
    const t = window.setTimeout(relire, cloche.at ? 0 : 1500)
    document.addEventListener('visibilitychange', relire)
    return () => { window.clearTimeout(t); document.removeEventListener('visibilitychange', relire) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, userId])

  // Titre final : prop forcée > store (TitleSetter) > mapping pathname
  const title = titleOverrideProp ?? titleFromStore ?? resolveTitle(pathname ?? '')

  // Plan affiché : si admin, toujours "Administrateur", sinon ce que la layout passe
  const resolvedPlan = isAdmin ? 'Administrateur' : currentPlan

  // Quand on change de page, on remet le store à null pour éviter d'afficher
  // le titre dynamique de la page précédente le temps que la nouvelle page le set.
  useEffect(() => { setTitleFromStore(null) }, [pathname])

  // Subscribe au store de titre (utilisé par TitleSetter sur les pages dynamiques)
  useEffect(() => {
    const unsub = subscribeDashboardTitle((t) => setTitleFromStore(t))
    return unsub
  }, [])

  const handleOpenNotif = useCallback(() => {
    setNotifOpen(o => !o)
    setDropdownOpen(false)
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    function onOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) document.addEventListener('mousedown', onOutsideClick)
    return () => document.removeEventListener('mousedown', onOutsideClick)
  }, [dropdownOpen])

  async function handleSignOut() {
    await signOutHere()
    // Redirection DURE (pas router.push) : force le rechargement complet pour
    // purger la session côté serveur + le router cache. Un router.push laissait
    // le layout authentifié en cache → il fallait cliquer plusieurs fois.
    window.location.assign('/auth/login')
  }

  const initials = useMemo(
    () => userName ? userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?',
    [userName]
  )

  const plan = PLAN_COLORS[resolvedPlan] ?? PLAN_COLORS['Découverte']

  return (
    <>
      <div className="dash-mobile-sidebar-wrap">
        {/* Sidebar mobile — reçoit TOUS les props utilisateur pour que le
            menu user affiche l'identité correcte (bug signalé Étape 3+ :
            le drawer mobile affichait "Mon compte / Découverte" au lieu du
            vrai nom + plan car les props étaient tronqués). */}
        <Sidebar
          initialAdminMode={initialAdminMode}
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          isAdmin={isAdmin}
          isContributor={isContributor}
          lastSeenActualitesAt={lastSeenActualitesAt}
          hasNewActualites={hasNewActualites}
          newFormationAt={newFormationAt}
          proNav={proNav}
          contratsTodo={contratsTodo}
          hasStripeAccount={hasStripeAccount}
          userName={initialUserName}
          userPlanLabel={resolvedPlan}
          userId={userId}
          spaces={spaces}
          allProperties={allProperties}
          activePropertyId={activePropertyId}
        />
      </div>

      {/* Barre du bas sur téléphone (29/11/2026) ; « Plus » = fenêtre compacte collée à la barre (MobileMore, 01/12/2026) */}
      <MobileTabBar
        contratsTodo={contratsTodo}
        userName={initialUserName}
        planLabel={resolvedPlan}
        spaces={spaces}
        isAdmin={isAdmin}
        hasNewActualites={hasNewActualites}
        proNewActus={proNav?.newActus}
        onSignOut={handleSignOut}
        qgCount={live?.qgCount ?? 0}
        mailCount={live?.mailCount ?? 0}
        hasLogement={allProperties ? allProperties.length > 0 : undefined}
        demandes={proNav?.demandes}
      />

      <NotificationPanel
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
      />

      <SOSModal
        open={sosOpen}
        onClose={() => setSosOpen(false)}
        plan={sosPlan}
      />

      <header style={styles.header} className="dash-header">
        <div style={styles.left} className="dash-header-left">
          <button
            onClick={() => setMobileOpen(true)}
            style={styles.menuBtn}
            className="dash-menu-btn"
            aria-label="Menu"
          >
            <List size={22} />
          </button>
          {/* Pages à onglets : sur ordinateur, les onglets remplacent le titre
              (une forme d'attente tient la place) ; sur téléphone, le nom de
              l'espace reste ici et les onglets sont juste dessous (25/12/2026) */}
          <h1 style={styles.title} className={`dash-header-title${hasHeaderTabs(pathname ?? '') ? ' a-onglets' : ''}`}>{titleOverrideProp ?? titleFromStore ?? hubTitle(pathname ?? '') ?? title}</h1>
          {/* Onglets de la page (HubTabBar, portail) : remplacent le titre (30/11/2026, proposition B) */}
          <div id="jm-header-tabs" className="jm-header-tabs" />
          {hasHeaderTabs(pathname ?? '') && <span className="jm-htabs-wait" aria-hidden><i /><i /></span>}
        </div>

        <div style={styles.right}>
          {/* Bouton « Parcours » (carte) retiré le 18/11/2026 : le parcours se
              rouvre depuis le menu du compte (Sidebar, « Reprendre mon parcours »). */}

          {/* Thème : clair ↔ sombre (l'icône montre le mode vers lequel on bascule) */}
          {(() => {
            const nextLabel = theme === 'light' ? 'Passer en mode sombre' : 'Passer en mode clair'
            const icon = theme === 'light' ? <Moon size={17} weight="regular" /> : <Sun size={17} weight="regular" />
            return (
              <button
                onClick={toggleTheme}
                className="theme-toggle hdr-theme"
                aria-label={nextLabel}
                title={nextLabel}
              >
                {icon}
              </button>
            )
          })()}

          {/* SOS Hôte — hôte uniquement : les 9 situations (accès, panne,
              avis injuste, litige plateforme…) sont tous formulés du point
              de vue d'un hôte qui loue son logement, sans sens pour un
              photographe/ménage (prestataire) ou un investisseur (pré-achat). */}
          {currentSpaceKey === 'host' && (
            <button
              style={styles.sosBtn}
              className="dash-sos-btn"
              aria-label="SOS Hôte : vérifier un voyageur ou régler un problème"
              title="SOS Hôte : vérifier un voyageur ou régler un problème"
              onClick={() => setSosOpen(true)}
            >
              <Lifebuoy size={18} weight="regular" />
            </button>
          )}

          {/* Notifications — cloche unifiée (Alertes app + Nouveautés produit + Forum Entre Hôtes) */}
          {(() => {
            return (
              <button
                style={styles.iconBtn}
                className="dash-icon-btn"
aria-label={`Notifications${aFaire > 0 ? `, ${aFaire} chose${aFaire > 1 ? 's' : ''} à faire` : duNouveau ? ', du nouveau' : ''}`}
                onClick={handleOpenNotif}
                onPointerEnter={prefetchCloche}
                onTouchStart={prefetchCloche}
                onFocus={prefetchCloche}
                data-notif-bell=""
                aria-expanded={notifOpen}
              >
                <Bell size={18} weight="regular" />
                {aFaire > 0 ? <span style={styles.notifBadge}>{aFaire > 9 ? '9+' : aFaire}</span>
                  : duNouveau ? <span style={{ position: 'absolute', top: 7, right: 7, width: 8, height: 8, borderRadius: 99, background: '#FFD56B', boxShadow: '0 0 0 1.5px var(--panel-bg)' }} /> : null}
              </button>
            )
          })()}

          {/* Profile dropdown — DÉPLACÉ dans la Sidebar (menu user en bas-gauche, Étape 3/7).
              Ce bloc est conservé mais visuellement caché pour ne pas dupliquer.
              À supprimer complètement dans une étape ultérieure. */}
          <div style={{ display: 'none' }} ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(v => !v)}
              style={styles.profileBtn}
              className="dash-profile-btn"
              aria-expanded={dropdownOpen}
            >
              <div style={styles.avatar}>
                {userName ? (
                  <span style={styles.avatarInitial}>{initials}</span>
                ) : (
                  <UserCircle size={22} weight="fill" color="var(--text-3)" />
                )}
              </div>
              {userName && (
                <span style={styles.profileName} className="dash-profile-name">
                  {userName.split(' ')[0]}
                </span>
              )}
              <CaretDown
                size={12}
                style={{
                  color: 'var(--text-3)',
                  transform: dropdownOpen ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.2s',
                }}
              />
            </button>

            {/* Dropdown panel */}
            {dropdownOpen && (
              <div style={styles.dropdown} className="dash-dropdown">
                {/* Sélecteur d'espace (visible si > 1 espace OU si pas tous les CTAs activés) */}
                {spaces.length > 0 && (
                  <>
                    <div style={{ padding: '12px 14px 6px', fontSize: '10.5px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--text-3)' }}>
                      Mes espaces
                    </div>
                    <nav style={styles.dropNav}>
                      {spaces.filter(s => s.active).map(s => {
                        const isCurrent = s.key === currentSpaceKey
                        return (
                          <Link
                            key={s.key}
                            href={s.href}
                            style={{
                              ...styles.dropItem,
                              background: isCurrent ? 'rgba(0,76,63,0.08)' : 'transparent',
                              fontWeight: isCurrent ? 600 : 500,
                            }}
                            onClick={() => setDropdownOpen(false)}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18, borderRadius: 4, background: isCurrent ? 'var(--accent-text)' : 'transparent', color: isCurrent ? 'var(--bg)' : 'var(--text-3)', flexShrink: 0 }}>
                              {isCurrent ? '✓' : ''}
                            </span>
                            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' as const }}>
                              <span style={{ fontSize: 13.5 }}>{s.label}</span>
                              {s.subtitle && <span style={{ fontSize: 11.5, color: 'var(--text-3)', fontWeight: 400 }}>{s.subtitle}</span>}
                            </span>
                          </Link>
                        )
                      })}
                      {/* CTAs « devenir » pour les espaces inactifs — on
                          reste in-app pour réutiliser le compte connecté
                          (sinon l'utilisateur devrait ressaisir email + mdp
                          sur le formulaire public guidhote.fr). */}
                      {!isAdmin && !spaces.find(s => s.key === 'photographer')?.active && (
                        <Link href="/dashboard/creer-fiche-photographe" style={{ ...styles.dropItem, color: 'var(--text-2)' }} onClick={() => setDropdownOpen(false)}>
                          <span style={{ width: 18, textAlign: 'center' as const, color: 'var(--accent-text)', fontWeight: 700 }}>+</span>
                          Créer ma fiche photographe
                        </Link>
                      )}
                      {!isAdmin && !spaces.find(s => s.key === 'cleaner')?.active && (
                        <Link href="/dashboard/creer-fiche-menage" style={{ ...styles.dropItem, color: 'var(--text-2)' }} onClick={() => setDropdownOpen(false)}>
                          <span style={{ width: 18, textAlign: 'center' as const, color: 'var(--accent-text)', fontWeight: 700 }}>+</span>
                          Créer ma fiche équipe ménage
                        </Link>
                      )}
                    </nav>
                    <div style={styles.dropDivider} />
                  </>
                )}

                {/* User card */}
                <div style={styles.dropUserCard}>
                  <div style={styles.dropAvatar}>
                    <span style={styles.dropAvatarText}>{initials}</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={styles.dropName}>{userName || 'Mon compte'}</div>
                    <div
                      style={{
                        ...styles.dropPlan,
                        background: plan.bg,
                        color: plan.color,
                      }}
                    >
                      <span style={{ ...styles.planDot, background: plan.dot }} />
                      {resolvedPlan}
                    </div>
                  </div>
                </div>

                <div style={styles.dropDivider} />

                {/* Navigation */}
                <nav style={styles.dropNav}>
                  <Link href="/dashboard/profil" style={styles.dropItem} onClick={() => setDropdownOpen(false)}>
                    <UserCircle size={15} />
                    Mon compte
                  </Link>
                  <Link href="/dashboard/abonnement" style={styles.dropItem} onClick={() => setDropdownOpen(false)}>
                    <CreditCard size={15} />
                    Mon abonnement
                  </Link>
                  <Link href="/dashboard/aide" style={styles.dropItem} onClick={() => setDropdownOpen(false)}>
                    <Question size={15} />
                    Centre d&apos;aide
                  </Link>
                </nav>

                <div style={styles.dropDivider} />

                <nav style={styles.dropNav}>
                  <a
                    href="https://guidhote.fr"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={styles.dropItem}
                    onClick={() => setDropdownOpen(false)}
                  >
                    <ArrowUpRight size={15} />
                    guidhote.fr
                  </a>
                </nav>

                <div style={styles.dropDivider} />

                {/* Google Review CTA */}
                <div style={{ padding: '6px' }}>
                  <a
                    href="https://g.page/r/CcLzE7IbhS5_EAE/review"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setDropdownOpen(false)}
                    style={styles.dropReviewBtn}
                  >
                    <Star size={14} weight="fill" style={{ color: 'var(--accent-text)', flexShrink: 0 }} />
                    Laisser un avis Google
                    <ArrowUpRight size={12} style={{ marginLeft: 'auto', opacity: 0.6 }} />
                  </a>
                </div>

                <div style={styles.dropDivider} />

                <button
                  onClick={() => { setDropdownOpen(false); handleSignOut() }}
                  style={styles.dropSignOut}
                >
                  <SignOut size={15} />
                  Se déconnecter
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  )
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    position: 'fixed',
    // Position, hauteur, fond et bordure : .dash-header (globals.css,
    // « Cadre du dashboard », 18/11/2026) : fondu dans le haut de la page.
    // backdrop-filter retiré (cf. Sidebar) : --nav-bg est >=95% opaque,
    // donc invisible visuellement mais déclenche un bug Chrome de
    // ghosting (lisérets translucides) lors du repaint des nav items.
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 clamp(16px,3vw,32px)',
    zIndex: 90,
  },
  left: { display: 'flex', alignItems: 'center', gap: 'var(--s-3)' },
  menuBtn: {
    background: 'none', border: 'none', cursor: 'pointer',
    color: 'var(--nav-item)', padding: 'var(--s-2)',
    borderRadius: 'var(--r-sm)',
    transition: 'background var(--d-base) var(--ease-smooth), color var(--d-base) var(--ease-smooth)',
  },
  title: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: 'var(--t-lg)',
    fontWeight: 400, color: 'var(--text)', letterSpacing: 'var(--ls-tight)',
  },
  right: { display: 'flex', alignItems: 'center', gap: 'var(--s-2)' },
  iconBtn: {
    position: 'relative',
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-sm)',
    width: '38px', height: '38px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', color: 'var(--text-2)',
    transition: 'background var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), color var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring)',
  },
  sosBtn: {
    position: 'relative',
    background: 'var(--danger-bg)',
    border: '1px solid var(--danger-border)',
    borderRadius: 'var(--r-sm)',
    width: '38px', height: '38px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', color: 'var(--danger)',
    transition: 'background var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring)',
  },
  notifBadge: {
    position: 'absolute',
    top: '-5px', right: '-5px',
    minWidth: '18px', height: '18px',
    // Couleurs de la marque (08/12/2026, Jason : « le 1 en noir avec le cercle
    // vert bizarre n'est pas la charte ») : pastille vert foncé, chiffre clair, sans clignotement
    background: 'var(--accent-text)',
    color: 'var(--bg)',
    fontSize: '10.5px', fontWeight: 700,
    borderRadius: 'var(--r-pill)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: '0 5px',
    lineHeight: 1,
    boxShadow: '0 0 0 2px var(--bg)',
    pointerEvents: 'none' as const,
  },

  /* Profile button (avatar + name + caret) */
  dropdownWrap: { position: 'relative' },
  profileBtn: {
    display: 'flex', alignItems: 'center', gap: 'var(--s-2)',
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-pill)',
    padding: '4px 12px 4px 4px',
    cursor: 'pointer',
    transition: 'background var(--d-base) var(--ease-smooth), border-color var(--d-base) var(--ease-smooth), transform var(--d-base) var(--ease-spring)',
  },
  avatar: {
    width: '28px', height: '28px', flexShrink: 0,
    background: 'rgba(0,76,63,0.5)',
    border: '1px solid var(--accent-border-2)',
    borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: '12px',
    fontWeight: 600, color: 'var(--nav-active-color)',
  },
  profileName: {
    fontSize: '13px', fontWeight: 500,
    color: 'var(--text-2)', maxWidth: '90px',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },

  /* Dropdown panel */
  dropdown: {
    position: 'absolute', top: 'calc(100% + 8px)', right: 0,
    width: '240px',
    background: 'var(--bg-2)',
    border: '1px solid var(--border-2)',
    borderRadius: '14px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
    backdropFilter: 'blur(20px)',
    zIndex: 200,
    overflow: 'hidden',
    animation: 'fadeIn 0.15s ease',
  },
  dropUserCard: {
    display: 'flex', alignItems: 'center', gap: '12px',
    padding: '16px',
  },
  dropAvatar: {
    width: '40px', height: '40px', flexShrink: 0,
    background: 'rgba(0,76,63,0.5)',
    border: '1.5px solid var(--accent-border-2)',
    borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  dropAvatarText: {
    fontFamily: 'var(--font-fraunces), serif', fontSize: '15px',
    fontWeight: 600, color: 'var(--nav-active-color)',
  },
  dropName: {
    fontSize: '14px', fontWeight: 600, color: 'var(--text)',
    marginBottom: '5px',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  dropPlan: {
    display: 'inline-flex', alignItems: 'center', gap: '5px',
    fontSize: '11px', fontWeight: 600,
    padding: '3px 9px', borderRadius: '100px',
    letterSpacing: '0.3px',
  },
  planDot: {
    width: '6px', height: '6px', borderRadius: '50%', flexShrink: 0,
  },
  dropDivider: {
    height: '1px', background: 'var(--border)',
    margin: '0',
  },
  dropNav: {
    padding: '6px',
    display: 'flex', flexDirection: 'column', gap: '2px',
  },
  dropItem: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '9px 12px', borderRadius: '8px',
    fontSize: '13px', fontWeight: 400,
    color: 'var(--text-2)',
    textDecoration: 'none',
    transition: 'background 0.15s',
    background: 'none', border: 'none', cursor: 'pointer', width: '100%',
    textAlign: 'left',
  },
  dropSignOut: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '9px 18px', margin: '6px',
    borderRadius: '8px',
    fontSize: '13px', fontWeight: 400,
    color: 'var(--text-3)',
    background: 'none', border: 'none', cursor: 'pointer',
    width: 'calc(100% - 12px)', textAlign: 'left',
    transition: 'background 0.15s',
  },
  dropReviewBtn: {
    display: 'flex', alignItems: 'center', gap: '8px',
    padding: '9px 12px', borderRadius: '8px',
    fontSize: '13px', fontWeight: 500,
    color: 'var(--accent-text)',
    background: 'var(--accent-bg)',
    border: '1px solid var(--accent-border)',
    textDecoration: 'none',
    width: '100%',
    transition: 'background 0.15s',
  },
}
