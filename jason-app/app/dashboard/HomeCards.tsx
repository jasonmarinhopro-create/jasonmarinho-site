import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Camera, GraduationCap, UsersThree, Wrench, Broom, Check } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'

// Cartes de l'Accueil (05/12/2026, maquette validée par Jason : « C'est top,
// vas-y intègre tout ») : formations pour démarrer et dernières actualités.
// Ordinateur : rangée de 3 ; téléphone : les cartes défilent de côté.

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


// ─── Blocs à bandeau de l'Accueil (05/12/2026, maquette v3 validée par
// Jason : « C'est parfait ! on retrouve une cohérence ») : formation mise en
// avant, trouver des voyageurs, trouver un pro, compléter son profil. Même
// forme pour tous : titre du bloc, carte avec bandeau en couleur, une phrase,
// un bouton.

function CoverHead({ title, href, link, external }: { title: string; href?: string; link?: string; external?: boolean }) {
  return (
    <div style={st.head}>
      <h2 style={st.title}>{title}</h2>
      {href && link && (external
        ? <a href={href} target="_blank" rel="noopener noreferrer" style={st.link}>{link} <ArrowUpRight size={12} weight="bold" /></a>
        : <Link href={href} prefetch={false} style={st.link}>{link} <ArrowRight size={12} weight="bold" /></Link>)}
    </div>
  )
}

function Cover({ bg, icon, pill, warm }: { bg: string; icon: React.ReactNode; pill: string; warm?: boolean }) {
  return (
    <span style={{ ...st.cover, height: 68, background: bg }}>
      <span style={{ ...st.coverIcon, width: 40, height: 40, background: warm ? 'rgba(0,76,63,.10)' : 'rgba(255,255,255,.08)' }}>{icon}</span>
      <span style={warm ? st.lvWarm : st.lv}>{pill}</span>
    </span>
  )
}

const LEVELS: Record<string, string> = { debutant: 'Niveau débutant', intermediaire: 'Niveau intermédiaire', avance: 'Niveau avancé' }

export type FeaturedFormationData = {
  slug: string; title: string; level: string | null; duration: string | null
  completed: number; total: number | null; inProgress: boolean
}

export function FeaturedFormation({ f }: { f: FeaturedFormationData }) {
  const total = f.total ?? 0
  const pct = total > 0 ? Math.min(100, Math.round((f.completed / total) * 100)) : 0
  const level = f.level ? (LEVELS[f.level.toLowerCase()] ?? `Niveau ${f.level.toLowerCase()}`) : null
  return (
    <section aria-label="Ton prochain pas" style={st.sec}>
      <CoverHead title="Ton prochain pas" href="/dashboard/formations" link="Les autres formations" />
      <div style={{ ...st.fcard, flex: 1 }}>
        <Cover bg="linear-gradient(135deg, #004C3F, #0F6B57)" icon={<GraduationCap size={22} weight="duotone" color="#FFD56B" />} pill={f.inProgress ? 'En cours' : 'À commencer'} />
        <span style={st.fbody}>
          <span style={st.ftitle}>{f.title}</span>
          {(level || f.duration) && (
            <span style={st.tags}>
              {level && <span style={st.tagG}>{level}</span>}
              {f.duration && <span style={st.tagY}>{f.duration}</span>}
            </span>
          )}
          {f.inProgress && total > 0 && (
            <>
              <span style={st.bar}><i style={{ ...st.barIn, width: `${pct}%` }} /></span>
              <span style={st.barTxt}><span>{f.completed} leçon{pl(f.completed)} sur {total}</span><span>{pct} %</span></span>
            </>
          )}
          {!f.inProgress && total > 0 && <span style={st.meta}>{total} leçon{pl(total)}, pas encore commencée</span>}
          <span style={st.spacer} />
          <Link href={`/dashboard/formations/${f.slug}`} prefetch={false} style={st.btn}>
            {f.inProgress ? `Reprendre la leçon ${Math.min(f.completed + 1, total || f.completed + 1)}` : 'Commencer'}
          </Link>
        </span>
      </div>
    </section>
  )
}

const FACE_BG = ['#0F6B57', '#3E8B6E', '#25463C']

function initials(name: string) {
  const w = name.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean)
  return ((w[0]?.[0] ?? '') + (w[1]?.[0] ?? '')).toUpperCase() || '?'
}

export function TravelersCard({ joined, names }: { joined: number; names: string[] }) {
  const shown = names.slice(0, 3)
  const more = joined - shown.length
  return (
    <section aria-label="Trouver des voyageurs" style={st.sec}>
      <CoverHead title="Trouver des voyageurs" href="/dashboard/visibilite/facebook" link={joined > 0 ? 'Mes groupes' : 'Les groupes'} />
      <div style={{ ...st.fcard, flex: 1 }}>
        <Cover bg="linear-gradient(135deg, #0F6B57, #3E8B6E)" icon={<UsersThree size={22} weight="duotone" color="#FFD56B" />}
          pill={joined > 0 ? `${joined} groupe${pl(joined)} rejoint${pl(joined)}` : 'Groupes Facebook'} />
        <span style={st.fbody}>
          <span style={st.ftitle}>{joined > 0 ? 'Publie tes dates libres' : 'Trouve des voyageurs en direct'}</span>
          <span style={st.meta}>Dans les groupes Facebook de voyageurs, sans commission.</span>
          {shown.length > 0 && (
            <span style={st.faces}>
              {shown.map((n, i) => <span key={n + i} title={n} style={{ ...st.face, marginLeft: i ? -7 : 0, background: FACE_BG[i % 3] }}>{initials(n)}</span>)}
              {more > 0 && <span style={{ ...st.face, marginLeft: -7, background: '#7A9B8E' }}>+{more}</span>}
            </span>
          )}
          <span style={st.spacer} />
          <Link href="/dashboard/visibilite/facebook" prefetch={false} style={st.btn}>{joined > 0 ? 'Publier mes dates' : 'Découvrir les groupes'}</Link>
        </span>
      </div>
    </section>
  )
}

