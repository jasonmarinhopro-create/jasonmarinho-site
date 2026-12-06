// Bas de « Ma fiche » (06/12/2026, Jason) : liens vers les pages « Parrainage »
// et « Mes avis » de l'espace pro (les encadrés complets y ont déménagé).
import Link from 'next/link'
import { Gift, SealCheck, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { METIERS, type ProKind } from '@/lib/pros/metiers'

export default function AvisEtParrainage({ kind, ficheId, apercu }: { kind: ProKind; ficheId: string; apercu?: boolean }) {
  const base = METIERS[kind].espace
  const q = apercu ? `?id=${ficheId}` : ''
  const liens = [
    { href: `${base}/parrainage${q}`, Icon: Gift, titre: 'Parrainage', texte: 'Invite un pro : 20 % de réduction sur ton renouvellement par filleul.' },
    { href: `${base}/avis${q}`, Icon: SealCheck, titre: 'Mes avis', texte: 'Tes avis vérifiés, ta note moyenne et tes réponses.' },
  ]
  return (
    <div style={{ padding: '0 var(--dash-page-px) 40px', width: '100%', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 12 }}>
      {liens.map(({ href, Icon, titre, texte }) => (
        <Link key={href} href={href} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', borderRadius: 16, border: '1px solid var(--border)', background: 'var(--surface)', textDecoration: 'none', minWidth: 0 }}>
          <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', color: 'var(--accent-text)' }}><Icon size={20} weight="duotone" /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontFamily: 'var(--font-fraunces), serif', fontSize: 18, color: 'var(--text)' }}>{titre}</span>
            <span style={{ display: 'block', fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.5 }}>{texte}</span>
          </span>
          <ArrowRight size={18} color="var(--accent-text)" />
        </Link>
      ))}
    </div>
  )
}
