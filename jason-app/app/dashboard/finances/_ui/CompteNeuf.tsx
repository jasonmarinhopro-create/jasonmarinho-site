import Link from 'next/link'
import { ArrowRight, House, UploadSimple } from '@phosphor-icons/react/dist/ssr'
import { MfPage } from '@/components/mf/mf'
import PremierSejour from './PremierSejour'

/** Mes finances sans aucun chiffre (25/12/2026) : le résultat dès le premier montant */
export default function CompteNeuf({ logement, nom, today, titre, children }: {
  logement: { id: string; nom: string } | null
  /** Nom du logement, même sans fiche */
  nom: string | null
  today: string
  /** Sur les autres onglets : ce qui s'affichera ici */
  titre?: string
  children?: React.ReactNode
}) {
  return (
    <MfPage>
      {!nom ? (
        <section className="mf-c mf-hero mf-neuf">
          <h1>{titre ?? 'Que te laisse vraiment ton logement ?'}</h1>
          <p>Ajoute d&apos;abord ton logement : ses réservations et ses dépenses se rangeront ici.</p>
          <Link href="/dashboard/logements?new=1" prefetch={false} className="mf-cta y"><House size={16} weight="bold" />Ajouter mon logement</Link>
        </section>
      ) : titre ? (
        <section className="mf-c mf-hero mf-neuf">
          <h1>{titre}</h1><p>Il me faut un premier séjour avec son prix.</p>
          <Link href="/dashboard/finances/revenus" prefetch={false} className="mf-cta y">Écrire un montant</Link>
        </section>
      ) : (
        <>
          <PremierSejour logementNom={nom} logementId={logement?.id ?? null} today={today} />
          <Link prefetch={false} href="/dashboard/finances/journal?importer=1" className="mf-c" style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="mf-ic"><UploadSimple size={19} /></span>
            <span style={{ flex: 1, minWidth: 200 }}>Tu as déjà des séjours ? Ajoute ton relevé Airbnb ou Booking, je remplis tout.</span>
            <span className="mf-lk">Ajouter un relevé<ArrowRight size={15} /></span>
          </Link>
          <Link href="/dashboard/calculateurs#revenus" prefetch={false} className="mf-lk" style={{ alignSelf: 'center' }}>Pas encore de voyageur ? Estime ce que ton logement peut rapporter<ArrowRight size={15} /></Link>
        </>
      )}
      {children}
    </MfPage>
  )
}
