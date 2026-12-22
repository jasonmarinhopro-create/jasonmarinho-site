'use client'

// Onglet « Commentaires » d'un réseau (24/10/2026, refait le 22/12/2026 à la
// demande de Jason : « je ne comprends pas pourquoi certains sont ignorés,
// d'autres répondus »). Chaque commentaire se lit comme une conversation : le
// commentaire, puis ma réponse, ou la raison pour laquelle je n'ai pas répondu.
// Circuit : lib/social/comments.ts et scripts/social/commentaires.mjs.

import { useState } from 'react'
import { ArrowsClockwise, PencilSimpleLine, PaperPlaneTilt, CheckCircle, Clock, Prohibit, WarningCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { PLATFORM_META, type Network } from './constants'
import type { SocialCommentRow } from './SocialHome'

type Filter = 'tous' | 'attente' | 'envoye' | 'ignore' | 'echec'

const STATE: Record<SocialCommentRow['reply_status'], { label: string; cls: string; Icon: typeof Clock; help: string }> = {
  nouveau: { label: 'En attente', cls: 'wait', Icon: Clock, help: 'Je réponds au prochain passage, à 11 h 37.' },
  a_envoyer: { label: 'Réponse prête', cls: 'wait', Icon: PaperPlaneTilt, help: 'Ma réponse part dans les minutes qui viennent.' },
  envoye: { label: 'Répondu', cls: 'ok', Icon: CheckCircle, help: '' },
  ignore: { label: 'Sans réponse', cls: 'off', Icon: Prohibit, help: '' },
  echec: { label: 'Échec', cls: 'err', Icon: WarningCircle, help: '' },
}

const FILTERS: Array<[Filter, string, (c: SocialCommentRow) => boolean]> = [
  ['tous', 'Tous', () => true],
  ['envoye', 'Répondus', c => c.reply_status === 'envoye'],
  ['attente', 'En attente', c => c.reply_status === 'nouveau' || c.reply_status === 'a_envoyer'],
  ['ignore', 'Sans réponse', c => c.reply_status === 'ignore'],
  ['echec', 'Échecs', c => c.reply_status === 'echec'],
]

/** Pourquoi je n'ai pas répondu : la raison notée par la routine, sinon les cas prévus par la consigne. */
export function ignoreReason(c: Pick<SocialCommentRow, 'reply_error'>): string {
  return c.reply_error?.trim() || 'Pas besoin de réponse : spam, emoji seul, message d’un concurrent ou échange entre deux personnes.'
}

const fmtParis = (iso: string) => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function SocialComments({ comments, net }: { comments: SocialCommentRow[]; net: Network[] }) {
  const [filter, setFilter] = useState<Filter>('tous')
  const onNet = comments.filter(c => (net as string[]).includes(c.platform))
  const shown = onNet.filter(FILTERS.find(f => f[0] === filter)![2])
  const answered = onNet.filter(c => c.reply_status === 'envoye').length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={CSS} />
      <section className="jm-block cm-how">
        <div style={{ minWidth: 0, flex: '1 1 260px' }}>
          <h2 style={st.title}>Commentaires</h2>
          <p style={st.lead}>{onNet.length ? `${answered} répondu${answered > 1 ? 's' : ''} sur ${onNet.length} reçu${onNet.length > 1 ? 's' : ''}.` : 'Aucun commentaire pour l’instant.'} Je réponds à tout ce qui appelle une réponse, en public, au nom du compte.</p>
        </div>
        <ol className="cm-steps">
          {[[ArrowsClockwise, 'Relevés', 'deux fois par jour'], [PencilSimpleLine, 'Réponse écrite', 'à 11 h 37'], [PaperPlaneTilt, 'Publiée', 'dans la foulée']].map(([Icon, t, d], i) => {
            const I = Icon as typeof Clock
            return <li key={i}><span className="cm-dot"><I size={16} /></span><span><b>{t as string}</b><small>{d as string}</small></span></li>
          })}
        </ol>
      </section>

      <section className="jm-block" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="cm-filters" role="group" aria-label="Filtrer">
          {FILTERS.map(([key, label, f]) => {
            const n = onNet.filter(f).length
            return (
              <button key={key} type="button" onClick={() => setFilter(key)} className={`cm-f${filter === key ? ' on' : ''}`} aria-pressed={filter === key}>
                {label}<span className="cm-n">{n}</span>
              </button>
            )
          })}
        </div>

        {shown.length === 0 ? (
          <p style={st.empty}>{onNet.length === 0 ? 'Ils apparaîtront ici dès que les gens réagiront aux publications.' : 'Rien dans cette catégorie.'}</p>
        ) : (
          <div className="cm-list">
            {shown.map(c => {
              const meta = PLATFORM_META[c.platform]
              const s = STATE[c.reply_status]
              return (
                <article key={c.id} className="cm-conv">
                  <div className="cm-meta">
                    <span className="cm-net" style={{ background: meta?.color }}>{meta && <meta.Icon size={13} weight="fill" />}</span>
                    <span>{meta?.label} · {fmtParis(c.created_at)}</span>
                    <span className={`cm-state ${s.cls}`}><s.Icon size={12} weight="fill" /> {s.label}</span>
                  </div>
                  <p className="cm-bubble">{c.text}</p>
                  {c.reply_status === 'envoye' || (c.reply_text && c.reply_status !== 'ignore') ? (
                    <div className="cm-answer">
                      <span className="cm-who">Ma réponse{c.replied_at ? ` · ${fmtParis(c.replied_at)}` : ''}</span>
                      <p>{c.reply_text}</p>
                    </div>
                  ) : null}
                  {c.reply_status === 'ignore' && <p className="cm-note">{ignoreReason(c)}</p>}
                  {c.reply_status === 'echec' && <p className="cm-note err">La réponse n’a pas pu partir : {c.reply_error ?? 'erreur inconnue'}.</p>}
                  {s.help && <p className="cm-note">{s.help}</p>}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

const CSS = `
.cm-how{display:flex;gap:20px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.cm-steps{list-style:none;margin:0;padding:0;display:flex;gap:8px;flex-wrap:wrap}
.cm-steps li{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:var(--tile-bg)}
.cm-steps b{display:block;font-size:13px;color:var(--text)}
.cm-steps small{font-size:12px;color:var(--text-3)}
.cm-dot{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--accent-bg);color:var(--accent-text);flex-shrink:0}
.cm-filters{display:flex;gap:6px;flex-wrap:wrap}
.cm-f{display:inline-flex;gap:8px;align-items:center;padding:7px 12px;border-radius:999px;border:1px solid var(--line-soft);background:transparent;color:var(--text-2);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
.cm-f.on{border-color:var(--accent-text);background:var(--accent-text);color:var(--panel-bg)}
.cm-n{min-width:20px;padding:1px 6px;border-radius:999px;background:var(--tile-bg);color:var(--text-2);font-size:11px;text-align:center}
.cm-f.on .cm-n{background:rgba(255,255,255,.22);color:inherit}
.cm-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (max-width:980px){.cm-list{grid-template-columns:minmax(0,1fr)}}
.cm-conv{display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;background:var(--tile-bg);min-width:0}
.cm-meta{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-3);flex-wrap:wrap}
.cm-net{width:22px;height:22px;border-radius:7px;display:grid;place-items:center;color:#fff;flex-shrink:0}
.cm-state{margin-left:auto;display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;padding:4px 9px;border-radius:999px}
.cm-state.ok{background:var(--accent-bg);color:var(--accent-text)}
.cm-state.wait{background:rgba(242,190,61,.2);color:var(--ton-ambre-fonce)}
.cm-state.off{background:var(--panel-bg);color:var(--text-3)}
.cm-state.err{background:var(--danger-bg);color:var(--danger-text)}
.cm-bubble{margin:0;align-self:flex-start;max-width:92%;background:var(--panel-bg);border-radius:4px 16px 16px 16px;padding:10px 14px;font-size:14px;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
.cm-answer{align-self:flex-end;max-width:92%;background:var(--accent-bg);border-radius:16px 4px 16px 16px;padding:10px 14px}
.cm-answer p{margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--text);overflow-wrap:anywhere}
.cm-who{font-size:11.5px;font-weight:700;color:var(--accent-text)}
.cm-note{margin:0;font-size:12.5px;color:var(--text-3);line-height:1.45}
.cm-note.err{color:var(--danger-text)}
`

const st: Record<string, React.CSSProperties> = {
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)' },
  lead: { margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.5 },
  empty: { margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55 },
}
