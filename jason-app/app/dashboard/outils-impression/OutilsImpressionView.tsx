'use client'

import SectionTabs from '@/components/layout/SectionTabs'
import { useState, useEffect } from 'react'
import { QrCode, Printer, Sparkle } from '@phosphor-icons/react/dist/ssr'
import QrSimpleTab from './QrSimpleTab'
import AfficheTab from './AfficheTab'
import OutilsSwitcher from '@/components/dashboard/OutilsSwitcher'

interface Logement {
  id: string
  nom: string
  adresse?: string
  wifi_nom?: string
  wifi_mdp?: string
}

interface Props {
  plan: string
  logements: Logement[]
}

export default function OutilsImpressionView({ plan, logements }: Props) {
  const [tab, setTab] = useState<'qr' | 'affiche'>('qr')

  // Lien direct vers un onglet depuis le hub Outils & calculs (#qr, #affiche)
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1)
      if (h === 'qr' || h === 'affiche') setTab(h)
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [])

  return (
    <div style={s.page}>
      <OutilsSwitcher current="impression" />
      {/* Header */}
      <div style={s.header}>
        <div style={s.headerBadge}>
          <Sparkle size={11} weight="fill" />
          Outils Impression
        </div>
        <h1 style={s.title}>QR Codes & Affiches</h1>
        <p style={s.subtitle}>
          Génère ton QR code WiFi ou de lien, ou crée une affiche A4 prête à imprimer pour ton logement.
        </p>
      </div>

      {/* Tabs */}
      <SectionTabs label="Outils impression" value={tab} onChange={setTab} tabs={[
        { key: 'qr', label: 'QR code simple', Icon: QrCode },
        { key: 'affiche', label: 'Affiche A4', Icon: Printer },
      ]} />

      {/* Content */}
      <div style={s.content}>
        {tab === 'qr' && <QrSimpleTab plan={plan} logements={logements} />}
        {tab === 'affiche' && <AfficheTab plan={plan} logements={logements} />}
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  page: {
    width: '100%',
    padding: 'clamp(16px, 2.5vw, 32px) clamp(20px, 3vw, 40px)',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  headerBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'var(--s-2)',
    fontSize: 'var(--t-xs)',
    fontWeight: 700,
    letterSpacing: '0.6px',
    textTransform: 'uppercase' as const,
    color: 'var(--accent-text)',
    background: 'var(--accent-bg)',
    border: '1px solid var(--accent-border)',
    borderRadius: 'var(--r-pill)',
    padding: '4px 12px',
    width: 'fit-content',
  },
  title: {
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: 'clamp(26px, 3vw, 34px)',
    fontWeight: 400,
    color: 'var(--text)',
    margin: 0,
    lineHeight: 'var(--lh-tight)',
    letterSpacing: 'var(--ls-tight)',
  },
  subtitle: {
    fontSize: 'var(--t-base)',
    color: 'var(--text-2)',
    margin: 0,
    lineHeight: 'var(--lh-relax)',
    maxWidth: '560px',
  },
  content: {
    width: '100%',
  },
}
