'use client'

// Simulateurs investisseur (détaché) : rentabilité nette + fiscalité LMNP.
// Réutilise les composants de la partie hôte (Rentabilite, FiscalLCD) sans
// préfilage de données réelles — l'investisseur teste un scénario d'achat.

import SectionTabs from '@/components/layout/SectionTabs'
import { useState } from 'react'
import dynamic from 'next/dynamic'
import { ChartLineUp, Receipt, Calculator } from '@phosphor-icons/react/dist/ssr'
import HubHero, { HeroEm } from '@/components/dashboard/HubHero'

const Rentabilite = dynamic(() => import('@/components/simulateurs/Rentabilite'), { ssr: false })
const FiscalLCD = dynamic(() => import('@/components/simulateurs/FiscalLCD'), { ssr: false })

type Tab = 'rentabilite' | 'fiscal'

export default function InvestirSimulateurs() {
  const [tab, setTab] = useState<Tab>('rentabilite')
  return (
    <div className="sim-root">
      <HubHero
        eyebrowIcon={<Calculator size={14} weight="fill" />}
        eyebrow="Espace investisseur · Rentabilité et fiscalité"
        title={<>Ce qu’il te restera <HeroEm>vraiment</HeroEm></>}
        desc="Projette la rentabilité nette d’un bien que tu envisages d’acheter, puis estime ton imposition en LMNP (micro-BIC ou réel, cotisations sociales au-delà de 23 000 € de recettes). Teste plusieurs scénarios avant de te décider."
      />

      <SectionTabs label="Simulateurs investisseur" value={tab} onChange={setTab} tabs={[
        { key: 'rentabilite', label: 'Rentabilité nette', Icon: ChartLineUp },
        { key: 'fiscal', label: 'Fiscalité LMNP', Icon: Receipt },
      ]} />

      <div style={{ marginTop: 18 }}>
        {tab === 'rentabilite' && <Rentabilite />}
        {tab === 'fiscal' && <FiscalLCD />}
      </div>
    </div>
  )
}
