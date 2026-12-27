'use client'

import { useMemo, useState } from 'react'
import { ArrowUp, ArrowDown } from '@phosphor-icons/react/dist/ssr'
import { RUB_NOM, gainDe, type Conseil, type Rubrique } from '@/lib/visibility/trafic'
import { matchesText, fmtInt } from '@/lib/visibility/admin-rules'
import { BoutonConseil, Gras, Nombre } from './parts'

const PAGE = 12
type Sens = 'tout' | 'monte' | 'descend'

/** Une rubrique : une phrase, un conseil, puis la liste « tout, ça monte, ça descend ». */
export default function RubriqueVue({ r, conseil }: { r: Rubrique; conseil?: Conseil }) {
  const [sens, setSens] = useState<Sens>('tout')
  const [filtre, setFiltre] = useState(r.filtreDefaut ?? '')
  const [q, setQ] = useState('')
  const [n, setN] = useState(PAGE)
  const [ouvert, setOuvert] = useState<string | null>(null)

  const base = useMemo(() => r.lignes.filter(l => (!filtre || l.tags?.includes(filtre)) && (!q.trim() || matchesText(q, l.nom, l.sous, ...(l.recherches ?? []).map(x => x.q)))), [r.lignes, filtre, q])
  const monte = useMemo(() => base.filter(l => gainDe(l) > 0).sort((a, b) => gainDe(b) - gainDe(a)), [base])
  const descend = useMemo(() => base.filter(l => gainDe(l) < 0).sort((a, b) => gainDe(a) - gainDe(b)), [base])
  const liste = sens === 'monte' ? monte : sens === 'descend' ? descend : base
  const changer = (f: () => void) => { f(); setN(PAGE); setOuvert(null) }
  const long = r.lignes.length > PAGE

  return (
    <section className="tf-c tf-12">
      <h1 className="tf-t">{RUB_NOM[r.key]}</h1>
      <p className="tf-txt">{r.phrase}</p>
      {conseil && <div className="tf-lc"><div><b>{conseil.titre}</b>{conseil.texte}</div><BoutonConseil c={conseil} /></div>}

      {(long || monte.length > 0 || descend.length > 0 || sens !== 'tout') && (
        <div className="tf-fi">
          <button type="button" className={`tf-ch${sens === 'tout' ? ' on' : ''}`} aria-pressed={sens === 'tout'} onClick={() => changer(() => setSens('tout'))}>Tout</button>
          {(monte.length > 0 || sens === 'monte') && <button type="button" className={`tf-ch${sens === 'monte' ? ' on' : ''}`} aria-pressed={sens === 'monte'} onClick={() => changer(() => setSens('monte'))}><ArrowUp size={13} weight="bold" />Ça monte, {fmtInt(monte.length)}</button>}
          {(descend.length > 0 || sens === 'descend') && <button type="button" className={`tf-ch${sens === 'descend' ? ' on' : ''}`} aria-pressed={sens === 'descend'} onClick={() => changer(() => setSens('descend'))}><ArrowDown size={13} weight="bold" />Ça descend, {fmtInt(descend.length)}</button>}
          {r.filtres && long && (
            <select className="tf-in" aria-label="Afficher" value={filtre} onChange={e => changer(() => setFiltre(e.target.value))}>
              {!r.filtreDefaut && <option value="">Toutes</option>}
              {r.filtres.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
          )}
          {long && <input className="tf-in q" type="search" aria-label="Chercher" placeholder="Chercher…" value={q} onChange={e => changer(() => setQ(e.target.value))} />}
        </div>
      )}

      {liste.length === 0 && r.lignes.length > 0 && <p className="tf-txt">Rien ne correspond.</p>}
      <div style={r.lignes.length && !long && !monte.length && !descend.length ? { marginTop: 14 } : undefined}>
        {liste.slice(0, n).map(l => {
          const detail = !!(l.faits?.length || l.recherches?.length || l.liens?.length)
          const on = ouvert === l.id
          const contenu = <><b>{l.nom}</b><small>{l.sous}</small><Nombre l={l} /></>
          return detail ? (
            <div key={l.id}>
              <button type="button" className="tf-l" aria-expanded={on} onClick={() => setOuvert(on ? null : l.id)}>{contenu}</button>
              {on && (
                <div className="tf-d">
                  {l.faits?.map(f => <p key={f}><Gras t={f} /></p>)}
                  {!!l.recherches?.length && (
                    <ul className="tf-q" aria-label="Recherches Google">
                      {l.recherches.map(x => <li key={x.q}><span>{x.q}</span><span>{x.place === 1 ? '1re' : `${x.place}e`} place, montrée {fmtInt(x.vues)} fois{x.clics ? `, ${fmtInt(x.clics)} clic${x.clics > 1 ? 's' : ''}` : ''}</span></li>)}
                    </ul>
                  )}
                  {!!l.liens?.length && <div className="tf-lk">{l.liens.map(x => <a key={x.href} href={x.href} target="_blank" rel="noopener">{x.label}</a>)}</div>}
                </div>
              )}
            </div>
          ) : <div key={l.id} className="tf-l">{contenu}</div>
        })}
      </div>
      {liste.length > n && <button type="button" className="tf-more" onClick={() => setN(x => x + 24)}>Voir la suite, encore {fmtInt(liste.length - n)}</button>}
      {!!r.faits?.length && <div className="tf-fa">{r.faits.map(f => <span key={f.t}><b>{f.b}</b> {f.t}</span>)}</div>}
    </section>
  )
}
