'use client'
// Une ligne de « Ce qui s'est passé » (cloche et page Notifications). Rien à
// faire ici : la toucher ouvre la page concernée.
import Link from 'next/link'
import { CalendarCheck, CurrencyEur, IdentificationCard, Broom, GearSix, ChatCircleDots, Sparkle } from '@phosphor-icons/react/dist/ssr'
import RelativeTime from '@/components/ui/RelativeTime'
import type { FeedItem, NotifGroup } from '@/lib/notifications/present'

const ICONS: Record<NotifGroup, typeof CalendarCheck> = {
  reservations: CalendarCheck, paiements: CurrencyEur, voyageurs: IdentificationCard, menage: Broom, compte: GearSix, questions: ChatCircleDots, nouveautes: Sparkle,
}

export default function FeedRow({ item, onOpen }: { item: FeedItem; onOpen?: (item: FeedItem) => void }) {
  const Icon = ICONS[item.group]
  const contenu = (
    <>
      <span className="nt-ic"><Icon size={17} weight="bold" /></span>
      <span className="nt-tx">{item.title}{item.body && <small>{item.body}</small>}</span>
      <span className="nt-when"><RelativeTime iso={item.createdAt} /></span>
      {!item.read && <span className="nt-dot" role="img" aria-label="Nouveau" />}
    </>
  )
  return (
    <div className="nt-w">
      {item.href ? <Link href={item.href} prefetch={false} className="nt-r" onClick={() => onOpen?.(item)}>{contenu}</Link> : <div className="nt-r">{contenu}</div>}
    </div>
  )
}
