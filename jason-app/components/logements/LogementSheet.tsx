'use client'

// Feuille « Choisir un logement » ouverte par la pastille (téléphone surtout).
// Posée sur <body> : la pastille vit parfois dans une carte qui coupe ce qui dépasse.
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Gear, Plus, X } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { RECHERCHE_DES } from '@/lib/logements/liste'
import LogementPicker from './LogementPicker'

export default function LogementSheet(p: { choices: Array<{ id: string; nom: string }>; current: string; onPick: (id: string) => void; onClose: () => void }) {
  const { onClose } = p
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', key)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', key) }
  }, [onClose])
  return createPortal(
    <div className="lsh" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <InlineStyle css={CSS} />
      <div role="dialog" aria-modal="true" aria-label="Choisir un logement">
        <header><b>Choisir un logement</b><button type="button" onClick={onClose} aria-label="Fermer"><X size={18} weight="bold" /></button></header>
        <LogementPicker {...p} fiche search={p.choices.length >= RECHERCHE_DES} focus={window.matchMedia('(min-width:901px)').matches} />
        <footer>
          <Link prefetch={false} href="/dashboard/logements" onClick={onClose}><Gear size={16} /> Gérer mes logements</Link>
          <Link prefetch={false} href="/dashboard/logements?new=1" onClick={onClose}><Plus size={15} weight="bold" /> Ajouter</Link>
        </footer>
      </div>
    </div>, document.body)
}

const CSS = `
.lsh{position:fixed;inset:0;z-index:200;background:rgba(0,20,15,.5);display:flex;align-items:flex-end;justify-content:center}
.lsh>div{width:100%;max-width:520px;box-sizing:border-box;background:var(--panel-bg);color:var(--text);border-radius:26px 26px 0 0;padding:14px 16px calc(16px + env(safe-area-inset-bottom,0px))}
.lsh header{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.lsh header b{font:400 20px/1.3 var(--font-fraunces),serif}
.lsh header button{width:40px;height:40px;border:none;border-radius:50%;background:var(--accent-bg);color:var(--accent-text);display:flex;align-items:center;justify-content:center;cursor:pointer}
@keyframes lshUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
.lsh>div{animation:lshUp .22s cubic-bezier(.2,.8,.2,1) both}
.lsh footer{display:flex;gap:8px;margin-top:10px;padding-top:12px;border-top:1px solid var(--border)}
.lsh footer a{flex:1 1 auto;min-height:44px;display:flex;align-items:center;justify-content:center;gap:7px;border-radius:999px;background:var(--accent-bg);color:var(--accent-text);font:600 14px/1.3 var(--font-outfit),sans-serif;text-decoration:none;padding:0 14px}
@media (prefers-reduced-motion:reduce){.lsh>div{animation:none}}
@media (min-width:901px){.lsh{align-items:center}.lsh>div{border-radius:20px}}
`
