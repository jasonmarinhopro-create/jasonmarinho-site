'use client'

// Onglet « Comprendre » de l'espace YouTube (22/12/2026, Jason : « comprendre les
// différentes vidéos que tu fais pour que même moi j'apprenne »). Une fiche par
// vidéo : l'essentiel, le calcul, chaque point expliqué avec ses sources, les mots
// techniques et les questions que les spectateurs peuvent poser.

import { useEffect, useState } from 'react'
import { ArrowSquareOut, Warning } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import type { VideoRow } from '@/lib/social/cm-docs'
import type { Fiche } from '@/lib/social/fiche'
import { lireFiche } from './fiche-actions'

const jour = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })

export default function SocialComprendre({ videos }: { videos: VideoRow[] }) {
  // Une vidéo fabriquée a toujours sa fiche (contrôle de scripts/youtube/spec.mjs)
  const faites = videos.filter(v => v.youtube_id).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
  const suivante = videos.find(v => !v.youtube_id && v.date)
  const [slug, setSlug] = useState(faites[0]?.slug ?? '')
  const [lu, setLu] = useState<{ slug: string; fiche?: Fiche; error?: string } | null>(null)

  useEffect(() => {
    if (!slug) return
    let actif = true
    lireFiche(slug).then(r => { if (actif) setLu({ slug, ...r }) })
      .catch(() => { if (actif) setLu({ slug, error: 'Fiche indisponible pour l’instant. Réessaie dans quelques minutes.' }) })
    return () => { actif = false }
  }, [slug])

  const v = faites.find(x => x.slug === slug)
  const cur = lu?.slug === slug ? lu : null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={CSS} />
      <section className="jm-block fc-col">
        <h2>Comprendre tes vidéos</h2>
        {faites.length === 0 ? <p className="fc-note">La première fiche arrivera avec la première vidéo.</p> : (
          <div className="fc-choix">
            {faites.map(x => <button key={x.slug} type="button" aria-pressed={x.slug === slug} onClick={() => setSlug(x.slug)}>{x.titre}</button>)}
          </div>
        )}
        {suivante?.date && <p className="fc-note">Prochaine fiche avec la vidéo du {jour(suivante.date)} : {suivante.titre}</p>}
      </section>
      {slug && !cur && <section className="jm-block"><p className="fc-note">Ouverture de la fiche.</p></section>}
      {cur?.error && <section className="jm-block"><p className="fc-note">{cur.error}</p></section>}
      {cur?.fiche && <FicheVue f={cur.fiche} v={v} />}
    </div>
  )
}

