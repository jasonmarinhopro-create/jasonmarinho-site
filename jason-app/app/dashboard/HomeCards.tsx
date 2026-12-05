import Link from 'next/link'
import { ArrowRight, Tag, Camera, ShieldCheck } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'

// Cartes de l'Accueil (05/12/2026, maquette validée par Jason : « C'est top,
// vas-y intègre tout ») : formations pour démarrer et dernières actualités.
// Ordinateur : rangée de 3 ; téléphone : les cartes défilent de côté.

export type HomeFormation = { slug: string; title: string; duration: string | null; lessons_count: number | null }
export type HomeNews = { id: string; title: string; category: string | null; published_at: string | null; created_at: string | null }

// Mêmes libellés et couleurs que la page Actualités (ActualitesView)
const CATS: Record<string, { label: string; color: string; bg: string }> = {
  reglementation:        { label: 'Réglementation',    color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  fiscalite:             { label: 'Fiscalité',         color: '#8A5A12', bg: 'rgba(255,213,107,0.20)' },
  juridique:             { label: 'Juridique',         color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  plateformes:           { label: 'Plateformes OTA',   color: '#C2344A', bg: 'rgba(224,71,91,0.10)' },
  marche:                { label: 'Marché',            color: '#B83A7C', bg: 'rgba(244,114,182,0.14)' },
  outils:                { label: 'Outils & Tech',     color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  gites:                 { label: 'Gîtes & Meublés',   color: '#8A5A12', bg: 'rgba(255,213,107,0.20)' },
  'chambres-hotes':      { label: "Chambres d'hôtes",  color: '#B83A7C', bg: 'rgba(244,114,182,0.14)' },
  conciergerie:          { label: 'Conciergeries',     color: '#6E5446', bg: 'rgba(139,109,94,0.14)' },
  'reservation-directe': { label: 'Réserv. directe',   color: 'var(--accent-text)', bg: 'var(--accent-bg)' },
  communes:              { label: 'Communes & Villes', color: '#6E5446', bg: 'rgba(139,109,94,0.14)' },
  driing:                { label: 'Driing',            color: '#8A5A12', bg: 'rgba(255,213,107,0.20)' },
  entreprise:            { label: 'Ton entreprise',    color: '#8A5A12', bg: 'rgba(255,213,107,0.20)' },
}
const CAT_DEFAULT = { label: 'Général', color: '#6E5446', bg: 'rgba(139,109,94,0.14)' }

const COVERS = [
  { bg: 'linear-gradient(135deg, #004C3F, #0F6B57)', Icon: Tag },
  { bg: 'linear-gradient(135deg, #0F6B57, #3E8B6E)', Icon: Camera },
  { bg: 'linear-gradient(135deg, #25463C, #004C3F)', Icon: ShieldCheck },
]

const pl = (n: number) => (n > 1 ? 's' : '')

function shortDate(iso: string | null): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })
}

function SectionHead({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div style={st.head}>
      <h2 style={st.title}>{title}</h2>
      <Link href={href} prefetch={false} style={st.link}>{link} <ArrowRight size={12} weight="bold" /></Link>
    </div>
  )
}

