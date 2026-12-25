import Link from 'next/link'
import { ArrowRight, House, UploadSimple } from '@phosphor-icons/react/dist/ssr'
import { MfPage, Tete } from '@/components/mf/mf'
import { PremierMontant } from '../revenus/petits'

/** Mes finances sans aucun chiffre (25/12/2026) : le même écran pour Mon argent, Remplissage et Impôts */
export default function CompteNeuf({ logementNom, today, children }: { logementNom: string | null; today: string; children?: React.ReactNode }) {
  return (
    <MfPage>
      <section className="mf-c mf-hero mf-neuf">
        <h1>Combien ton logement te laisse vraiment ?</h1>
        {logementNom ? (
          <>
            <p>Écris ce que t&apos;a payé ton dernier voyageur. Le reste se remplit avec tes réservations.</p>
            <PremierMontant logementNom={logementNom} today={today} />
            <Link prefetch={false} href="/dashboard/finances/journal?importer=1" className="mf-lk" style={{ alignSelf: 'center' }}><UploadSimple size={16} />J&apos;ai un relevé Airbnb ou Booking</Link>
          </>
        ) : (
          <>
            <p>Ajoute d&apos;abord ton logement : ses réservations et ses dépenses se rangeront ici.</p>
            <Link href="/dashboard/logements?new=1" prefetch={false} className="mf-cta y"><House size={16} weight="bold" />Ajouter mon logement</Link>
          </>
        )}
      </section>
      <div className="mf-g2">
        <section className="mf-c"><Tete t="Tu commences tout juste ?" /><small>Estime ce que ton logement peut rapporter dans ta ville.</small><Link href="/dashboard/calculateurs#revenus" className="mf-lk">Faire l&apos;estimation<ArrowRight size={15} /></Link></section>
        <section className="mf-c"><Tete t="Une dépense à noter ?" /><small>Lit, linge, travaux : garde la trace dès maintenant, même avant ton premier voyageur.</small><Link prefetch={false} href="/dashboard/finances/journal" className="mf-lk">Noter une dépense<ArrowRight size={15} /></Link></section>
      </div>
      {children}
    </MfPage>
  )
}
