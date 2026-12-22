'use client'

// Page d'un réseau dans Admin > Réseaux sociaux (22/12/2026) : on y arrive en
// cliquant sur sa carte de l'accueil. En-tête (objectif, rythme, comptes,
// reconnecter), puis les onglets du réseau seul : statistiques, publications,
// commentaires, consignes. Pinterest a ses propres onglets (épingles, consignes).

import { ArrowLeft, ArrowClockwise, Plus, X, ChartBar, Rows, ChatsCircle, ListChecks, PushPin, CheckCircle, WarningCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import type { PinRow } from '@/lib/social/cm-docs'
import { PLATFORM_META, SPACES, type Space } from './constants'
import { SpaceIcons, MiniMd, parisDay, type VisitRow } from './SocialHome'
import type { SocialAccountRow } from './SocialAdmin'

export type SpaceTab = 'stats' | 'publications' | 'comments' | 'consignes' | 'epingles'

export function spaceTabs(space: Space): Array<[SpaceTab, string, typeof ChartBar]> {
  if (space === 'pinterest') return [['epingles', 'Épingles', PushPin], ['consignes', 'Consignes', ListChecks]]
  return [['stats', 'Statistiques', ChartBar], ['publications', 'Publications', Rows], ['comments', 'Commentaires', ChatsCircle], ['consignes', 'Consignes', ListChecks]]
}

export function SpaceHeader({ space, accounts, tab, onTab, onBack, onDisconnect, busy, waiting }: {
  space: Space
  accounts: SocialAccountRow[]
  tab: SpaceTab
  onTab: (t: SpaceTab) => void
  onBack: () => void
  onDisconnect: (id: string) => void
  busy: boolean
  waiting: number
}) {
  const cfg = SPACES[space]
  const accs = accounts.filter(a => a.status === 'active' && (cfg.networks as string[]).includes(a.platform))
  const now = Date.now()
  return (
    <section className="jm-block sp-head">
      <InlineStyle css={CSS} />
      <button type="button" onClick={onBack} className="sp-back"><ArrowLeft size={14} /> Réseaux sociaux</button>
      <div className="sp-top">
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', minWidth: 0, flex: '1 1 420px' }}>
          <SpaceIcons space={space} size={44} />
          <div style={{ minWidth: 0 }}>
            <h1 style={st.h1}>{cfg.label}</h1>
            <p style={st.sub}>{cfg.objective} {cfg.rhythm}.</p>
          </div>
        </div>
        <div className="sp-accs">
          {space === 'pinterest' ? (
            <span className="sh-pill ok"><CheckCircle size={13} weight="fill" style={{ marginRight: 5 }} />Flux RSS branché au tableau « Location courte durée : conseils d’hôte »</span>
          ) : <>
            {cfg.networks.map(n => {
              const a = accs.find(x => x.platform === n)
              const days = a?.token_expires_at ? Math.floor((new Date(a.token_expires_at).getTime() - now) / 86_400_000) : null
              const warn = !a || (days !== null && days < 10)
              return (
                <span key={n} className={`sh-pill ${!a ? 'off' : warn ? 'warn' : 'ok'}`} title={days !== null ? `Accès valable encore ${days} jours` : undefined}>
                  {warn ? <WarningCircle size={13} weight="fill" style={{ marginRight: 5 }} /> : <CheckCircle size={13} weight="fill" style={{ marginRight: 5 }} />}
                  {a ? (a.display_name ?? PLATFORM_META[n].label) : `${PLATFORM_META[n].label} non connecté`}
                  {a && days !== null && days < 10 ? ` · ${days < 0 ? 'expiré' : `${days} j`}` : ''}
                  {a && <button type="button" onClick={() => onDisconnect(a.id)} disabled={busy} className="sp-x" aria-label={`Déconnecter ${PLATFORM_META[n].label}`} title="Déconnecter"><X size={11} /></button>}
                </span>
              )
            })}
            {cfg.connect && (
              <a href={cfg.connect} className="sp-btn">{accs.length ? <><ArrowClockwise size={13} /> Reconnecter</> : <><Plus size={13} /> Connecter</>}</a>
            )}
          </>}
        </div>
      </div>
      <div className="soc-tabs" role="tablist" style={{ alignSelf: 'flex-start' }}>
        {spaceTabs(space).map(([key, label, Icon]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => onTab(key)} className={`soc-tab${tab === key ? ' on' : ''}`}>
            <Icon size={16} weight={tab === key ? 'fill' : 'regular'} /> <span>{label}</span>
            {key === 'comments' && waiting > 0 && <span className="soc-badge">{waiting}</span>}
          </button>
        ))}
      </div>
    </section>
  )
}

export function SpaceConsignes({ space, learnings }: { space: Space; learnings: string | null }) {
  const cfg = SPACES[space]
  return (
    <div className="jm-cols2">
      <section className="jm-block" style={st.col}>
        <h2 style={st.title}>Ce que fait le pilote automatique</h2>
        <ul className="sh-ul">{cfg.consignes.map((c, i) => <li key={i}>{c}</li>)}</ul>
        <p style={st.note}>Consignes complètes du community manager : data/social/CONSIGNES.md.</p>
      </section>
      <section className="jm-block" style={st.col}>
        <h2 style={st.title}>Règles du moment</h2>
        {learnings ? <div style={{ maxHeight: 420, overflowY: 'auto', paddingRight: 4 }}><MiniMd text={learnings} /></div> : <p style={st.note}>Indisponible pour l’instant.</p>}
      </section>
    </div>
  )
}

