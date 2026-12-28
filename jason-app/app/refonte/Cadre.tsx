import InlineStyle from '@/components/ui/InlineStyle'
import { RF_CSS } from './css'

/** Cadre commun des pages publiques de la refonte */
export default function Cadre({ children, etroit, droite }: { children: React.ReactNode; etroit?: boolean; droite?: React.ReactNode }) {
  return (
    <main className="rf">
      <InlineStyle css={RF_CSS} />
      <div className="rf-top" style={etroit ? { maxWidth: 640 } : undefined}><b>Guidhôte</b>{droite}</div>
      <div className={etroit ? 'rf-w e' : 'rf-w'}>{children}</div>
    </main>
  )
}
