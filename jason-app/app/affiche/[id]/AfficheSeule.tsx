'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { ArrowLeft, Printer } from '@phosphor-icons/react/dist/ssr'
import { MfPage } from '@/components/mf/mf'
import { OUTILS_CSS } from '@/components/mf/outils-css'
import InlineStyle from '@/components/ui/InlineStyle'
import { affichePleine, dessinerAffiche } from '@/lib/affiche/dessin'
import { imprimerAffiche } from '@/lib/affiche/sortie'
import type { AfficheData } from '@/lib/affiche/types'

export default function AfficheSeule({ data, standard }: { data: AfficheData; standard: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), tel = affichePleine('host', data) ? data.blocks.host.phone : null
  useEffect(() => {
    dessinerAffiche(data, { filigrane: !standard, echelle: 2 }).then(c => { const v = ref.current; if (v) { v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0) } }).catch(() => {})
  }, [data, standard])
  return (
    <main style={{ minHeight: '100dvh', background: 'var(--frame-bg)', ['--dash-page-px' as string]: '16px' }}>
      <MfPage>
        <InlineStyle css={OUTILS_CSS} />
        <div style={{ width: '100%', maxWidth: 794, margin: '0 auto', display: 'grid', gap: 14 }}>
          <div className="mf-ti"><Link href="/dashboard/outils/affiche" className="mf-lk"><ArrowLeft size={15} />Modifier</Link><button type="button" className="mf-cta g" onClick={async () => imprimerAffiche(await dessinerAffiche(data, { filigrane: !standard, echelle: 3 }))}><Printer size={18} />Imprimer</button></div>
          <canvas ref={ref} width={794} height={1123} className="ot-a4" style={{ maxWidth: 'none' }} role="img" aria-label={`Affiche ${data.logementNom}`} />
          {tel && <a className="mf-lk" href={`tel:${tel.replace(/[^\d+]/g, '')}`} style={{ justifySelf: 'center' }}>Appeler le {tel}</a>}
        </div>
      </MfPage>
    </main>
  )
}
