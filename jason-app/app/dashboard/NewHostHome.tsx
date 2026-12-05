import Link from 'next/link'
import { ArrowRight, House, BookOpen, Bell } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { ProfileCard, NewsCards, type HomeNews } from './HomeCards'

// Accueil d'un nouvel inscrit sans logement ni réservation. Refait le
// 05/12/2026 (Jason, compte d'essai : « on ne voit finalement rien », maquette
// validée « C'est top, vas-y intègre tout ») : le bouton avec le parcours en
// 3 étapes, un exemple lisible (sans flou, cadre en pointillés, étiquette
// « Exemple », jamais présenté comme ses chiffres), puis « Complète ton
// profil » (à la place des 3 formations, Jason le 05/12/2026) et actualités.

const STEPS = [
  { t: 'Ajoute ton logement', d: 'Son nom et son adresse, 2 minutes' },
  { t: 'Connecte ton calendrier', d: 'Le lien de ton calendrier Airbnb ou Booking' },
  { t: 'Ton Accueil se remplit', d: 'Arrivées, ménages, revenus' },
]

export default function NewHostHome({ firstName, profileItems, news, lastSeenNews }: {
  firstName: string
  profileItems: Array<{ label: string; hint: string; done: boolean }>
  news: HomeNews[]
  lastSeenNews: string
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={CSS} />
      <section className="jm-block nh-hero">
        <div style={{ minWidth: 0 }}>
          <span style={s.tag}>{firstName ? `Bienvenue ${firstName}` : 'Bienvenue'}</span>
          <h1 style={s.title}>Ajoute ton logement, <em style={s.em}>on s’occupe du reste</em></h1>
          <p style={s.desc}>Ensuite, le calendrier de ton annonce Airbnb ou Booking remplit ton Accueil tout seul.</p>
          <Link prefetch={false} href="/dashboard/logements?new=1" style={s.cta}>Ajouter mon logement <ArrowRight size={14} weight="bold" /></Link>
        </div>
        <ol style={s.steps} aria-label="Les 3 étapes pour démarrer">
          {STEPS.map((st, i) => (
            <li key={st.t} style={{ ...s.step, ...(i === 0 ? s.stepNow : null) }}>
              <span style={{ ...s.num, ...(i === 0 ? s.numNow : null) }}>{i + 1}</span>
              <span style={{ minWidth: 0 }}>
                <span style={s.stepT}>{st.t}</span>
                <span style={s.stepD}>{st.d}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="jm-block" aria-label="Exemple d'Accueil rempli">
        <div style={s.exHead}>
          <h2 style={s.h2}>Ton Accueil, une fois ton logement ajouté</h2>
          <span style={s.chip}>Exemple</span>
        </div>
        <div className="nh-ex" style={s.ex} aria-hidden="true">
          <div style={s.kp}><span style={s.kpK}>Prochaine arrivée</span><span style={s.kpV}>Ven. 12 déc.</span><span style={s.kpS}>Sophie, 3 nuits</span></div>
          <div style={s.kp}><span style={s.kpK}>Revenus du mois</span><span style={s.kpV}>2 480 €</span><span style={s.kpS}>Airbnb et Booking</span></div>
          <div style={s.kp} className="nh-kp3"><span style={s.kpK}>Mes messageries</span>
            <span style={{ display: 'flex', gap: 6, margin: '3px 0 1px' }}>
              <span style={{ ...s.pill, color: '#E0475B', background: 'rgba(224,71,91,0.10)' }}><House size={17} weight="duotone" /></span>
              <span style={{ ...s.pill, color: '#B7791F', background: 'rgba(217,119,6,0.10)' }}><BookOpen size={17} weight="duotone" /></span>
              <span style={{ ...s.pill, color: 'var(--accent-text)', background: 'var(--accent-bg)' }}><Bell size={17} weight="duotone" /></span>
            </span>
            <span style={s.kpS}>Un clic ouvre la messagerie</span></div>
          <div style={s.rows}>
            {[
              ['#E0475B', 'Arrivée de Sophie, vendredi 16 h', 'Voir'],
              ['#E0A800', 'Contrat à faire signer par Marc', 'Relancer'],
              ['#3E8B6E', 'Ménage samedi 11 h, Studio Vieux-Port', 'Prévenir'],
            ].map(([c, l, a], i) => (
              <div key={l} style={{ ...s.rw, borderTop: i ? '1px solid var(--line-soft)' : 'none' }}>
                <span style={{ ...s.dot, background: c }} />
                <span style={{ minWidth: 0, flex: 1 }}>{l}</span>
                <span style={s.rwA}>{a}</span>
              </div>
            ))}
          </div>
        </div>
        <p style={s.exFoot}>Données d’exemple : rien n’est à toi tant que ton logement n’est pas ajouté.</p>
      </section>

      <div className={`nh-cards${news.length > 0 ? ' nh-two' : ''}`}>
        <div className="jm-block">
          <ProfileCard items={profileItems} />
        </div>
        {news.length > 0 && (
          <div className="jm-block">
            <NewsCards news={news} lastSeen={lastSeenNews} />
          </div>
        )}
      </div>
    </div>
  )
}

// Ordinateur : bouton à gauche, étapes à droite ; formations et actualités
// côte à côte (une seule colonne pleine largeur si l'une manque).
const CSS = `
.nh-hero { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; align-items: center; }
@media (min-width: 900px) { .nh-hero { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 28px; } }
.nh-cards { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 1100px) { .nh-two { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); } }
.nh-ex { grid-template-columns: repeat(3, minmax(0, 1fr)); }
@media (max-width: 640px) { .nh-ex { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } .nh-kp3 { display: none !important; } }
`

const s: Record<string, React.CSSProperties> = {
  tag: { fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--accent-text)' },
  title: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(26px, 3.2vw, 36px)', lineHeight: 1.12, margin: '8px 0 10px', color: 'var(--text)', textWrap: 'balance' as never },
  em: { color: 'var(--accent-text)', fontStyle: 'italic' },
  desc: { fontSize: 15, color: 'var(--text-2)', lineHeight: 1.6, margin: '0 0 18px', maxWidth: 560 },
  cta: { display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 20px', borderRadius: 12, background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 700, fontSize: 14.5, textDecoration: 'none' },
  steps: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 },
  step: { display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', borderRadius: 14, background: 'var(--tile-bg)', border: '1px solid var(--line-soft)' },
  stepNow: { background: 'var(--accent-bg)', border: '1px solid var(--accent-border)' },
  num: { flexShrink: 0, width: 26, height: 26, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12.5, fontWeight: 700, color: 'var(--text-3)', background: 'var(--panel-bg)', border: '1.5px solid var(--border)' },
  numNow: { background: 'var(--accent-text)', border: '1.5px solid var(--accent-text)', color: 'var(--bg)' },
  stepT: { display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--text)' },
  stepD: { display: 'block', fontSize: 12.5, color: 'var(--text-3)', marginTop: 1 },
  exHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 },
  h2: { margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' },
  chip: { flexShrink: 0, fontSize: 11.5, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: 'rgba(255,213,107,.28)', border: '1px solid rgba(224,168,0,.45)', color: 'var(--text)' },
  ex: { display: 'grid', gap: 10, padding: 12, borderRadius: 14, border: '1.5px dashed var(--border)', userSelect: 'none', pointerEvents: 'none' },
  kp: { display: 'flex', flexDirection: 'column', gap: 2, padding: '12px 14px', borderRadius: 12, background: 'var(--tile-bg)', border: '1px solid var(--line-soft)', minWidth: 0 },
  pill: { width: 32, height: 32, borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
  kpK: { fontSize: 12, color: 'var(--text-3)' },
  kpV: { fontFamily: 'var(--font-fraunces), serif', fontSize: 21, color: 'var(--text)' },
  kpS: { fontSize: 12, color: 'var(--text-2)' },
  rows: { gridColumn: '1 / -1', borderRadius: 12, background: 'var(--tile-bg)', border: '1px solid var(--line-soft)' },
  rw: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', fontSize: 13.5, color: 'var(--text)' },
  dot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  rwA: { fontSize: 12.5, fontWeight: 700, color: 'var(--accent-text)', flexShrink: 0 },
  exFoot: { fontSize: 12.5, color: 'var(--text-3)', margin: '10px 0 0' },
}
