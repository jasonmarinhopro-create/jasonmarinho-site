'use client'

import { useRouter } from 'next/navigation'
import { chooseLogement } from './scope-client'

/** Lien qui ouvre une page de l'app pour CE logement (depuis sa fiche) */
export default function ScopedLink({ logementId, href, children, ...rest }: { logementId: string; href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'>) {
  const router = useRouter()
  return (
    <a {...rest} href={href} onClick={async e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      await chooseLogement(logementId)
      router.push(href)
      // Vide les pages gardées en mémoire pour l'ancien logement
      router.refresh()
    }}>{children}</a>
  )
}