function FicheVue({ f, v }: { f: Fiche; v?: VideoRow }) {
  return (
    <>
      <div className={f.calcul.length ? 'jm-cols2' : undefined}>
        <section className="jm-block fc-col">
          <h2>L’essentiel</h2>
          <ul className="fc-ess">{f.essentiel.map(t => <li key={t}>{t}</li>)}</ul>
          <p className="fc-note" style={{ marginTop: 'auto' }}>
            {f.verifie && <>Vérifié le {jour(f.verifie)}. </>}
            {v?.youtube_id && <a href={v.etat === 'en_ligne' ? `https://youtu.be/${v.youtube_id}` : `https://studio.youtube.com/video/${v.youtube_id}/edit`} target="_blank" rel="noopener">{v.etat === 'en_ligne' ? 'Voir la vidéo' : 'Voir dans YouTube Studio'}</a>}
          </p>
        </section>
        {f.calcul.length > 0 && (
          <section className="jm-block fc-col">
            <h2>Le calcul de la vidéo</h2>
            <dl className="fc-calc">{f.calcul.map(([t, m]) => <div key={t}><dt>{t}</dt><dd>{m}</dd></div>)}</dl>
          </section>
        )}
      </div>
      <section className="jm-block fc-col">
        <h2>Point par point</h2>
        <ol className="fc-points">
          {f.points.map((p, i) => (
            <li key={p.titre}>
              <span className="fc-num">{i + 1}</span>
              <div className="fc-corps">
                <div>
                  <h3>{p.titre}</h3>
                  <p>{p.simple}</p>
                  {p.sources.length > 0 && <p className="fc-src">{p.sources.map(s => <a key={s.url} href={s.url} target="_blank" rel="noopener">{s.nom} <ArrowSquareOut size={13} aria-hidden /></a>)}</p>}
                </div>
                <div>
                  {p.exemple && <p className="fc-ex"><b>Exemple</b>{p.exemple}</p>}
                  {p.attention && <p className="fc-att"><Warning size={16} weight="fill" aria-hidden /><span>{p.attention}</span></p>}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="jm-cols2">
        <section className="jm-block fc-col">
          <h2>Si on te pose la question</h2>
          <div>{f.questions.map(([q, r]) => <details key={q} className="fc-q"><summary>{q}</summary><p>{r}</p></details>)}</div>
        </section>
        <section className="jm-block fc-col">
          <h2>Les mots techniques</h2>
          <dl className="fc-mots">{f.mots.map(([m, s]) => <div key={m}><dt>{m}</dt><dd>{s}</dd></div>)}</dl>
        </section>
      </div>
    </>
  )
}

const CSS = `
.fc-col{display:flex;flex-direction:column;gap:14px;min-width:0}
.fc-col h2{margin:0;font-family:inherit;font-size:15px;font-weight:700;color:var(--text)}
.fc-note{margin:0;font-size:13px;line-height:1.5;color:var(--text-3)}
.fc-note a,.fc-src a{color:var(--accent-text);font-weight:600}
.fc-choix{display:flex;flex-wrap:wrap;gap:8px}
.fc-choix button{all:unset;box-sizing:border-box;cursor:pointer;padding:10px 14px;border-radius:12px;background:var(--tile-bg);font-size:13.5px;font-weight:600;line-height:1.35;color:var(--text-2)}
.fc-choix button[aria-pressed=true]{background:var(--accent-text);color:var(--bg)}
.fc-choix button:focus-visible,.fc-q summary:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
.fc-ess{margin:0;padding:0 0 0 18px;display:flex;flex-direction:column;gap:10px;font-size:15px;line-height:1.55;color:var(--text)}
.fc-calc,.fc-mots{margin:0}
.fc-calc div{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid var(--border);font-size:14px;line-height:1.45}
.fc-calc dt{color:var(--text-2);min-width:0}
.fc-calc dd{margin:0;white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:600;color:var(--text)}
.fc-calc div:last-child{border-bottom:0;font-size:15.5px}
.fc-calc div:last-child dt,.fc-calc div:last-child dd{color:var(--accent-text);font-weight:700}
.fc-points{list-style:none;margin:0;padding:0}
.fc-points li{display:flex;gap:16px;padding:22px 0;border-top:1px solid var(--border)}
.fc-points li:first-child{border-top:0;padding-top:4px}
.fc-num{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--tile-bg);font-size:14px;font-weight:700;color:var(--accent-text)}
.fc-corps{min-width:0;flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 40px;align-items:start}
.fc-corps>div{display:flex;flex-direction:column;gap:10px;min-width:0}
@media (max-width:1000px){.fc-corps{grid-template-columns:minmax(0,1fr)}}
.fc-corps h3{margin:3px 0 0;font-family:inherit;font-size:17px;font-weight:700;line-height:1.35;color:var(--text)}
.fc-corps p{margin:0;font-size:15px;line-height:1.6;color:var(--text-2)}
.fc-corps .fc-ex{padding:12px 16px;border-radius:12px;background:var(--tile-bg);color:var(--text)}
.fc-ex b{display:block;font-size:12.5px;color:var(--accent-text)}
.fc-corps .fc-att{display:flex;gap:8px;font-size:14px}
.fc-att svg{flex:none;margin-top:4px;color:#D9A21B}
.fc-corps .fc-src{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px}
.fc-q{border-bottom:1px solid var(--border)}
.fc-q summary{cursor:pointer;padding:12px 0;font-size:14.5px;font-weight:600;line-height:1.4;color:var(--text)}
.fc-q p{margin:0 0 14px;font-size:14px;line-height:1.55;color:var(--text-2)}
.fc-mots div{padding:10px 0;border-bottom:1px solid var(--border)}
.fc-mots dt{font-size:14.5px;font-weight:700;color:var(--text)}
.fc-mots dd{margin:2px 0 0;font-size:14px;line-height:1.5;color:var(--text-2)}
@media (max-width:600px){.fc-points li{gap:10px}}
`
