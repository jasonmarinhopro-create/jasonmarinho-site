'use client'

// Onglet « Commentaires » (24/10/2026, refait le 21/12/2026 avec LinkedIn) :
// les commentaires laissés sous les publications Facebook, Instagram et
// LinkedIn, et la réponse publique écrite par le community manager.
// Circuit : lib/social/comments.ts et scripts/social/commentaires.mjs.

import { useState } from 'react'
import { ArrowBendDownRight, Clock, ArrowsClockwise, PencilSimpleLine, PaperPlaneTilt, ChatsCircle } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { PLATFORM_META, type Network } from './constants'
import type { SocialCommentRow } from './SocialAutopilot'

type Filter = 'tous' | 'attente' | 'envoye' | 'ignore' | 'echec'

const REPLY_LABEL: Record<SocialCommentRow['reply_status'], [string, string, string]> = {
  nouveau: ['À traiter', 'var(--text-2)', 'var(--tile-bg)'],
  a_envoyer: ['Réponse prête', '#8A5A12', 'rgba(242,190,61,.2)'],
  envoye: ['Répondu', 'var(--accent-text)', 'var(--accent-bg)'],
  ignore: ['Ignoré', 'var(--text-muted)', 'var(--tile-bg)'],
  echec: ['Échec', 'var(--danger-text)', 'var(--danger-bg)'],
}

const FILTERS: Array<[Filter, string, (c: SocialCommentRow) => boolean]> = [
  ['tous', 'Tous', () => true],
  ['attente', 'En cours', c => c.reply_status === 'nouveau' || c.reply_status === 'a_envoyer'],
  ['envoye', 'Répondus', c => c.reply_status === 'envoye'],
  ['ignore', 'Ignorés', c => c.reply_status === 'ignore'],
  ['echec', 'Échecs', c => c.reply_status === 'echec'],
]

const fmtParis = (iso: string) => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function SocialComments({ comments, net }: { comments: SocialCommentRow[]; net: Network | 'tous' }) {
  const [filter, setFilter] = useState<Filter>('tous')
  const onNet = comments.filter(c => net === 'tous' || c.platform === net)
  const shown = onNet.filter(FILTERS.find(f => f[0] === filter)![2])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={CSS} />
      <section className="jm-block" style={{ padding: 0, overflow: 'hidden' }}>
        <ol className="cm-steps">
          {[
            [ArrowsClockwise, 'Relevés', 'deux fois par jour, sous les posts des trois dernières semaines, sur les trois réseaux'],
            [PencilSimpleLine, 'Réponse écrite', 'par le community manager à son passage de 11 h 37, avec les règles de la marque'],
            [PaperPlaneTilt, 'Publiée', 'en public sous le commentaire, au nom de la page, dans la foulée'],
          ].map(([Icon, title, desc], i) => {
            const I = Icon as typeof ChatsCircle
            return (
              <li key={i} className="cm-step">
                <span className="cm-num">{i + 1}</span>
                <I size={18} style={{ color: 'var(--accent-text)', flexShrink: 0 }} />
                <span style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--text-2)' }}><strong style={{ color: 'var(--text)' }}>{title as string}</strong> {desc as string}</span>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="jm-block" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={st.title}><ChatsCircle size={17} /> Commentaires{net !== 'tous' ? ` ${PLATFORM_META[net].label}` : ''}</h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {FILTERS.map(([key, label, f]) => {
              const n = onNet.filter(f).length
              return (
                <button key={key} type="button" onClick={() => setFilter(key)} className={`cm-f${filter === key ? ' on' : ''}`} aria-pressed={filter === key}>
                  {label} <span style={{ opacity: .65 }}>{n}</span>
                </button>
              )
            })}
          </div>
        </div>

        {shown.length === 0 ? (
          <p style={st.empty}>
            {onNet.length === 0
              ? 'Aucun commentaire pour l’instant. Ils apparaîtront ici dès que les gens réagiront aux publications.'
              : 'Rien dans cette catégorie.'}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {shown.map(c => {
              const meta = PLATFORM_META[c.platform]
              const [label, color, bg] = REPLY_LABEL[c.reply_status]
              return (
                <article key={c.id} className="cm-row" style={{ ['--net' as string]: meta?.color }}>
                  <span className="cm-ic">{meta && <meta.Icon size={16} weight="fill" />}</span>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <p style={{ margin: 0, fontSize: 14, flex: 1, minWidth: 0, lineHeight: 1.5, color: 'var(--text)', overflowWrap: 'anywhere' }}>{c.text}</p>
                      <span style={{ ...st.chip, color, background: bg }}>{label}</span>
                    </div>
                    {c.reply_text && (
                      <div className="cm-reply">
                        <ArrowBendDownRight size={14} style={{ flexShrink: 0, marginTop: 3, color: 'var(--accent-text)' }} /> <span>{c.reply_text}</span>
                      </div>
                    )}
                    {c.reply_status === 'echec' && c.reply_error && <span style={{ fontSize: 12, color: 'var(--danger-text)' }}>{c.reply_error}</span>}
                    <span style={{ fontSize: 11.5, color: 'var(--text-3)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={11} /> {fmtParis(c.created_at)}{c.replied_at ? ` · répondu ${fmtParis(c.replied_at)}` : ''}
                    </span>
                  </div>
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
.cm-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.cm-step{display:flex;align-items:center;gap:10px;padding:16px 18px;border-left:1px solid var(--line-soft)}
.cm-step:first-child{border-left:0}
.cm-num{width:22px;height:22px;border-radius:50%;background:var(--accent-bg);color:var(--accent-text);font-size:12px;font-weight:700;display:grid;place-items:center;flex-shrink:0}
@media (max-width:860px){.cm-steps{grid-template-columns:minmax(0,1fr)}.cm-step{border-left:0;border-top:1px solid var(--line-soft)}.cm-step:first-child{border-top:0}}
.cm-f{display:inline-flex;gap:6px;align-items:center;padding:6px 12px;border-radius:999px;border:1px solid var(--line-soft);background:transparent;color:var(--text-2);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
.cm-f.on{border-color:var(--accent-text);background:var(--accent-bg);color:var(--accent-text)}
.cm-row{display:flex;gap:12px;padding:14px 0;border-top:1px solid var(--line-soft);min-width:0}
.cm-row:first-child{border-top:0;padding-top:2px}
.cm-ic{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:var(--tile-bg);color:var(--net);flex-shrink:0}
.cm-reply{display:flex;gap:8px;font-size:13.5px;color:var(--text-2);line-height:1.5;padding:10px 12px;border-radius:10px;background:var(--tile-bg);overflow-wrap:anywhere}
`

const st: Record<string, React.CSSProperties> = {
  title: { margin: 0, fontFamily: 'inherit', fontSize: 15, fontWeight: 700, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 },
  chip: { fontSize: 11.5, fontWeight: 700, padding: '4px 9px', borderRadius: 999, flexShrink: 0 },
  empty: { margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55 },
}
