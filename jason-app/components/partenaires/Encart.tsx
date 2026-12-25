'use client'
// Encart d'un partenaire dans une page (25/12/2026) : un seul par page, jamais
// sur l'accueil, au moment où il sert. La croix le masque pour de bon.
import { useEffect, useState } from 'react'
import { ArrowUpRight, X } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { MENTION_AFFILIE } from '@/lib/ecosysteme/mention'

const CSS = `
.pe{display:flex;align-items:center;gap:10px 16px;padding:16px;border-radius:16px;background:var(--tile-bg);color:var(--text);font:400 15px/1.45 var(--font-outfit),sans-serif}
.pe-m{width:46px;height:46px;flex:none;border-radius:13px;display:grid;place-items:center;color:#fff;font-weight:700;font-size:19px}
.pe-t{flex:1;min-width:0}.pe-t b{display:block;font-weight:600}.pe-t small{display:block;margin-top:2px;font-size:13.5px;line-height:1.45;color:var(--text-2)}.pe-t small+small{font-size:13px;color:var(--text-3)}
.pe a.pe-l{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-weight:600;font-size:14.5px;color:var(--accent-text);text-decoration:none;white-space:nowrap}.pe a.pe-l:hover{text-decoration:underline}
.pe-x{width:44px;height:44px;flex:none;border:0;border-radius:50%;background:none;color:var(--text-3);display:grid;place-items:center;cursor:pointer}.pe-x:hover{background:var(--accent-bg);color:var(--accent-text)}
.pe :is(a,button):focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}
@media(max-width:700px){.pe{display:grid;grid-template-columns:46px minmax(0,1fr) 44px;align-items:start}.pe a.pe-l{grid-column:2/-1;grid-row:2}}
`

export interface EncartProps { id: string; nom: string; couleur: string; href: string; titre: string; texte: string; bouton: string }

export default function Encart({ id, nom, couleur, href, titre, texte, bouton }: EncartProps) {
  const cle = `jm-encart-${id}`
  // Affiché après lecture du navigateur : un encart masqué ne clignote jamais
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    let masque = false
    try { masque = localStorage.getItem(cle) === '1' } catch { /* stockage indisponible */ }
    setVisible(!masque)
  }, [cle])
  if (!visible) return null
  const masquer = () => { setVisible(false); try { localStorage.setItem(cle, '1') } catch { /* stockage indisponible */ } }
  return (
    <aside className="pe" aria-label={`Partenaire : ${nom}`}>
      <InlineStyle css={CSS} />
      <span className="pe-m" style={{ background: couleur }} aria-hidden="true">{nom[0]}</span>
      <span className="pe-t"><b>{titre}</b><small>{texte}</small><small>{MENTION_AFFILIE}</small></span>
      <a className="pe-l" href={href} target="_blank" rel="sponsored noopener">{bouton}<ArrowUpRight size={15} weight="bold" /></a>
      <button type="button" className="pe-x" onClick={masquer} aria-label="Masquer cet encart"><X size={16} weight="bold" /></button>
    </aside>
  )
}
