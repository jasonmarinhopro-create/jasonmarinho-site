'use client'

// Page « Plus » de la barre du bas sur téléphone (29/11/2026, Jason : « comme
// sur la capture, elle doit prendre toute la page, c'est beaucoup plus
// esthétique »). Plein écran au-dessus de la page, sous la barre du bas :
// profil en haut, lignes larges (icône, nom, flèche) en groupes séparés par
// un trait, changement d'espace, mode admin, déconnexion en bas.
// Contenu : moreSections (lib/nav/mobile-tabs.ts, testé).

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Signature, Users, ChatText, ShieldCheck, Newspaper, ListChecks, ChartBar, Calculator, Megaphone, Handshake,
  UserCircle, CreditCard, Question, PresentationChart, AddressBook, Receipt, ChartLineUp, GraduationCap,
  CaretRight, SlidersHorizontal, SignOut, DeviceMobile, Moon, HouseSimple, UsersThree, Coins, PaperPlaneTilt, ShareNetwork, Heartbeat, Camera, Sparkle, Wrench, Briefcase, Star,
} from '@phosphor-icons/react/dist/ssr'
import type { MoreIcon, MoreItem } from '@/lib/nav/mobile-tabs'
import type { UserSpace } from '@/lib/queries/spaces'
import { writeAdminModeCookie } from '@/lib/admin-mode'
import InlineStyle from '@/components/ui/InlineStyle'
import { useTheme } from '@/components/ThemeProvider'

type Icon = typeof Signature
const ICONS: Record<MoreIcon, Icon> = {
  contrat: Signature, voyageurs: Users, messages: ChatText, securite: ShieldCheck, actus: Newspaper,
  reservations: ListChecks, finances: ChartBar, outils: Calculator, trouver: Megaphone, partenaires: Handshake,
  compte: UserCircle, abonnement: CreditCard, aide: Question, stats: PresentationChart, clients: AddressBook,
  devis: Receipt, estimer: ChartLineUp, formations: GraduationCap,
  hotes: UsersThree, pros: Briefcase, investisseurs: Coins, prospection: PaperPlaneTilt, social: ShareNetwork,
  ventes: ChartLineUp, sante: Heartbeat,
}
const SPACE_ICONS: Record<UserSpace['key'], Icon> = { host: HouseSimple, photographer: Camera, cleaner: Sparkle, depannage: Wrench, investor: Briefcase }

