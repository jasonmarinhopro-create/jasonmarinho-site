'use client'

import { useEffect, useState } from 'react'
import { Printer, QrCode } from '@phosphor-icons/react/dist/ssr'
import SectionTabs from '@/components/layout/SectionTabs'
import type { AfficheData, LogementAffiche } from '@/lib/affiche/types'
import { OutilsPage } from '../_ui/ui'
import Affiche from './Affiche'
import Qr from './Qr'
import type { QrRedirect } from './actions'

export type LogementPret = LogementAffiche & { afficheId: string | null; data: AfficheData }
type Onglet = 'affiche' | 'qr'

export default function AfficheEtQr({ logements, actif, standard, liens }: { logements: LogementPret[]; actif: string | null; standard: boolean; liens: QrRedirect[] }) {
  const [onglet, setOnglet] = useState<Onglet>('affiche'), [id, setId] = useState(actif)
  useEffect(() => {
    const lire = () => { const h = window.location.hash.slice(1); if (h === 'qr' || h === 'affiche') setOnglet(h) }
    lire()
    window.addEventListener('hashchange', lire)
    return () => window.removeEventListener('hashchange', lire)
  }, [])
  const changer = (k: Onglet) => { setOnglet(k); window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${k}`) }
  const tabs = <SectionTabs<Onglet> label="Que veux-tu imprimer ?" value={onglet} onChange={changer} tabs={[{ key: 'affiche', label: 'Affiche A4', Icon: Printer }, { key: 'qr', label: 'QR code', Icon: QrCode }]} />
  return <OutilsPage>{onglet === 'affiche'
    ? <Affiche key={id ?? 'vide'} tabs={tabs} logements={logements} id={id} setId={setId} standard={standard} />
    : <Qr tabs={tabs} logements={logements} id={id} setId={setId} liens={liens} />}</OutilsPage>
}
