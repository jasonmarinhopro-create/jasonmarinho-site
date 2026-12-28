'use client'

// Menu « Plus » de la barre du bas sur téléphone. 01/12/2026, maquette validée
// par Jason : fenêtre compacte collée à la barre (BarPopover, encoche autour
// du « + ») au lieu de la page plein écran du 29/11. Profil et Hôte / Admin en
// haut, pages principales visibles, « Autres pages » et « Mon compte » repliés
// (ils s'ouvrent sur place), mode sombre et déconnexion en bas.
// Contenu : moreSections (lib/nav/mobile-tabs.ts, testé).

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  EnvelopeSimple, Signature, Users, ChatText, ShieldCheck, Newspaper, ListChecks, ChartBar, Calculator, Megaphone, Handshake,
  UserCircle, CreditCard, Question, PresentationChart, AddressBook, Receipt, ChartLineUp, MagicWand, GraduationCap,
  CaretDown, SlidersHorizontal, SignOut, DeviceMobile, Moon, SquaresFour, HouseSimple, UsersThree, Coins, PaperPlaneTilt, ShareNetwork, Heartbeat, Camera, Sparkle, Wrench, Briefcase, Star, Gift, SealCheck,
} from '@phosphor-icons/react/dist/ssr'
import { groupHasNews, type MoreIcon, type MoreItem, type MoreMenu } from '@/lib/nav/mobile-tabs'
import BarPopover from './BarPopover'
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
  mails: EnvelopeSimple, hotes: UsersThree, pros: Briefcase, investisseurs: Coins, prospection: PaperPlaneTilt, social: ShareNetwork,
  ventes: ChartLineUp, refontes: MagicWand, sante: Heartbeat, parrainage: Gift, avis: SealCheck,
}
const SPACE_ICONS: Record<UserSpace['key'], Icon> = { host: HouseSimple, photographer: Camera, cleaner: Sparkle, depannage: Wrench, investor: Briefcase }

