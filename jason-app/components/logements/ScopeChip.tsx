'use client'

// Pastille « Studio du port » en haut des pages : dit quel logement est
// affiché et permet d'en changer sur place (23/12/2026). Sur téléphone, c'est
// le seul endroit pour choisir : le menu de gauche n'y est pas affiché. Le
// select du système est posé dessus, transparent : liste native, au doigt
// comme au clavier. Sur ordinateur, rien quand tous les logements sont affichés
// (le menu de gauche suffit). À partir de 8 logements, le doigt ouvre une liste
// avec recherche au lieu de celle du système.
import { useEffect, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CaretDown, House } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { RECHERCHE_DES } from '@/lib/logements/liste'
import LogementSheet from './LogementSheet'
import { announceScope, chooseLogement } from './scope-client'

export default function ScopeChip({ choices, activeId, onGreen }: { choices: Array<{ id: string; nom: string }>; activeId: string; onGreen?: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, startT] = useTransition()
  const [current, setCurrent] = useState(activeId)
  // Le cadre (menu de gauche) n'est pas recalculé à la navigation : la page,
  // elle, vient de lire le cookie. Elle fait foi.
  useEffect(() => { setCurrent(activeId); announceScope(activeId) }, [activeId])

  async function pick(id: string) {
    const before = current
    setCurrent(id)
    if (!(await chooseLogement(id))) { setCurrent(before); return }
    startT(() => {
      // Un lien direct vers un autre logement ne doit pas contredire le choix
      if (params?.get('logement')) router.replace(pathname ?? '/dashboard', { scroll: false })
      router.refresh()
    })
  }

  const [open, setOpen] = useState(false)
  const long = choices.length >= RECHERCHE_DES
  const nom = choices.find(c => c.id === current)?.nom
  return (
    <span className={`lg-chip${nom ? '' : ' all'}${onGreen ? ' gr' : ''}${pending ? ' wait' : ''}`}>
      <InlineStyle css={CSS} />
      <House size={14} weight={nom ? 'fill' : 'regular'} aria-hidden /><span className="lg-n">{nom ?? <>Tous<span className="lg-l"> les logements</span></>}</span><CaretDown size={11} weight="bold" aria-hidden />
      {long ? <button type="button" aria-haspopup="dialog" aria-label={`Logement affiché : ${nom ?? 'tous les logements'}. Changer`} onClick={() => setOpen(true)} /> : <select value={nom ? current : 'all'} onChange={e => void pick(e.target.value)} aria-label="Logement affiché">
        <option value="all">Tous les logements</option>
        {choices.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
      </select>}
      {open && <LogementSheet choices={choices} current={nom ? current : 'all'} onPick={id => { setOpen(false); void pick(id) }} onClose={() => setOpen(false)} />}
    </span>
  )
}

const CSS = `
.lg-chip{position:relative;display:inline-flex;align-items:center;gap:7px;max-width:100%;min-width:0;box-sizing:border-box;padding:7px 12px;border-radius:999px;background:var(--accent-bg);color:var(--accent-text);font:600 13px/1.4 var(--font-outfit),sans-serif;transition:opacity .15s}
.lg-chip.wait{opacity:.6}.lg-chip svg{flex:none}.lg-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lg-chip{align-self:flex-start;vertical-align:middle}.lg-chip:has(+.hh-date),.lg-chip:has(+.k),.lg-chip:has(+h1){margin-bottom:10px}
.lg-chip.gr{background:rgba(255,255,255,.15);color:#fff}
.lg-chip>select,.lg-chip>button{border:none;position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;appearance:none}
.lg-chip>select option{color:#0d2b24;background:#fff}
.lg-chip:focus-within{outline:2px solid var(--accent-text);outline-offset:2px}.lg-chip.gr:focus-within{outline-color:#FFD56B}
@media (min-width:901px){.lg-chip.all{display:none}}
`