export default function MobileMore({ open, onClose, sections, userName, planLabel, spaces = [], currentSpace, isAdmin, onSignOut }: {
  open: boolean
  onClose: () => void
  sections: MoreItem[][]
  userName?: string
  planLabel?: string
  spaces?: UserSpace[]
  currentSpace: UserSpace['key'] | 'admin'
  isAdmin?: boolean
  onSignOut: () => void
}) {
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()
  // Carte « Installer l'app » : seulement dans le navigateur (pas dans l'app installée)
  const [installable, setInstallable] = useState(false)
  useEffect(() => {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    setInstallable(!standalone)
  }, [])
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    scroller.current?.scrollTo(0, 0)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const initials = (userName || 'Mon compte').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('')
  const usable = spaces.filter(s => s.active)
  const adminMode = currentSpace === 'admin'
  // Bouton Hôte / Admin (29/11/2026, Jason le préfère au rouage) : même
  // réglage que le menu de gauche (localStorage + cookie lu par le serveur)
  const switchMode = (admin: boolean) => {
    if (admin === adminMode) return
    try { localStorage.setItem('admin-mode', String(admin)) } catch { /* stockage indisponible */ }
    writeAdminModeCookie(admin)
    onClose()
    router.push(admin ? '/dashboard/admin' : '/dashboard')
  }

  return (
    <div className={`jm-more${open ? ' on' : ''}`} role="dialog" aria-modal="false" aria-label="Plus" aria-hidden={!open}>
      <InlineStyle css={CSS} />
      <div className="jm-more-scroll" ref={scroller}>
        <div className="jm-more-head">
          <span className="jm-more-av" aria-hidden>{initials}</span>
          <span className="jm-more-who">
            <span className="jm-more-name">{userName || 'Mon compte'}</span>
            {planLabel && <span className="jm-more-plan">{planLabel}</span>}
          </span>
          <Link href="/dashboard/profil" prefetch={false} className="jm-more-set" aria-label="Réglages du compte" tabIndex={open ? 0 : -1} onClick={onClose}>
            <SlidersHorizontal size={20} />
          </Link>
        </div>

        {installable && (
          <Link href="/installer" prefetch={false} className="jm-more-install" tabIndex={open ? 0 : -1} onClick={onClose}>
            <span className="jm-more-install-ic"><DeviceMobile size={20} weight="fill" /></span>
            <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
              <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>Installer l’app</span>
              <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>Ton espace en un tap depuis l’écran d’accueil</span>
            </span>
            <CaretRight size={16} className="jm-more-chev" />
          </Link>
        )}

        {isAdmin && (
          <div className={`jm-more-mode${adminMode ? ' admin' : ''}`} role="group" aria-label="Mode">
            <button type="button" className={!adminMode ? 'on' : ''} aria-pressed={!adminMode} tabIndex={open ? 0 : -1} onClick={() => switchMode(false)}>Hôte</button>
            <button type="button" className={adminMode ? 'on' : ''} aria-pressed={adminMode} tabIndex={open ? 0 : -1} onClick={() => switchMode(true)}>Admin</button>
          </div>
        )}

        {!adminMode && usable.length > 1 && (
          <div className="jm-more-spaces" role="group" aria-label="Changer d’espace">
            {usable.map(s => {
              const I = SPACE_ICONS[s.key]
              const on = s.key === currentSpace
              return (
                <Link key={s.key} href={s.href} prefetch={false} className={`jm-more-space${on ? ' on' : ''}`} aria-current={on ? 'true' : undefined} tabIndex={open ? 0 : -1} onClick={onClose}>
                  <I size={15} weight={on ? 'fill' : 'regular'} /> {s.label}
                </Link>
              )
            })}
          </div>
        )}

        {sections.map((group, gi) => (
          <div key={gi} className="jm-more-group">
            {group.map(it => {
              const I = ICONS[it.icon]
              return (
                <Link key={it.href} href={it.href} prefetch={false} className="jm-more-row" tabIndex={open ? 0 : -1} onClick={onClose}>
                  <I size={23} className="jm-more-ic" />
                  <span className="jm-more-l">{it.label}</span>
                  {!!it.count && <span className="jm-more-count">{it.count > 9 ? '9+' : it.count}</span>}
                  {it.dot && <span className="jm-more-dot" aria-label="Nouveau" />}
                  <CaretRight size={16} className="jm-more-chev" />
                </Link>
              )
            })}
          </div>
        ))}

        <div className="jm-more-group">
          {/* Avis Google (29/11/2026) : lien permanent ici, la carte de l'Accueil n'est plus qu'une ligne discrète */}
          <a href="https://g.page/r/CcLzE7IbhS5_EAE/review" target="_blank" rel="noopener noreferrer" className="jm-more-row" tabIndex={open ? 0 : -1}>
            <Star size={23} className="jm-more-ic" />
            <span className="jm-more-l">Laisser un avis Google</span>
            <CaretRight size={16} className="jm-more-chev" />
          </a>
          {/* Clair / sombre (29/11/2026) : ici sur téléphone, plus dans l'en-tête */}
          <button type="button" className="jm-more-row" role="switch" aria-checked={theme !== 'light'} tabIndex={open ? 0 : -1} onClick={toggleTheme}>
            <Moon size={23} className="jm-more-ic" />
            <span className="jm-more-l">Mode sombre</span>
            <span className={`jm-more-sw${theme !== 'light' ? ' on' : ''}`} aria-hidden><i /></span>
          </button>
          <button type="button" className="jm-more-row" tabIndex={open ? 0 : -1} onClick={() => { onClose(); onSignOut() }}>
            <SignOut size={23} className="jm-more-ic" />
            <span className="jm-more-l">Se déconnecter</span>
          </button>
        </div>
      </div>
    </div>
  )
}

