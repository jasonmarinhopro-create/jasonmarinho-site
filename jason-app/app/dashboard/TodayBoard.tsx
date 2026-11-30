import Link from 'next/link'
import {
  SignIn, SignOut, Broom, PenNib, CurrencyEur, LockKey, IdentificationCard, CheckCircle, CalendarBlank,
} from '@phosphor-icons/react/dist/ssr'
import { card, cardHead, cardTitle, row, rowFirst, rowMain, rowLabel, rowSub, rowAction } from '@/lib/ui/surface'

// Bloc « À faire aujourd'hui » de l'accueil (sept. 2026), inspiré du tableau
// de bord d'Hospitable (arrivées, départs, tâches du jour en tête) : ce qui
// se passe aujourd'hui puis ce qui attend une action, chaque ligne menant
// à la page où on la traite. Le reste de l'accueil passe en dessous.

export type TodayItem = { key: string; label: string; sub?: string | null; done?: boolean }

export type TodayAction = {
  key: 'signer' | 'loyer' | 'caution' | 'declarations'
  count: number
  href: string
  names: string[]
}

const ACTIONS: Record<TodayAction['key'], { label: (n: number) => string; Icon: React.ElementType; color: string; verb: string }> = {
  signer:       { label: n => `contrat${n > 1 ? 's' : ''} à faire signer`,        Icon: PenNib,             color: '#B7791F', verb: 'Relancer' },
  loyer:        { label: n => `loyer${n > 1 ? 's' : ''} pas encore encaissé${n > 1 ? 's' : ''}`, Icon: CurrencyEur, color: '#B7791F', verb: 'Suivre' },
  caution:      { label: n => `caution${n > 1 ? 's' : ''} à traiter`,             Icon: LockKey,            color: 'var(--accent-text)', verb: 'Traiter' },
  declarations: { label: n => `déclaration${n > 1 ? 's' : ''} voyageur à faire`,  Icon: IdentificationCard, color: '#B7791F', verb: 'Déclarer' },
}

export default function TodayBoard({ arrivals, departures, menages, actions }: {
  arrivals: TodayItem[]
  departures: TodayItem[]
  menages: TodayItem[] | null   // null : planning ménage indisponible
  actions: TodayAction[]
}) {
  // 29/11/2026 (Jason : « des blocs dans des blocs ») : une seule carte, des
  // lignes séparées par un trait fin ; avant, une case par colonne et par action.
  const pending = actions.filter(a => a.count > 0)
  const lines: React.ReactNode[] = []
  const push = (Icon: React.ElementType, color: string, items: TodayItem[], kind: string, href: string, action?: (it: TodayItem) => string | null) => {
    for (const it of items.slice(0, 3)) {
      const act = action?.(it)
      lines.push(
        <Link key={`${kind}-${it.key}`} href={href} style={lines.length ? row : rowFirst}>
          <Icon size={18} weight="bold" color={color} style={{ flexShrink: 0 }} />
          <span style={rowMain}>
            <span style={rowLabel}>{it.label}</span>
            <span style={rowSub}>{kind}{it.sub ? ` · ${it.sub}` : ''}</span>
          </span>
          {act && <span style={rowAction}>{act}</span>}
          {it.done && <CheckCircle size={16} weight="fill" color="var(--accent-text)" style={{ flexShrink: 0 }} />}
        </Link>,
      )
    }
    if (items.length > 3) {
      lines.push(<Link key={`${kind}-more`} href={href} style={{ ...(lines.length ? row : rowFirst), fontSize: 13, color: 'var(--text-3)' }}>+ {items.length - 3} autre{items.length - 3 > 1 ? 's' : ''} ({kind.toLowerCase()})</Link>)
    }
  }
  push(SignIn, 'var(--accent-text)', arrivals, 'Arrivée', '/dashboard/calendrier')
  push(SignOut, '#B7791F', departures, 'Départ', '/dashboard/calendrier')
  if (menages) push(Broom, '#DB4F96', menages, 'Ménage', '/dashboard/calendrier/menage')
  if (lines.length === 0) {
    lines.push(<div key="calme" style={{ ...rowFirst, color: 'var(--text-3)' }}><CalendarBlank size={18} style={{ flexShrink: 0 }} />Aucune arrivée ni aucun départ aujourd&apos;hui</div>)
  }
  for (const a of pending) {
    const meta = ACTIONS[a.key]
    lines.push(
      <Link key={a.key} href={a.href} style={row}>
        <meta.Icon size={18} weight="bold" color={meta.color} style={{ flexShrink: 0 }} />
        <span style={rowMain}>
          <span style={rowLabel}>{a.count} {meta.label(a.count)}</span>
          {a.names.length > 0 && <span style={rowSub}>{a.names.slice(0, 3).join(', ')}{a.names.length > 3 ? '…' : ''}</span>}
        </span>
        <span style={rowAction}>{meta.verb}</span>
      </Link>,
    )
  }
  if (pending.length === 0) {
    lines.push(
      <div key="ok" style={{ ...row, color: 'var(--accent-text)', fontWeight: 600 }}>
        <CheckCircle size={18} weight="fill" style={{ flexShrink: 0 }} /> Contrats, paiements et déclarations à jour
      </div>,
    )
  }
  return (
    <section style={card} className="jm-card" aria-label="Aujourd'hui">
      <div style={cardHead}><h2 style={cardTitle}>Aujourd&apos;hui</h2></div>
      {lines}
    </section>
  )
}
