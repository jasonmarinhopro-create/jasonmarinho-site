// Bandeau en haut de l'espace d'un pro vu par l'admin
import Link from 'next/link'
import { ArrowLeft, EyeSlash, PencilSimple } from '@phosphor-icons/react/dist/ssr'

export default function BarreApercu({ nom, fiche, liste }: { nom: string; fiche: string; liste: string }) {
  const lien: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600, color: 'var(--accent-text)', textDecoration: 'none', whiteSpace: 'nowrap' }
  return (
    <div style={{ padding: '20px var(--dash-page-px) 0', marginBottom: -10 }}>
      <section className="jm-block" aria-label="Vue admin" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 20px', padding: '14px 20px' }}>
        <EyeSlash size={20} color="var(--accent-text)" />
        <div style={{ flex: '1 1 260px', minWidth: 0, fontSize: 14, lineHeight: 1.45, color: 'var(--text-2)' }}>
          <b style={{ color: 'var(--text)' }}>Tu vois l’espace de {nom}</b><br />
          Lecture seule. Noms, coordonnées et messages des hôtes masqués.
        </div>
        <Link href={fiche} prefetch={false} style={lien}><PencilSimple size={15} weight="bold" /> Corriger sa fiche</Link>
        <Link href={liste} prefetch={false} style={lien}><ArrowLeft size={15} weight="bold" /> Tous les pros</Link>
      </section>
    </div>
  )
}
