import Link from 'next/link'
import { BookOpen, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { GUIDE_FICHES, PAGE_GUIDE, guideHref } from '@/lib/guide/fiches'

/** Bandeau « Les règles à connaître » en bas d'une page : fiches du Guide LCD liées,
 *  en bloc blanc (.jm-block) comme le reste de la page (08/12/2026).
 *  `flow` : posé DANS la colonne de blocs de la page (gap 10 px), rendu avec elle.
 *  Sans `flow` : posé juste après le conteneur de la page, qui finit par
 *  48 px de marge basse (règle des pages du dashboard) : la marge haute
 *  négative ramène l'écart à 10 px, et le bandeau reprend les 48 px dessous.
 *  Jamais dans un layout : il s'afficherait seul pendant le chargement. */
export default function GuideLinks({ page, flow = false }: { page: keyof typeof PAGE_GUIDE; flow?: boolean }) {
  const ids = PAGE_GUIDE[page] ?? []
  if (!ids.length) return null
  const block = (
    <nav aria-label="Fiches du Guide LCD" className="jm-block" style={f.block}>
      <span style={f.label}><BookOpen size={16} weight="fill" color="var(--accent-text)" /> Guide LCD : les règles à connaître</span>
      <div style={f.links}>
        {ids.map(id => (
          <Link key={id} href={guideHref(id)} style={f.link}>
            {GUIDE_FICHES[id]} <ArrowRight size={12} weight="bold" />
          </Link>
        ))}
      </div>
    </nav>
  )
  if (flow) return block
  return <div style={f.after}>{block}</div>
}

const f: Record<string, React.CSSProperties> = {
  after: { padding: '0 var(--dash-page-px) 48px', marginTop: -38 },
  block: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 18px', paddingTop: 16, paddingBottom: 16 },
  label: { display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700, color: 'var(--text)' },
  links: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  link: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '7px 13px', borderRadius: '999px', fontSize: '13px', fontWeight: 600,
    color: 'var(--accent-text)', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', textDecoration: 'none',
  },
}
