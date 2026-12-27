import Attente from '../_trafic/Attente'
import InlineStyle from '@/components/ui/InlineStyle'
import { TF_CSS } from '../_trafic/trafic-css'

// Première ouverture : ce squelette. Ensuite, `Attente` garde le menu en place et
// montre la rubrique avec les données déjà reçues.
export default function TraficLoading() {
  return <Attente><Squelette /></Attente>
}

// Squelette commun de Trafic & SEO : menu à gauche, quatre chiffres, deux listes.
function Squelette() {
  return (
    <>
      <InlineStyle css={TF_CSS} />
      <div className="tf" aria-busy="true" aria-label="Chargement">
        <div className="tf-c tf-attente-menu" style={pulse} />
        <div className="tf-main">
          <div className="tf-4k tf-12">{[0, 1, 2, 3].map(i => <div key={i} className="tf-c" style={{ ...pulse, minHeight: 138 }} />)}</div>
          {[0, 1].map(i => <div key={i} className="tf-c tf-6" style={{ ...pulse, minHeight: 330 }} />)}
          <div className="tf-c tf-12" style={{ ...pulse, minHeight: 220 }} />
        </div>
      </div>
    </>
  )
}

// La keyframe `shimmer` est définie dans globals.css
const pulse: React.CSSProperties = {
  background: 'linear-gradient(90deg, var(--panel-bg) 0%, var(--tile-bg) 50%, var(--panel-bg) 100%)',
  backgroundSize: '200% 100%', animation: 'shimmer 1.8s infinite var(--ease-smooth)',
}