export function PinterestSpace({ pins, visits }: { pins: PinRow[]; visits: VisitRow[] }) {
  const today = parisDay(new Date())
  const out = pins.filter(p => p.day <= today && !p.projected).reverse()
  const next = pins.filter(p => !out.includes(p))
  const byPin = new Map<string, number>()
  for (const v of visits) if (v.source === 'pinterest') byPin.set(v.campaign, (byPin.get(v.campaign) ?? 0) + 1)
  const total = [...byPin.values()].reduce((a, b) => a + b, 0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <section className="jm-block">
        <div className="jm-strip">
          <div><span style={st.kNum}>{out.length}</span><span style={st.kLbl}>Épingles diffusées</span></div>
          <div><span style={st.kNum}>{next.length}</span><span style={st.kLbl}>À venir, une par jour ouvré</span></div>
          <div><span style={st.kNum}>{total}</span><span style={st.kLbl}>Visites du site, 30 jours</span></div>
          <div><span style={{ ...st.kNum, fontSize: 15 }}>Pinterest Analytics</span><span style={st.kLbl}>Vues et enregistrements</span></div>
        </div>
      </section>
      <div className="jm-cols2">
        <section className="jm-block" style={st.col}>
          <h2 style={st.title}>Déjà diffusées</h2>
          {out.length === 0 ? <p style={st.note}>Aucune pour l’instant.</p> : <div className="sp-pins">{out.map(p => <Pin key={p.slug} p={p} visits={byPin.get(p.slug) ?? 0} />)}</div>}
        </section>
        <section className="jm-block" style={st.col}>
          <h2 style={st.title}>Les prochaines</h2>
          {next.length === 0 ? <p style={st.note}>Plus rien dans la liste : les nouveaux articles du blog seront épinglés au fil de l’eau.</p> : <>
            <p style={st.note}>Dates prévues, une par jour ouvré. Un nouvel article du blog passe devant et décale la suite d’un jour.</p>
            <div className="sp-pins">{next.slice(0, 10).map(p => <Pin key={p.slug} p={p} />)}</div>
            {next.length > 10 && <p style={st.note}>Et {next.length - 10} autres ensuite.</p>}
          </>}
        </section>
      </div>
    </div>
  )
}

function Pin({ p, visits }: { p: PinRow; visits?: number }) {
  return (
    <div className="sp-pin">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://guidhote.fr/img/pinterest/${p.slug}.jpg`} alt="" />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)' }}>{p.accroche}</div>
        <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{p.sous}</div>
        <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 4 }}>{new Date(`${p.day}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}{visits !== undefined ? ` · ${visits} visite${visits > 1 ? 's' : ''}` : ''}</div>
      </div>
    </div>
  )
}

const CSS = `
.sp-head{display:flex;flex-direction:column;gap:14px}
.sp-back{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--text-3);align-self:flex-start}
.sp-back:hover{color:var(--accent-text)}
.sp-top{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center}
.sp-accs{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.sp-x{all:unset;cursor:pointer;margin-left:6px;display:inline-grid;place-items:center;opacity:.6}
.sp-x:hover{opacity:1}
.sp-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;font-size:12.5px;font-weight:600;background:var(--tile-bg);color:var(--text);text-decoration:none}
.sp-btn:hover{color:var(--accent-text)}
.sp-pins{display:flex;flex-direction:column;gap:10px}
.sp-pin{display:flex;gap:12px;align-items:center;padding:8px;border-radius:12px;background:var(--tile-bg)}
.sp-pin img{width:54px;height:81px;border-radius:8px;object-fit:cover;flex-shrink:0}
.sp-head .sh-pill,.sp-accs .sh-pill{display:inline-flex;align-items:center;font-size:12px;font-weight:600;padding:5px 11px;border-radius:999px;white-space:nowrap}
.sh-pill.ok{background:var(--accent-bg);color:var(--accent-text)}
.sh-pill.warn{background:rgba(242,190,61,.2);color:#8A5A00}
.sh-pill.off{background:var(--tile-bg);color:var(--text-3)}
.sh-ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
.sh-ul li{position:relative;padding-left:16px;font-size:13.5px;line-height:1.45;color:var(--text)}
.sh-ul li::before{content:"";position:absolute;left:0;top:7px;width:7px;height:7px;border-radius:2px;background:#F2BE3D}
`

const st: Record<string, React.CSSProperties> = {
  h1: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 28, lineHeight: 1.15, color: 'var(--text)' },
  sub: { margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.5 },
  col: { display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 },
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)' },
  note: { margin: 0, fontSize: 12.5, color: 'var(--text-3)', lineHeight: 1.5 },
  kNum: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 24, lineHeight: 1.2, color: 'var(--text)' },
  kLbl: { fontSize: 12.5, color: 'var(--text-3)' },
}
