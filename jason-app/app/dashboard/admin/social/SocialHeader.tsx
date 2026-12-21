'use client'

// En-tête de la page Réseaux sociaux (21/12/2026, refonte avec LinkedIn,
// Jason : « que ce soit vraiment très beau »). Règle des blocs
// (docs/claude/conventions.md, « Trois blocs ») : premier bloc avec le titre en
// Fraunces, les trois comptes et leur rythme, puis les chiffres clés en bande.

import { Plus, ArrowClockwise, X, CheckCircle, WarningCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { PLATFORM_META, NETWORKS, NETWORK_RHYTHM, type Network } from './constants'
import type { SocialAccountRow } from './SocialAdmin'

export interface HeaderFigures {
  next: string | null
  scheduled: number
  engagement30: number
  answered30: string
}

const CONNECT: Record<Network, string> = {
  facebook: '/api/social/connect/meta',
  instagram: '/api/social/connect/meta',
  linkedin: '/api/social/connect/linkedin',
  threads: '/api/social/connect/threads',
}

export default function SocialHeader({ accounts, figures, onDisconnect, busy }: {
  accounts: SocialAccountRow[]
  figures: HeaderFigures
  onDisconnect: (id: string) => void
  busy: boolean
}) {
  const active = accounts.filter(a => a.status === 'active')
  return (
    <section className="jm-block" style={st.block}>
      <InlineStyle css={CSS} />
      <header style={st.head}>
        <div style={{ minWidth: 0, flex: '1 1 380px' }}>
          <h1 style={st.h1}>Réseaux sociaux</h1>
          <p style={st.sub}>
            Ton community manager publie, répond aux commentaires et fait le point chaque dimanche, sur Facebook, Instagram, Threads et LinkedIn.
            Tout ce qui est programmé se modifie ou se supprime avant son départ.
          </p>
        </div>
      </header>

      <div className="soc-nets">
        {NETWORKS.map(net => {
          const meta = PLATFORM_META[net]
          const list = active.filter(a => a.platform === net)
          const account = list[0]
          const exp = account?.token_expires_at ? new Date(account.token_expires_at) : null
          const days = exp ? Math.round((exp.getTime() - Date.now()) / 86_400_000) : null
          const warn = days !== null && days < 10
          return (
            <div key={net} className="soc-net" style={{ ['--net' as string]: meta.color }}>
              <div style={st.netTop}>
                <span style={st.netIcon}><meta.Icon size={20} weight="fill" /></span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={st.netLabel}>{meta.label}</div>
                  <div style={st.netAccount}>{account ? (account.display_name ?? account.external_account_id) : 'Non connecté'}</div>
                </div>
                {account ? (
                  <span style={{ ...st.pill, ...(warn ? st.pillWarn : st.pillOk) }}>
                    {warn ? <WarningCircle size={13} weight="fill" /> : <CheckCircle size={13} weight="fill" />}
                    {warn ? (days! > 0 ? `${days} j` : 'Expiré') : 'Connecté'}
                  </span>
                ) : null}
              </div>
              <p style={st.rhythm}>{NETWORK_RHYTHM[net]}</p>
              <div style={st.netFoot}>
                {days !== null && (
                  <span style={{ fontSize: 12, color: warn ? 'var(--danger-text)' : 'var(--text-3)' }}>
                    Accès valable {days > 0 ? `encore ${days} jour${days > 1 ? 's' : ''}` : 'expiré'}
                  </span>
                )}
                <span style={{ flex: 1 }} />
                <a href={CONNECT[net]} style={account ? st.linkSoft : st.linkStrong}>
                  {account ? <><ArrowClockwise size={12} /> Reconnecter</> : <><Plus size={13} /> Connecter</>}
                </a>
                {list.map(a => (
                  <button key={a.id} type="button" onClick={() => onDisconnect(a.id)} disabled={busy} style={st.x} title={`Déconnecter ${meta.label}`} aria-label={`Déconnecter ${meta.label}`}>
                    <X size={12} />
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div className="jm-strip">
        <div><span style={st.kNum}>{figures.next ?? 'Rien'}</span><span style={st.kLbl}>Prochaine publication</span></div>
        <div><span style={st.kNum}>{figures.scheduled}</span><span style={st.kLbl}>Programmées</span></div>
        <div><span style={st.kNum}>{figures.engagement30}</span><span style={st.kLbl}>J’aime et commentaires, 30 jours</span></div>
        <div><span style={st.kNum}>{figures.answered30}</span><span style={st.kLbl}>Commentaires répondus, 30 jours</span></div>
      </div>
    </section>
  )
}

const CSS = `
.soc-nets{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
@media (max-width:1280px){.soc-nets{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:640px){.soc-nets{grid-template-columns:minmax(0,1fr)}}
.soc-net{position:relative;display:flex;flex-direction:column;gap:10px;padding:16px 16px 14px;border-radius:14px;background:var(--tile-bg);border:1px solid var(--line-soft);overflow:hidden;min-width:0}
.soc-net::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--net)}
`

const st: Record<string, React.CSSProperties> = {
  block: { display: 'flex', flexDirection: 'column', gap: 18 },
  head: { display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between' },
  h1: { margin: 0, fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 30, lineHeight: 1.15, color: 'var(--text)' },
  sub: { margin: '6px 0 0', fontSize: 14, lineHeight: 1.55, color: 'var(--text-2)', maxWidth: 760 },
  netTop: { display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 },
  netIcon: { width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'var(--panel-bg)', color: 'var(--net)', flexShrink: 0, boxShadow: '0 1px 2px rgba(0,0,0,.06)' },
  netLabel: { fontSize: 12, fontWeight: 700, letterSpacing: 0.6, textTransform: 'uppercase', color: 'var(--text-3)' },
  netAccount: { fontSize: 15, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  pill: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 700, padding: '4px 9px', borderRadius: 999, flexShrink: 0 },
  pillOk: { color: 'var(--accent-text)', background: 'var(--accent-bg)' },
  pillWarn: { color: 'var(--danger-text)', background: 'var(--danger-bg)' },
  rhythm: { margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--text-2)' },
  netFoot: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  linkSoft: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 600, color: 'var(--text-3)', textDecoration: 'none' },
  linkStrong: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: 'var(--accent-text)', textDecoration: 'none', padding: '6px 12px', borderRadius: 999, background: 'var(--accent-bg)' },
  x: { display: 'grid', placeItems: 'center', width: 24, height: 24, borderRadius: 8, border: '1px solid var(--line-soft)', background: 'transparent', color: 'var(--text-3)', cursor: 'pointer' },
  kNum: { fontFamily: 'var(--font-fraunces), serif', fontWeight: 500, fontSize: 22, lineHeight: 1.2, color: 'var(--text)' },
  kLbl: { fontSize: 12.5, color: 'var(--text-3)' },
}
