'use client'

// Choisir un logement parmi beaucoup (à partir de 8, 23/12/2026) : on tape une
// partie du nom, de l'adresse ou du propriétaire. Sans recherche : les derniers
// ouverts, puis tout par ordre alphabétique. Le menu de gauche l'affiche dans
// son panneau, la pastille du téléphone dans une feuille (LogementSheet).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, House, MagnifyingGlass, SquaresFour } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { chercher } from '@/lib/logements/liste'
import { loadInfos, recents, type LogementInfo } from './scope-client'

export default function LogementPicker({ choices, current, onPick, onClose, focus = true, search = true, fiche = false, situations }: {
  choices: Array<{ id: string; nom: string }>
  /** Identifiant, ou 'all' */
  current: string
  onPick: (id: string) => void
  onClose: () => void
  /** Curseur dans la recherche dès l'ouverture (ordinateur) */
  focus?: boolean
  /** Champ de recherche et « Vus récemment » (inutiles pour quelques logements) */
  search?: boolean
  /** Feuille : grandes lignes, avec l'adresse */
  fiche?: boolean
  /** Où en est chaque logement (« Libre ce soir… »), à la place de l'adresse */
  situations?: Map<string, string>
}) {
  const [q, setQ] = useState('')
  const [on, setOn] = useState(0)
  const [infos, setInfos] = useState<Map<string, LogementInfo>>(() => new Map())
  const [last, setLast] = useState<string[]>([])
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let alive = true
    setLast(recents())
    void loadInfos().then(l => { if (alive) setInfos(new Map(l.map(x => [x.id, x]))) })
    return () => { alive = false }
  }, [])

  const all = useMemo(() => choices.map(c => ({ id: c.id, nom: c.nom, proprietaire: infos.get(c.id)?.proprietaire_nom ?? null, adresse: infos.get(c.id)?.adresse ?? null })), [choices, infos])
  const found = useMemo(() => chercher(all, q), [all, q])
  const vus = q.trim() || !search ? [] : last.map(id => all.find(l => l.id === id)).filter((l): l is (typeof all)[number] => !!l && l.id !== current).slice(0, 3)
  const rows = [...(q.trim() ? [] : [{ id: 'all', nom: 'Tous les logements', proprietaire: null }]), ...vus, ...found]

  const row = (l: { id: string; nom: string; proprietaire: string | null; adresse?: string | null }, i: number) => (
    <button key={`${i}-${l.id}`} type="button" className={`lp-o${i === on ? ' at' : ''}${l.id === current ? ' cur' : ''}`} aria-current={l.id === current || undefined} onClick={() => onPick(l.id)} onMouseMove={() => setOn(i)}>
      {fiche ? <>
        <i>{l.id === 'all' ? <SquaresFour size={18} /> : <House size={18} />}</i><span>{l.nom}{(situations?.get(l.id) || l.proprietaire || l.adresse) && <em>{situations?.get(l.id) || l.proprietaire || l.adresse}</em>}</span>{l.id === current && <Check size={18} weight="bold" aria-hidden />}
      </> : <>
        <i>{l.id === current ? <Check size={13} weight="bold" /> : l.id === 'all' ? <SquaresFour size={13} /> : null}</i><span>{l.nom}</span>{l.proprietaire && <small>{l.proprietaire}</small>}
      </>}
    </button>
  )
  const base = rows.length - found.length

  return (
    <div className={`lp${fiche ? ' fi' : ''}`} onKeyDown={e => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const n = Math.max(0, Math.min(rows.length - 1, on + (e.key === 'ArrowDown' ? 1 : -1)))
        setOn(n); list.current?.querySelectorAll('.lp-o')[n]?.scrollIntoView({ block: 'nearest' })
      }
      if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT' && rows[on]) { e.preventDefault(); onPick(rows[on].id) }
    }}>
      <InlineStyle css={CSS} />
      {search && <label className="lp-q"><MagnifyingGlass size={16} aria-hidden /><input autoFocus={focus} value={q} onChange={e => { setQ(e.target.value); setOn(0) }} placeholder="Nom, adresse, propriétaire" aria-label="Chercher un logement" autoComplete="off" /></label>}
      <div className="lp-l" ref={list}>
        {!q.trim() && row(rows[0] as { id: string; nom: string; proprietaire: null }, 0)}
        {vus.length > 0 && <><p>Vus récemment</p>{vus.map((l, i) => row(l, i + 1))}<p>Tous, de A à Z</p></>}
        {found.map((l, i) => row(l, base + i))}
        {found.length === 0 && <p>Aucun logement pour « {q} »</p>}
      </div>
    </div>
  )
}

const CSS = `
.lp{display:flex;flex-direction:column;gap:8px;min-height:0}
.lp-q{display:flex;align-items:center;gap:8px;border:1px solid var(--border-2);border-radius:12px;padding:0 12px;background:var(--bg);color:var(--text-3)}
.lp-q:focus-within{border:1px solid var(--accent-text)}
.lp-q input{flex:1;min-width:0;border:none;background:none;outline:none;color:var(--text);font:400 16px/1.4 var(--font-outfit),sans-serif;padding:10px 0}
.lp-l{overflow-y:auto;max-height:min(360px,46vh);overscroll-behavior:contain}
.lp-l p{margin:8px 10px 2px;font-size:12px;color:var(--text-3)}
.lp-o{display:flex;align-items:center;gap:8px;width:100%;border:none;background:none;cursor:pointer;padding:8px 10px;border-radius:10px;color:var(--text);font:400 13.5px/1.4 var(--font-outfit),sans-serif;text-align:left}
.lp-o.at{background:var(--accent-bg)}.lp-o.cur{color:var(--accent-text);font-weight:600}
.lp-o i{width:14px;flex:none;display:flex}.lp-o span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lp-o small{flex:0 1 auto;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:400;color:var(--text-3)}
@media (max-width:900px){.lp-o{padding:12px 10px;font-size:15px}.lp-l{max-height:58svh}}
.lp.fi .lp-l{display:flex;flex-direction:column;gap:4px}
.lp.fi .lp-o{flex:none;gap:12px;min-height:58px;padding:8px 14px 8px 8px;border-radius:16px;font-size:16px}
.lp.fi .lp-o.at:not(.cur){background:none}.lp.fi .lp-o:hover,.lp.fi .lp-o.cur{background:var(--accent-bg)}
.lp.fi .lp-o i{width:40px;height:40px;align-items:center;justify-content:center;border-radius:12px;background:var(--accent-bg);color:var(--accent-text)}.lp.fi .lp-o.cur i{background:var(--panel-bg)}
.lp.fi .lp-o em{display:block;overflow:hidden;text-overflow:ellipsis;font:400 13px/1.35 var(--font-outfit),sans-serif;color:var(--text-3)}
`
