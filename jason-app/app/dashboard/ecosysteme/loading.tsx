// Squelette de la page Partenaires : mêmes blocs que PartenairesView
import { MfPage } from '@/components/mf/mf'

export default function Loading() {
  return (
    <MfPage>
      <div className="mf-c mf-hero" style={{ minHeight: 330 }} aria-busy="true" />
      <div className="mf-g2"><div className="mf-c" style={{ minHeight: 340 }} /><div className="mf-c" style={{ minHeight: 340 }} /></div>
    </MfPage>
  )
}
