// Attente des pages Outils : la forme de la page à venir (carte verte à
// gauche, réglages à droite), aussi pour chaque outil.
import { MfPage } from '@/components/mf/mf'
import { OUTILS_CSS } from '@/components/mf/outils-css'
import InlineStyle from '@/components/ui/InlineStyle'

const barre = (w: string, h: number, clair = false): React.CSSProperties => ({ width: w, height: h, borderRadius: 10, background: clair ? 'rgba(255,255,255,.14)' : 'var(--tile-bg)' })

export default function Loading() {
  return (
    <MfPage>
      <InlineStyle css={OUTILS_CSS} />
      <div className="mf-g21 ot-rv" aria-busy="true" aria-label="Chargement">
        <div className="mf-c mf-hero" style={{ minHeight: 320 }}><div style={{ display: 'grid', gap: 18 }}><i style={barre('46%', 16, true)} /><i style={barre('62%', 72, true)} /><i style={barre('78%', 16, true)} /></div><i style={{ ...barre('100%', 84, true), borderRadius: 16 }} /></div>
        <div className="mf-c">{[96, 62, 62].map((h, i) => <i key={i} style={{ ...barre('100%', h), borderRadius: 18 }} />)}</div>
      </div>
      <div className="mf-g2" aria-hidden="true">{[0, 1].map(i => <div key={i} className="mf-c"><i style={barre('54%', 22)} /><i style={{ ...barre('100%', 120), borderRadius: 16 }} /></div>)}</div>
    </MfPage>
  )
}
