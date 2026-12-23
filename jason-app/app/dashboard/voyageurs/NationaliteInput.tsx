'use client'

// Choix d'une nationalité : liste avec recherche (plein écran sur téléphone).
import { useEffect, useState } from 'react'
import SuggestInput from '@/components/ui/SuggestInput'
import { NATIONALITES } from '@/lib/nationalites'

const NAMES = NATIONALITES.map(n => n.name)
export const natName = (code: string | null | undefined) => (code ? NATIONALITES.find(n => n.code === code)?.name ?? code : '')

export default function NationaliteInput({ value, onChange, placeholder = 'Choisir', ariaLabel, className, style }: {
  value: string | null
  /** Code pays, ou null si le champ est vidé */
  onChange: (code: string | null) => void
  placeholder?: string
  ariaLabel: string
  className?: string
  style?: React.CSSProperties
}) {
  const [text, setText] = useState(natName(value))
  useEffect(() => { setText(natName(value)) }, [value])
  const pick = (name: string) => {
    const hit = NATIONALITES.find(n => n.name.toLowerCase() === name.trim().toLowerCase())
    if (hit) { setText(hit.name); if (hit.code !== value) onChange(hit.code) }
    else setText(natName(value))
  }
  return (
    <span className={className} onClick={e => e.stopPropagation()}>
      <SuggestInput value={text} options={NAMES} strict placeholder={placeholder} ariaLabel={ariaLabel} style={style}
        onChange={t => { setText(t); if (!t.trim() && value) onChange(null) }}
        onPick={pick}
        onBlur={e => { if (e.target.value.trim()) pick(e.target.value) }}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); pick(text) } }} />
    </span>
  )
}
