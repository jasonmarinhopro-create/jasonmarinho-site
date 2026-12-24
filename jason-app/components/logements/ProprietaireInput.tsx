'use client'

// Nom du propriétaire (conciergerie, 23/12/2026) : propose ceux déjà saisis sur
// d'autres logements, et rend leurs coordonnées quand on en choisit un. L'IBAN
// n'est jamais recopié tout seul : il s'affiche au locataire pour le virement.
import { useEffect, useMemo, useState } from 'react'
import SuggestInput from '@/components/ui/SuggestInput'
import { plat } from '@/lib/logements/liste'
import { loadInfos } from './scope-client'

export default function ProprietaireInput({ value, onChange, onKnown, style }: {
  value: string
  onChange: (v: string) => void
  onKnown: (p: { email: string; tel: string }) => void
  style?: React.CSSProperties
}) {
  const [infos, setInfos] = useState<Awaited<ReturnType<typeof loadInfos>>>([])
  useEffect(() => { let on = true; void loadInfos().then(l => { if (on) setInfos(l) }); return () => { on = false } }, [])
  const noms = useMemo(() => Array.from(new Map(infos.filter(l => l.proprietaire_nom?.trim()).map(l => [plat(l.proprietaire_nom), l.proprietaire_nom!.trim()])).values()).sort((a, b) => a.localeCompare(b, 'fr')), [infos])
  return (
    <SuggestInput
      value={value} onChange={onChange} options={noms} style={style} placeholder="Jean Dupont" ariaLabel="Nom du propriétaire"
      onPick={v => {
        const same = infos.filter(l => plat(l.proprietaire_nom) === plat(v))
        if (same.length) onKnown({ email: same.find(l => l.proprietaire_email)?.proprietaire_email ?? '', tel: same.find(l => l.proprietaire_telephone)?.proprietaire_telephone ?? '' })
      }}
    />
  )
}
