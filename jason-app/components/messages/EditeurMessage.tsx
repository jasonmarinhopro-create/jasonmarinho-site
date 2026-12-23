'use client'

// Écrire un message sans voir de crochets (24/12/2026) : les infos remplies par
// l'app sont des mots verts qu'on déplace ou supprime d'un bloc. Le texte rendu
// garde ses variables ([Prénom]…).
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { nomInfo } from '@/lib/messages/textes'

export type EditeurRef = { inserer: (tag: string) => void }
const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

function lire(noeud: Node): string {
  let out = ''
  noeud.childNodes.forEach(n => {
    if (n.nodeType === Node.TEXT_NODE) { out += (n.nodeValue ?? '').replace(/\u00a0/g, ' ').replace(/\u200b/g, ''); return }
    if (!(n instanceof HTMLElement)) return
    if (n.dataset.v) out += n.dataset.v
    else if (n.tagName === 'BR') out += '\n'
    else { if (/^(DIV|P)$/.test(n.tagName) && out && !out.endsWith('\n')) out += '\n'; out += lire(n) }
  })
  return out
}

const EditeurMessage = forwardRef<EditeurRef, { brut: string; valeurs: Record<string, string>; onChange: (brut: string) => void; label: string }>(function EditeurMessage({ brut, valeurs, onChange, label }, ref) {
  const el = useRef<HTMLDivElement>(null)
  const curseur = useRef<Range | null>(null)
  const depart = useRef(brut), vals = useRef(valeurs)
  vals.current = valeurs

  const peindre = (s: HTMLElement) => {
    const v = vals.current[s.dataset.v!.toLowerCase()]
    s.textContent = v ?? nomInfo(s.dataset.v!)
    s.className = v ? '' : 't'
  }
  const mot = (tag: string) => { const s = document.createElement('mark'); s.dataset.v = tag; s.contentEditable = 'false'; peindre(s); return s }

  // Le contenu appartient au navigateur : écrit une fois, relu à chaque frappe
  useLayout(() => {
    const d = el.current!
    d.replaceChildren(...depart.current.split(/(\[[^\]]+\])/).filter(Boolean).map(x => /^\[[^\]]+\]$/.test(x) ? mot(x) : document.createTextNode(x)))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const cle = JSON.stringify(valeurs)
  useLayout(() => { el.current?.querySelectorAll<HTMLElement>('mark[data-v]').forEach(peindre) }, [cle]) // eslint-disable-line react-hooks/exhaustive-deps

  const rendre = () => onChange(lire(el.current!).replace(/\s+$/, ''))
  useImperativeHandle(ref, () => ({
    inserer(tag) {
      const d = el.current!, m = mot(tag)
      const r = curseur.current && d.contains(curseur.current.startContainer) ? curseur.current : null
      if (r) { r.deleteContents(); r.insertNode(m) } else d.append(d.textContent && !/\s$/.test(d.textContent) ? ' ' : '', m)
      const suite = document.createRange(); suite.setStartAfter(m); suite.collapse(true)
      const sel = getSelection(); sel?.removeAllRanges(); sel?.addRange(suite)
      curseur.current = suite
      rendre()
    },
  }))
  return (
    <div
      ref={el} className="me-ed" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label}
      onInput={rendre}
      // Toucher un mot vert : le curseur se met juste après, sinon la frappe est bloquée
      onClick={e => { const m = (e.target as HTMLElement).closest?.('mark[data-v]'); if (!m) return; const r = document.createRange(); r.setStartAfter(m); r.collapse(true); const sel = getSelection(); sel?.removeAllRanges(); sel?.addRange(r) }}
      onBlur={() => { const s = getSelection(); if (s?.rangeCount && el.current?.contains(s.anchorNode)) curseur.current = s.getRangeAt(0).cloneRange() }}
      onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); document.execCommand('insertLineBreak') } }}
      onPaste={e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n')) }}
      onDrop={e => e.preventDefault()}
    />
  )
})
export default EditeurMessage
