'use client'

// « Connecter un calendrier » dans le panneau du Calendrier (23/12/2026) : le
// lien est rangé sur la fiche du logement choisi, puis lu tout de suite.
import { useState, useTransition } from 'react'
import Link from 'next/link'
import { CheckCircle } from '@phosphor-icons/react/dist/ssr'
import { connectIcal } from '../logements/actions'
import SearchableCombobox from './SearchableCombobox'
import type { LogementOption } from './page'

// Mêmes chemins que la fiche logement et l'aide « Synchroniser Airbnb »
const HELP: Array<[string, string]> = [
  ['Airbnb', 'Calendrier, ton annonce, Disponibilités, Synchroniser les calendriers, Exporter le calendrier.'],
  ['Booking.com', 'Extranet, Tarifs et disponibilités, Synchroniser les calendriers, Exporter.'],
]

export default function ConnectForm({ logements, fixedId, virtualNom, onDone }: {
  logements: LogementOption[]
  /** Logement choisi dans le menu */
  fixedId: string | null
  /** Nom vu dans une réservation, sans fiche logement */
  virtualNom: string | null
  onDone: () => void
}) {
  const [logementId, setLogementId] = useState(fixedId ?? (logements.length === 1 ? logements[0].id : ''))
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ nom: string; synced: number } | null>(null)
  const [pending, startT] = useTransition()

  if (virtualNom || logements.length === 0) {
    return (
      <div className="jc-pb">
        <div className="jc-warn">
          {virtualNom ? <>« {virtualNom} » vient d&apos;une réservation et n&apos;a pas encore de fiche. Crée sa fiche avec exactement ce nom, puis connecte son calendrier.</> : <>Un calendrier est relié à un logement. Ajoute d&apos;abord le tien.</>}
          <div style={{ marginTop: 10 }}><Link prefetch={false} href="/dashboard/logements?new=1" className="jc-cta g">Ajouter un logement</Link></div>
        </div>
      </div>
    )
  }
  if (done) {
    return (
      <div className="jc-pb">
        <div className="jc-ev"><div className="jc-row">
          <span className="jc-ic"><CheckCircle size={17} weight="fill" /></span>
          <span className="jc-x" role="status">Calendrier relié à {done.nom}<small>{done.synced > 0 ? `${done.synced} date${done.synced > 1 ? 's' : ''} importée${done.synced > 1 ? 's' : ''}` : "Aucune réservation dedans pour l'instant : les prochaines arriveront toutes seules"}</small></span>
        </div></div>
        <div className="jc-acts">
          <button type="button" className="jc-cta l" onClick={() => { setDone(null); setUrl('') }}>En connecter un autre</button>
          <button type="button" className="jc-cta g" style={{ flex: 1 }} onClick={onDone}>Voir mon calendrier</button>
        </div>
      </div>
    )
  }
  return (
    <form className="jc-pb" onSubmit={e => {
      e.preventDefault()
      if (pending || !logementId || !url.trim()) return
      setError(null)
      startT(async () => {
        const r = await connectIcal(logementId, url)
        if ('error' in r) setError(r.error); else setDone(r)
      })
    }}>
      {!fixedId && logements.length > 1 && (
        <div className="jc-f">Logement
          <SearchableCombobox options={logements.map(l => ({ id: l.id, label: l.nom }))} value={logementId} onChange={setLogementId} placeholder="Choisir un logement" />
        </div>
      )}
      <label className="jc-f">Lien du calendrier
        <input className="jc-in" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.airbnb.fr/calendar/ical/…" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </label>
      {error && <p className="jc-err" role="alert">{error}</p>}
      <button type="submit" className="jc-cta g" disabled={pending || !logementId || !url.trim()}>{pending ? 'Lecture du calendrier…' : 'Connecter'}</button>
      <div>
        <div className="jc-lab">Où trouver ce lien</div>
        {HELP.map(([k, t]) => <div className="jc-row" key={k}><span className="jc-x">{k}<small>{t}</small></span></div>)}
        <Link href="/dashboard/aide/logements-voyageurs/synchroniser-airbnb-ical" className="jc-lnk">Guide pas à pas</Link>
      </div>
    </form>
  )
}