export function FormationCards({ formations, total, tags }: { formations: HomeFormation[]; total: number; tags?: string[] }) {
  if (formations.length === 0) return null
  return (
    <section aria-label="Formations pour bien démarrer" style={st.sec}>
      <InlineStyle css={CSS} />
      <SectionHead title="Pour bien démarrer" href="/dashboard/formations" link={`Les ${total} formations`} />
      <div className="hc-row">
        {formations.map((f, i) => {
          const cover = COVERS[i % COVERS.length]
          const Icon = cover.Icon
          const meta = [f.lessons_count ? `${f.lessons_count} leçon${pl(f.lessons_count)}` : null, f.duration].filter(Boolean).join(' · ')
          return (
            <Link key={f.slug} href={`/dashboard/formations/${f.slug}`} prefetch={false} className="hc-card" style={st.fcard}>
              <span style={{ ...st.cover, background: cover.bg }}>
                <span style={st.coverIcon}><Icon size={26} weight="duotone" color="#FFD56B" /></span>
                {tags?.[i] && <span style={st.lv}>{tags[i]}</span>}
              </span>
              <span style={st.fbody}>
                <span style={st.ftitle}>{f.title}</span>
                {meta && <span style={st.meta}>{meta}</span>}
                <span style={st.go}>Commencer <ArrowRight size={12} weight="bold" /></span>
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export function NewsCards({ news, lastSeen }: { news: HomeNews[]; lastSeen: string }) {
  if (news.length === 0) return null
  return (
    <section aria-label="Actualités" style={st.sec}>
      <InlineStyle css={CSS} />
      <SectionHead title="Actualités" href="/dashboard/actualites" link="Tout voir" />
      <div className="hc-row">
        {news.map(n => {
          const cat = CATS[n.category ?? ''] ?? CAT_DEFAULT
          const date = n.published_at ?? n.created_at
          const fresh = (date ?? '') > lastSeen
          return (
            <Link key={n.id} href={`/dashboard/actualites#actu-${n.id}`} prefetch={false} className="hc-card"
              style={{ ...st.ncard, border: fresh ? '1px solid var(--accent-border)' : '1px solid var(--line-soft)' }}>
              <span className="hc-cat" style={{ ...st.cat, color: cat.color, background: cat.bg }}>{cat.label}</span>
              <span style={st.ntitle}>{n.title}</span>
              <span style={st.ndate}>{shortDate(date)}{fresh ? ' · Nouveau' : ''}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

const CSS = `
.hc-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; flex: 1; }
.hc-card { transition: transform .15s ease, box-shadow .15s ease; }
@media (hover: hover) { .hc-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0, 0, 0, .08); } }
@media (max-width: 768px) {
  .hc-row { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; margin: 0 -16px; padding: 0 16px 4px; scroll-padding: 0 16px; scrollbar-width: none; }
  .hc-row::-webkit-scrollbar { display: none; }
  .hc-row .hc-card { flex: 0 0 72%; scroll-snap-align: start; }
}
[data-theme="dark"] .hc-cat, [data-theme="amoled"] .hc-cat { color: var(--text) !important; }
@media (prefers-reduced-motion: reduce) { .hc-card { transition: none; } }
`

const st: Record<string, React.CSSProperties> = {
  // Hauteur du bloc voisin (05/12/2026, Jason : « la même taille sur les blocs ») : les cartes s'étirent
  sec: { height: '100%', display: 'flex', flexDirection: 'column' },
  head: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginBottom: 12 },
  title: { margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' },
  link: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none', whiteSpace: 'nowrap' },
  fcard: { display: 'flex', flexDirection: 'column', border: '1px solid var(--line-soft)', borderRadius: 14, overflow: 'hidden', background: 'var(--tile-bg)', textDecoration: 'none', color: 'inherit', minWidth: 0 },
  cover: { position: 'relative', height: 84, display: 'flex', alignItems: 'flex-end', padding: '10px 12px' },
  coverIcon: { position: 'absolute', right: 12, top: 12, width: 46, height: 46, borderRadius: '50%', background: 'rgba(255,255,255,.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  lv: { fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: 'rgba(255,255,255,.92)', color: '#004C3F' },
  fbody: { display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 14px 14px', flex: 1 },
  ftitle: { fontSize: 14, fontWeight: 700, lineHeight: 1.3, color: 'var(--text)' },
  meta: { fontSize: 12, color: 'var(--text-3)' },
  go: { display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 'auto', paddingTop: 8, fontSize: 12.5, fontWeight: 700, color: 'var(--accent-text)' },
  ncard: { display: 'flex', flexDirection: 'column', gap: 8, padding: 14, borderRadius: 14, background: 'var(--tile-bg)', textDecoration: 'none', color: 'inherit', minWidth: 0 },
  cat: { alignSelf: 'flex-start', fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99 },
  ntitle: { fontSize: 13.5, fontWeight: 700, lineHeight: 1.35, color: 'var(--text)', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  ndate: { fontSize: 12, color: 'var(--text-3)', marginTop: 'auto' },
}
