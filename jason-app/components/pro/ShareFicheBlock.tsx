'use client'

// Bloc « Partager ma fiche » pour les dashboards pros (photographe / ménage).
// URL publique + copier + partage natif + QR code téléchargeable : le pro
// diffuse sa fiche lui-même (carte de visite, Instagram, devis…).

import { useEffect, useRef, useState } from 'react'
import { ShareNetwork, Copy, Check, DownloadSimple, QrCode, Code } from '@phosphor-icons/react/dist/ssr'

interface Props {
  /** URL publique complète de la fiche (guidhote.fr/annuaires/…/slug) */
  url: string
  /** Nom affiché dans le partage natif */
  displayName: string
  /** En tête de Ma fiche (03/11/2026) : lien et boutons d'abord, QR code sur demande */
  compact?: boolean
  /** Ma fiche (19/12/2026) : bouton « Badge pour ton site » à côté du QR code, qui ouvre le panneau du badge (#badge-site) */
  badgeHref?: string
}

export default function ShareFicheBlock({ url, displayName, compact, badgeHref }: Props) {
  const [copied, setCopied] = useState(false)
  const [showQr, setShowQr] = useState(false)
  const popRef = useRef<HTMLDivElement>(null)
  // Clic en dehors ou Échap : le panneau du QR se ferme
  useEffect(() => {
    if (!showQr) return
    const onDown = (e: MouseEvent) => { if (popRef.current && !popRef.current.contains(e.target as Node)) setShowQr(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowQr(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [showQr])
  const qrContainerRef = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const qrRef = useRef<any>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { default: QRCodeStyling } = await import('qr-code-styling')
      if (cancelled || !qrContainerRef.current) return
      const qr = new QRCodeStyling({
        width: 132, height: 132,
        data: url,
        backgroundOptions: { color: '#FDFCF9' },
        dotsOptions: { color: '#003329', type: 'rounded' },
        cornersSquareOptions: { color: '#003329' },
        cornersDotOptions: { color: '#003329' },
        qrOptions: { errorCorrectionLevel: 'M' },
      })
      qrRef.current = qr
      qrContainerRef.current.innerHTML = ''
      qr.append(qrContainerRef.current)
    })()
    return () => { cancelled = true }
  }, [url])

  async function copy() {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: `${displayName}, annuaire LCD Guidhôte`, url })
        return
      } catch { /* annulé par l'utilisateur */ }
    }
    copy()
  }

  async function downloadQr() {
    if (!qrRef.current) return
    await qrRef.current.download({ name: 'qr-ma-fiche', extension: 'png' })
  }

  if (compact) {
    return (
      <div style={{ ...s.card, flexDirection: 'column', alignItems: 'stretch', gap: 12, flexWrap: 'nowrap' }}>
        <h3 style={{ ...s.title, margin: 0 }}>
          <ShareNetwork size={15} weight="fill" color="var(--accent-text)" />
          Ton lien de fiche
        </h3>
        <button type="button" onClick={copy} style={{ ...s.urlRow, maxWidth: 'none', margin: 0, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }} title="Copier le lien">
          <span style={s.urlText}>{url.replace('https://', '')}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: copied ? 'var(--accent-text)' : 'var(--text-3)', flexShrink: 0 }}>
            {copied ? <><Check size={13} weight="bold" /> Copié</> : <><Copy size={13} /> Copier</>}
          </span>
        </button>
        <div ref={popRef} style={{ position: 'relative', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={share} style={s.primaryBtn}><ShareNetwork size={13} weight="bold" /> Partager</button>
          <button onClick={() => setShowQr(v => !v)} style={{ ...s.ghostBtn, ...(showQr ? { border: '1px solid var(--accent-border-2)', color: 'var(--accent-text)' } : null) }} aria-expanded={showQr}><QrCode size={13} weight="bold" /> QR code</button>
          {badgeHref && <a href={badgeHref} style={{ ...s.ghostBtn, textDecoration: 'none' }}><Code size={13} weight="bold" /> Badge pour ton site</a>}
          {/* Panneau flottant : ouvrir le QR ne change plus la hauteur des cartes voisines */}
          <div role="dialog" aria-label="QR code de ta fiche" style={{ ...s.qrPop, display: showQr ? 'flex' : 'none' }}>
            <div style={s.qrWrap}><div ref={qrContainerRef} style={{ lineHeight: 0 }} /></div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 150 }}>
              <span style={{ fontSize: 12.5, color: 'var(--text-2)', lineHeight: 1.45 }}>Scanné avec un téléphone, il ouvre ta fiche.</span>
              <button onClick={downloadQr} style={s.primaryBtn}><DownloadSimple size={13} weight="bold" /> Télécharger</button>
              <button onClick={() => setShowQr(false)} style={s.ghostBtn}>Fermer</button>
            </div>
          </div>
        </div>
        <p style={{ ...s.hint, margin: 0 }}>Sur ta carte de visite, ton Instagram, tes devis, dans les groupes Facebook d’hôtes : chaque visite peut devenir un client, sans commission.</p>
      </div>
    )
  }

  return (
    <div style={s.card}>
      <div style={{ flex: 1, minWidth: 220 }}>
        <h3 style={s.title}>
          <ShareNetwork size={15} weight="fill" color="var(--accent-text)" />
          Partage ta fiche
        </h3>
        <p style={s.hint}>
          Ta fiche a sa propre adresse : mets-la sur ta carte de visite, ton
          Instagram, tes devis. Chaque visite peut devenir un client, sans
          commission.
        </p>
        <div style={s.urlRow}>
          <span style={s.urlText}>{url.replace('https://', '')}</span>
          <button onClick={copy} style={s.iconBtn} title="Copier le lien">
            {copied ? <Check size={13} weight="bold" color="var(--accent-text)" /> : <Copy size={13} />}
          </button>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={share} style={s.primaryBtn}>
            <ShareNetwork size={13} weight="bold" /> Partager
          </button>
          <button onClick={downloadQr} style={s.ghostBtn}>
            <DownloadSimple size={13} weight="bold" /> Télécharger le QR
          </button>
        </div>
      </div>
      <div style={s.qrWrap}>
        <div ref={qrContainerRef} style={{ lineHeight: 0 }}>
          <span style={{ display: 'inline-flex', width: 132, height: 132, alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            <QrCode size={40} weight="thin" />
          </span>
        </div>
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  card: {
    display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' as const,
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 16, padding: '18px 20px',
  },
  title: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    fontFamily: 'var(--font-fraunces), serif',
    fontSize: 15, fontWeight: 500, color: 'var(--text)', margin: '0 0 6px',
  },
  hint: { fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.55, margin: '0 0 12px', maxWidth: 460 },
  urlRow: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: 'var(--bg)', border: '1px solid var(--border-2)', borderRadius: 9,
    padding: '8px 12px', marginBottom: 12, maxWidth: 460,
  },
  urlText: {
    flex: 1, minWidth: 0, fontSize: 12.5, color: 'var(--accent-text)', fontWeight: 500,
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const,
  },
  iconBtn: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: 26, height: 26, borderRadius: 6, flexShrink: 0,
    background: 'var(--surface)', border: '1px solid var(--border)',
    color: 'var(--text-3)', cursor: 'pointer',
  },
  primaryBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '8px 15px', borderRadius: 9,
    fontSize: 12.5, fontWeight: 600,
    color: 'var(--bg)', background: 'var(--accent-text)',
    border: 'none', cursor: 'pointer', fontFamily: 'inherit',
  },
  ghostBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '8px 15px', borderRadius: 9,
    fontSize: 12.5, fontWeight: 500,
    color: 'var(--text-2)', background: 'transparent',
    border: '1px solid var(--border)', cursor: 'pointer', fontFamily: 'inherit',
  },
  qrPop: {
    position: 'absolute', top: 'calc(100% + 8px)', left: 0, zIndex: 40,
    alignItems: 'center', gap: 14, padding: 14, borderRadius: 14,
    background: 'var(--floating-surface)', border: '1px solid var(--floating-border, var(--border))',
    boxShadow: '0 16px 40px rgba(0,26,17,.18)',
  },
  qrWrap: {
    flexShrink: 0, padding: 8, borderRadius: 12,
    background: '#FDFCF9', border: '1px solid var(--border-2)',
  },
}
