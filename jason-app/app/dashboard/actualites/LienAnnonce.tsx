import Link from 'next/link'
import { sansMotSeul } from '@/lib/actualites/detail'
import type { Annonce } from '@/lib/actualites/annonces'

/** Petite annonce du journal : page de l'app, ou site dans un nouvel onglet */
export default function LienAnnonce({ a, className }: { a: Annonce; className?: string }) {
  const contenu = <><b>{a.titre}</b><span>{sansMotSeul(a.texte)}</span><em>{a.lien}</em></>
  return a.href.startsWith('/')
    ? <Link href={a.href} prefetch={false} className={className}>{contenu}</Link>
    : <a href={a.href} target="_blank" rel="noopener noreferrer" className={className}>{contenu}</a>
}