const CSS = `
.jm-more { display: none; }
@media (max-width: 768px) {
  .jm-more {
    display: block; position: fixed; inset: 0; z-index: 95; background: var(--bg);
    opacity: 0; transform: translateY(10px); visibility: hidden; pointer-events: none;
    transition: opacity .2s ease, transform .22s cubic-bezier(.2,.8,.2,1), visibility 0s linear .22s;
  }
  .jm-more.on { opacity: 1; transform: none; visibility: visible; pointer-events: auto; transition: opacity .2s ease, transform .22s cubic-bezier(.2,.8,.2,1), visibility 0s; }
  .jm-more-scroll {
    height: 100%; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
    padding: calc(env(safe-area-inset-top, 0px) + 22px) 16px calc(var(--jm-tabbar-h, 60px) + 24px);
  }
  .jm-more-head { display: flex; align-items: center; gap: 14px; padding: 4px 4px 18px; }
  .jm-more-av { width: 52px; height: 52px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: var(--accent-bg-2); color: var(--accent-text); font-family: var(--font-fraunces), serif; font-size: 21px; }
  .jm-more-who { display: flex; flex-direction: column; min-width: 0; flex: 1; }
  .jm-more-name { font-size: 18px; font-weight: 600; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .jm-more-plan { font-size: 14px; color: var(--text-3); }
  .jm-more-set { width: 46px; height: 46px; border-radius: 14px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: var(--surface-2); color: var(--text-2); }
  [data-theme="light"] .jm-more-set { background: var(--bg-2); }
  .jm-more-install { display: flex; align-items: center; gap: 14px; margin: 0 0 16px; padding: 12px 14px; border-radius: 16px; background: var(--accent-bg); border: 1px solid var(--accent-border); text-decoration: none; }
  .jm-more-install-ic { width: 38px; height: 38px; border-radius: 11px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: var(--accent-text); color: var(--bg); }
  .jm-more-install:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }
  .jm-more-sw { width: 44px; height: 26px; border-radius: 13px; background: var(--border-2); position: relative; flex-shrink: 0; transition: background .2s ease; }
  .jm-more-sw i { position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.2); transition: transform .2s ease; }
  .jm-more-sw.on { background: var(--accent-text); }
  .jm-more-sw.on i { transform: translateX(18px); }
  .jm-more-mode { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; margin: 0 4px 16px; border-radius: 14px; background: var(--bg-2); border: 1px solid var(--border); }
  .jm-more-mode::before { content: ''; position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc(50% - 6px); border-radius: 10px; background: var(--accent-text); transition: transform .32s cubic-bezier(.4,0,.2,1); }
  .jm-more-mode.admin::before { transform: translateX(calc(100% + 4px)); }
  .jm-more-mode button { position: relative; height: 42px; border-radius: 10px; border: none; background: transparent; font: inherit; font-size: 15px; font-weight: 600; color: var(--text-2); cursor: pointer; transition: color .25s ease; }
  .jm-more-mode button.on { color: var(--bg); }
  .jm-more-mode button:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }
  .jm-more-spaces { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 0 4px 16px; }
  .jm-more-space { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; padding: 8px 14px; border-radius: 999px; font-size: 13.5px; font-weight: 600; text-decoration: none; color: var(--text-2); border: 1px solid var(--border); }
  .jm-more-space.on { background: var(--accent-bg-2); color: var(--accent-text); border: 1px solid var(--accent-border); }
  .jm-more-group { border-top: 1px solid var(--border); padding: 6px 0; }
  .jm-more-row {
    display: flex; align-items: center; gap: 16px; width: 100%; min-height: 54px; padding: 0 4px;
    background: none; border: none; font: inherit; text-align: left; cursor: pointer;
    color: var(--text); text-decoration: none; border-radius: 12px; -webkit-tap-highlight-color: transparent;
    transition: background .15s ease;
  }
  .jm-more-row:active { background: var(--surface-2); }
  .jm-more-row:focus-visible, .jm-more-space:focus-visible, .jm-more-set:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }
  .jm-more-ic { flex-shrink: 0; color: var(--text-2); }
  .jm-more-l { flex: 1; min-width: 0; font-size: 16.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .jm-more-chev { flex-shrink: 0; color: var(--text-3); }
  .jm-more-count { min-width: 22px; height: 22px; padding: 0 7px; border-radius: 11px; background: #C2410C; color: #fff; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
  .jm-more-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--accent-text); }
}
@media (prefers-reduced-motion: reduce) { .jm-more, .jm-more.on { transition: none; } }
`
