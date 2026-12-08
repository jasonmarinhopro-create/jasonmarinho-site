import Link from 'next/link'
import { BookOpen, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { GUIDE_FICHES, PAGE_GUIDE, guideHref } from '@/lib/guide/fiches'

/** Bandeau « Les règles à connaître » en bas d'une page : fiches du Guide LCD liées.
 *  `flow` : bloc blanc (.jm-block) posé DANS la colonne de blocs de la page
 *  (gap 10 px), rendu avec elle. Sans `flow`, ancien bandeau sous la page
 *  (08/12/2026 : posé dans le layout de « Trouver des voyageurs », il
 *  s'affichait avant la page et à 48 px du dernier bloc). */
export default function GuideLinks({ page, flow = false }: { page: keyof typeof PAGE_GUIDE; flow?: boolean }) {
  const ids = PAGE_GUIDE[page] ?? []
  if (!ids.length) return null
  if (flow) {
    return (
      <nav aria-label="Fiches du Guide LCD" className="jm-block" style={f.block}>
        <span style={f.label}><BookOpen size={16} weight="fill" color="var(--accent-text)" /> Guide LCD : les règles à connaître</span>
        <div style={s.links}>
          {ids.map(id => (
            <Link key={id} href={guideHref(id)} style={f.link}>
              {GUIDE_FICHES[id]} <ArrowRight size={12} weight="bold" />
            </Link>
          ))}
        </div>
      </nav>
    )
  }
  return (
    <nav aria-label="Fiches du Guide LCD" style={s.wrap}>
      <div style={s.box}>
        <span style={s.label}><BookOpen size={15} weight="fill" /> Guide LCD : les règles à connaître</span>
        <div style={s.links}>
          {ids.map(id => (
            <Link key={id} href={guideHref(id)} style={s.link}>
              {GUIDE_FICHES[id]} <ArrowRight size={12} weight="bold" />
            </Link>
          ))}
        </div>
      </div>
    </nav>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { padding: '0 var(--dash-page-px) clamp(16px,3vw,32px)' },
  box: {
    display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 16px',
    padding: '14px 18px', borderRadius: '14px',
    background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
  },
  label: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: 'var(--accent-text)' },
  links: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  link: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '6px 12px', borderRadius: '999px', fontSize: '13px', fontWeight: 500,
    color: 'var(--text)', background: 'var(--surface)', border: '1px solid var(--border)', textDecoration: 'none',
  },
}

const f: Record<string, React.CSSProperties> = {
  block: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 18px', paddingTop: 16, paddingBottom: 16 },
  label: { display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700, color: 'var(--text)' },
  link: {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: '7px 13px', borderRadius: '999px', fontSize: '13px', fontWeight: 600,
    color: 'var(--accent-text)', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', textDecoration: 'none',
  },
}
