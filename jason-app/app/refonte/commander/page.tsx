// Commande d'une refonte d'annonce : lien, prénom, e-mail, accord, puis Stripe.
import type { Metadata } from 'next'
import { offreActuelle } from '@/lib/refonte/serveur'
import { lireLien, PLACES } from '@/lib/refonte/regles'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import Cadre from '../Cadre'
import Commander from './Commander'

export const dynamic = 'force-dynamic'
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ quoi?: string }> }): Promise<Metadata> {
  return { title: `${(await searchParams).quoi === 'creation' ? 'Créer' : 'Refaire'} mon annonce · Guidhôte`, robots: { index: false, follow: false } }
}

export default async function Page({ searchParams }: { searchParams: Promise<{ lien?: string; de?: string; annule?: string; quoi?: string }> }) {
  const [sp, o] = [await searchParams, await offreActuelle()]
  const creation = sp.quoi === 'creation'
  // Membre connecté : même adresse que son compte, pour retrouver sa commande dans son espace
  const moi = sp.de === 'app' ? await getAuthIdentity().catch(() => null) : null
  return (
    <Cadre etroit droite={<span style={{ display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'flex-end' }}><a href="/refonte/retrouver">Ma commande</a><a href={`https://guidhote.fr/services/${creation ? 'creation' : 'refonte'}-annonce-airbnb`}>Voir l’offre</a></span>}>
      {o.ouvert
        ? <Commander creation={creation} prix={o.prix} restantes={o.tarif === 'lancement' ? o.restantes : null} places={PLACES} lien={lireLien(sp.lien) ?? ''} source={String(sp.de ?? '')} annule={sp.annule === '1'} email={moi?.email ?? ''} />
        : <section className="rf-c"><h1>Les commandes ne sont <em>pas ouvertes</em></h1><p className="rf-t">En attendant, note ton annonce gratuitement : tu sauras déjà quoi corriger en premier.</p><a className="rf-b" href="https://guidhote.fr/services/analyse-annonce-airbnb">Analyser mon annonce</a></section>}
    </Cadre>
  )
}