export default function MobileMore({ open, onClose, sections, userName, planLabel, spaces = [], currentSpace, isAdmin, onSignOut }: {
  open: boolean
  onClose: () => void
  sections: MoreMenu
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
  // Groupes repliés à chaque ouverture
  const [unfolded, setUnfolded] = useState<'others' | 'account' | null>(null)

  useEffect(() => {
    if (!open) { setUnfolded(null); return }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const initials = (userName || 'Mon compte').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('')
  const usable = spaces.filter(s => s.active)
  const adminMode = currentSpace === 'admin'
  const tab = open ? 0 : -1
  // Bouton Hôte / Admin (29/11/2026, Jason le préfère au rouage) : même
  // réglage que le menu de gauche (localStorage + cookie lu par le serveur)
  const switchMode = (admin: boolean) => {
    if (admin === adminMode) return
    try { localStorage.setItem('admin-mode', String(admin)) } catch { /* stockage indisponible */ }
    writeAdminModeCookie(admin)
    onClose()
    router.push(admin ? '/dashboard/admin' : '/dashboard')
  }

  const row = (it: MoreItem) => {
    const I = ICONS[it.icon]
    return (
      <Link key={it.href} href={it.href} prefetch={false} className="jm-more-row" tabIndex={tab} onClick={onClose}>
        <I size={19} className="jm-more-ic" />
        <span className="jm-more-l">{it.label}</span>
        {!!it.count && <span className="jm-more-count">{it.count > 9 ? '9+' : it.count}</span>}
        {it.dot && <span className="jm-more-dot" aria-label="Nouveau" />}
      </Link>
    )
  }
  const group = (key: 'others' | 'account', label: string, I: Icon, items: MoreItem[], extra?: React.ReactNode) => {
    const on = unfolded === key
    return (
      <>
        <button type="button" className={`jm-more-row jm-more-fold${on ? ' on' : ''}`} aria-expanded={on} tabIndex={tab} onClick={() => setUnfolded(on ? null : key)}>
          <I size={19} className="jm-more-ic" />
          <span className="jm-more-l">{label}</span>
          {!on && groupHasNews(items) && <span className="jm-more-dot" aria-label="Nouveau" />}
          <CaretDown size={14} className="jm-more-chev" />
        </button>
        <div className={`jm-more-sub${on ? ' on' : ''}`}>
          <div className="jm-more-sub-in">
            {items.map(it => (
              <Link key={it.href} href={it.href} prefetch={false} className="jm-more-row jm-more-subrow" tabIndex={on ? tab : -1} onClick={onClose}>
                <span className="jm-more-l">{it.label}</span>
                {!!it.count && <span className="jm-more-count">{it.count > 9 ? '9+' : it.count}</span>}
                {it.dot && <span className="jm-more-dot" aria-label="Nouveau" />}
              </Link>
            ))}
            {on && extra}
          </div>
        </div>
      </>
    )
  }

  return (
    <BarPopover open={open} label="Plus" className="jm-more">
      <InlineStyle css={CSS} />
      <div className="jm-more-head">
        <span className="jm-more-av" aria-hidden>{initials}</span>
        <span className="jm-more-who">
          <span className="jm-more-name">{userName || 'Mon compte'}</span>
          {planLabel && <span className="jm-more-plan">{planLabel}</span>}
        </span>
        {isAdmin ? (
          <div className={`jm-more-mode${adminMode ? ' admin' : ''}`} role="group" aria-label="Mode">
            <button type="button" className={!adminMode ? 'on' : ''} aria-pressed={!adminMode} tabIndex={tab} onClick={() => switchMode(false)}>Hôte</button>
            <button type="button" className={adminMode ? 'on' : ''} aria-pressed={adminMode} tabIndex={tab} onClick={() => switchMode(true)}>Admin</button>
          </div>
        ) : (
          <Link href="/dashboard/profil" prefetch={false} className="jm-more-set" aria-label="Réglages du compte" tabIndex={tab} onClick={onClose}>
            <SlidersHorizontal size={18} />
          </Link>
        )}
      </div>

      {!adminMode && usable.length > 1 && (
        <div className="jm-more-spaces" role="group" aria-label="Changer d’espace">
          {usable.map(s => {
            const I = SPACE_ICONS[s.key]
            const on = s.key === currentSpace
            return (
              <Link key={s.key} href={s.href} prefetch={false} className={`jm-more-space${on ? ' on' : ''}`} aria-current={on ? 'true' : undefined} tabIndex={tab} onClick={onClose}>
                <I size={14} weight={on ? 'fill' : 'regular'} /> {s.label}
              </Link>
            )
          })}
        </div>
      )}

      <div className="jm-more-group">{sections.main.map(row)}</div>

      <div className="jm-more-group">
        {sections.others && group('others', sections.others.label, SquaresFour, sections.others.items)}
        {group('account', 'Mon compte', UserCircle, sections.account, (
          <>
            {/* Avis Google (29/11/2026) : lien permanent ici, la carte de l'Accueil n'est plus qu'une ligne discrète */}
            <a href="https://g.page/r/CcLzE7IbhS5_EAE/review" target="_blank" rel="noopener noreferrer" className="jm-more-row jm-more-subrow" tabIndex={tab}>
              <span className="jm-more-l">Laisser un avis Google</span>
            </a>
            {installable && (
              <Link href="/installer" prefetch={false} className="jm-more-row jm-more-subrow" tabIndex={tab} onClick={onClose}>
                <span className="jm-more-l">Installer l’app</span>
                <DeviceMobile size={16} className="jm-more-chev" />
              </Link>
            )}
          </>
        ))}
      </div>

      <div className="jm-more-group">
        {/* Clair / sombre (29/11/2026) : ici sur téléphone, plus dans l'en-tête */}
        <button type="button" className="jm-more-row" role="switch" aria-checked={theme !== 'light'} tabIndex={tab} onClick={toggleTheme}>
          <Moon size={19} className="jm-more-ic" />
          <span className="jm-more-l">Mode sombre</span>
          <span className={`jm-more-sw${theme !== 'light' ? ' on' : ''}`} aria-hidden><i /></span>
        </button>
        <button type="button" className="jm-more-row jm-more-out" tabIndex={tab} onClick={() => { onClose(); onSignOut() }}>
          <SignOut size={19} className="jm-more-ic" />
          <span className="jm-more-l">Se déconnecter</span>
        </button>
      </div>
    </BarPopover>
  )
}

const CSS = `
@media (max-width: 768px) {
  .jm-more .jm-pop-body { padding: 8px 8px 2px; }
  .jm-more-head { display: flex; align-items: center; gap: 10px; padding: 6px 6px 10px; }
  .jm-more-av { width: 38px; height: 38px; border-radius: 50%; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: var(--accent-bg-2); color: var(--accent-text); font-family: var(--font-fraunces), serif; font-size: 15px; }
  .jm-more-who { display: flex; flex-direction: column; min-width: 0; flex: 1; }
  .jm-more-name { font-size: 15px; font-weight: 600; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.25; }
  .jm-more-plan { font-size: 12.5px; color: var(--text-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .jm-more-set { width: 36px; height: 36px; border-radius: 11px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.06); color: var(--text-2); }
  [data-theme="light"] .jm-more-set { background: var(--bg-2); }
  .jm-more-mode { position: relative; flex-shrink: 0; display: grid; grid-template-columns: 1fr 1fr; padding: 3px; border-radius: 999px; background: rgba(255,255,255,.06); border: 1px solid var(--tb-line); }
  [data-theme="light"] .jm-more-mode { background: var(--bg-2); }
  .jm-more-mode::before { content: ''; position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc(50% - 3px); border-radius: 999px; background: var(--accent-text); transition: transform .32s cubic-bezier(.4,0,.2,1); }
  .jm-more-mode.admin::before { transform: translateX(100%); }
  .jm-more-mode button { position: relative; height: 28px; padding: 0 11px; border-radius: 999px; border: none; background: transparent; font: inherit; font-size: 12.5px; font-weight: 600; color: var(--text-2); cursor: pointer; transition: color .25s ease; }
  .jm-more-mode button.on { color: var(--bg); }
  .jm-more-spaces { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 0 6px 10px; }
  .jm-more-space { display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0; padding: 6px 11px; border-radius: 999px; font-size: 12.5px; font-weight: 600; text-decoration: none; color: var(--text-2); border: 1px solid var(--tb-line); }
  .jm-more-space.on { background: var(--accent-bg-2); color: var(--accent-text); border: 1px solid var(--accent-border); }
  .jm-more-group { border-top: 1px solid var(--tb-line); padding: 4px 0; }
  .jm-more-row {
    display: flex; align-items: center; gap: 12px; width: 100%; min-height: 44px; padding: 0 10px;
    background: none; border: none; font: inherit; text-align: left; cursor: pointer;
    color: var(--text); text-decoration: none; border-radius: 11px; -webkit-tap-highlight-color: transparent;
    transition: background .15s ease;
  }
  .jm-more-row:active { background: var(--accent-bg-2); }
  .jm-more-row:focus-visible, .jm-more-space:focus-visible, .jm-more-set:focus-visible, .jm-more-mode button:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }
  .jm-more-ic { flex-shrink: 0; color: var(--text-2); }
  .jm-more-l { flex: 1; min-width: 0; font-size: 15px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .jm-more-chev { flex-shrink: 0; color: var(--text-3); transition: transform .25s cubic-bezier(.4,0,.2,1); }
  .jm-more-fold.on .jm-more-chev { transform: rotate(180deg); }
  .jm-more-sub { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .28s cubic-bezier(.4,0,.2,1); }
  .jm-more-sub.on { grid-template-rows: 1fr; }
  .jm-more-sub-in { overflow: hidden; min-height: 0; }
  .jm-more-subrow { min-height: 38px; padding-left: 41px; }
  .jm-more-subrow .jm-more-l { font-size: 14px; color: var(--text-2); font-weight: 400; }
  .jm-more-count { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px; background: var(--yellow, #FFD56B); color: #003329; font-size: 11.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
  .jm-more-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--yellow, #FFD56B); flex-shrink: 0; }
  [data-theme="light"] .jm-more-dot { background: #E0A800; }
  .jm-more-sw { width: 38px; height: 22px; border-radius: 11px; background: var(--border-2); position: relative; flex-shrink: 0; transition: background .2s ease; }
  .jm-more-sw i { position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.2); transition: transform .2s ease; }
  .jm-more-sw.on { background: var(--accent-text); }
  .jm-more-sw.on i { transform: translateX(16px); }
  .jm-more-out, .jm-more-out .jm-more-ic { color: #B42318; }
  [data-theme="dark"] .jm-more-out, [data-theme="dark"] .jm-more-out .jm-more-ic, [data-theme="amoled"] .jm-more-out, [data-theme="amoled"] .jm-more-out .jm-more-ic { color: #FF8A7A; }
}
@media (prefers-reduced-motion: reduce) { .jm-more-sub, .jm-more-chev, .jm-more-mode::before { transition: none; } }
`
