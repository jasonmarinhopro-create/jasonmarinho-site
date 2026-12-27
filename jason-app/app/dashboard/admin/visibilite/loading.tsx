import Attente from '../_trafic/Attente'
import InlineStyle from '@/components/ui/InlineStyle'
import { TF_CSS } from '../_trafic/trafic-css'

// Première ouverture : ce squelette. Ensuite, `Attente`
// montre la rubrique avec les données déjà reçues.
export default function TraficLoading() {
  return <Attente><Squelette /></Attente>
}

// Squelette commun de Trafic & SEO : une grande carte, puis les autres.
function Squelette() {
  return (
    <>
      <InlineStyle css={TF_CSS} />
      <div className="tf" aria-busy="true" aria-label="Chargement">
        <div className="tf-main">
          {[0, 1].map(r => [6, 3, 3].map((l, i) => <div key={`${r}-${i}`} className={`tf-c tf-${l}`} style={{ ...pulse, minHeight: 320 }} />))}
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