const PRO_URL = 'https://jasonmarinho.com/trouver-un-pro?utm_source=app&utm_medium=accueil'

export function ProCard() {
  return (
    <section aria-label="Trouver un pro" style={st.sec}>
      <CoverHead title="Trouver un pro" href={PRO_URL} link="Ouvrir" external />
      <div style={{ ...st.fcard, flex: 1 }}>
        <Cover warm bg="linear-gradient(135deg, #FFE7A3, #FFD56B)" icon={<Wrench size={22} weight="duotone" color="#004C3F" />} pill="Dans ton secteur" />
        <span style={st.fbody}>
          <span style={st.ftitle}>Un pro pour ton logement</span>
          <span style={st.meta}>Décris ton besoin, les pros de ton secteur te répondent.</span>
          <span style={st.jobs}>
            <span style={st.job}><i style={st.jobI}><Broom size={13} weight="bold" /></i>Ménage et linge</span>
            <span style={st.job}><i style={st.jobI}><Camera size={13} weight="bold" /></i>Photo et vidéo</span>
            <span style={st.job}><i style={st.jobI}><Wrench size={13} weight="bold" /></i>Dépannage</span>
          </span>
          <span style={st.spacer} />
          <a href={PRO_URL} target="_blank" rel="noopener noreferrer" style={st.btnO}>Faire une demande</a>
        </span>
      </div>
    </section>
  )
}

export function ProfileCard({ items }: { items: Array<{ label: string; hint: string; done: boolean }> }) {
  const done = items.filter(i => i.done).length
  return (
    <section aria-label="Compléter ton profil" style={st.sec}>
      <CoverHead title="Complète ton profil" href="/dashboard/profil" link={`${done} sur ${items.length}`} />
      <p style={{ ...st.meta, margin: '0 0 10px', fontSize: 13 }}>Ton nom et ton adresse apparaissent sur tes contrats et tes factures.</p>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map(it => (
          <span key={it.label} style={{ ...st.ck, color: it.done ? 'var(--text-3)' : 'var(--text)' }}>
            <i style={it.done ? st.ckOn : st.ckOff}>{it.done && <Check size={11} weight="bold" />}</i>
            <span style={{ flex: 1, minWidth: 0 }}>{it.label}</span>
            {!it.done && <span style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{it.hint}</span>}
          </span>
        ))}
      </span>
      <Link href="/dashboard/profil" prefetch={false} style={{ ...st.btn, marginTop: 14 }}>{done === items.length ? 'Voir mon profil' : 'Compléter mon profil'}</Link>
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
  spacer: { display: 'block', height: 6, flexShrink: 0 },
  lvWarm: { fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: '#004C3F', color: '#FFFFFF' },
  tags: { display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 2 },
  tagG: { fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: 'var(--accent-bg)', color: 'var(--accent-text)' },
  tagY: { fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: 'rgba(255,213,107,.25)', color: 'var(--text)' },
  bar: { display: 'block', height: 6, borderRadius: 9, background: 'var(--line-soft)', overflow: 'hidden', marginTop: 8 },
  barIn: { display: 'block', height: '100%', borderRadius: 9, background: 'var(--accent-text)' },
  barTxt: { display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-3)' },
  btn: { alignSelf: 'flex-start', marginTop: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 15px', borderRadius: 10, background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 700, fontSize: 13, textDecoration: 'none' },
  btnO: { alignSelf: 'flex-start', marginTop: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 10, border: '1px solid var(--accent-border)', color: 'var(--accent-text)', fontWeight: 700, fontSize: 13, textDecoration: 'none' },
  faces: { display: 'flex', alignItems: 'center', marginTop: 4 },
  face: { width: 28, height: 28, borderRadius: '50%', border: '2px solid var(--tile-bg)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#FFFFFF' },
  jobs: { display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 },
  job: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-2)' },
  jobI: { width: 24, height: 24, borderRadius: 7, background: 'rgba(255,213,107,.25)', color: 'var(--text)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontStyle: 'normal' },
  ck: { display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, padding: '9px 12px', borderRadius: 11, background: 'var(--tile-bg)', border: '1px solid var(--line-soft)' },
  ckOn: { flexShrink: 0, width: 20, height: 20, borderRadius: '50%', background: 'var(--accent-text)', color: 'var(--bg)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
  ckOff: { flexShrink: 0, width: 20, height: 20, borderRadius: '50%', border: '1.5px solid var(--border)' },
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
