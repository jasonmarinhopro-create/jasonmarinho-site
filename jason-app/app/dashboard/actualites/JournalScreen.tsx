// Le journal de l'hôte (24/12/2026, maquette validée par Jason : « l'idée 1 »).
// Les espaces des pros gardent leur page (components/actualites/ActualitesScreen).
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { getCachedPublishedActualites } from '@/lib/queries/cache'
import { forAudience } from '@/lib/actualites/audience'
import { composerJournal, datesARetenir, reunirSujets } from '@/lib/actualites/journal'
import { annoncesDuJour } from '@/lib/actualites/annonces'
import { getFounderRemaining } from '@/lib/stripe/founder-seats'
import VeilleTabBar from '@/components/actualites/VeilleTabBar'
import InlineStyle from '@/components/ui/InlineStyle'
import { CANAL_CSS } from '@/app/dashboard/calendrier/cal-css'
import { RESA_CSS } from '@/app/dashboard/reservations/resa-css'
import { JOURNAL_CSS } from './journal-css'
import JournalView from './JournalView'

/** Titres envoyés à un compte gratuit : de quoi remplir les rubriques */
const TITRES_GRATUITS = 60

export default async function JournalScreen() {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  const userId = profile?.userId ?? null
  const gratuit = (profile?.plan ?? 'decouverte') === 'decouverte'
  const vide = Promise.resolve({ data: [] as never[] })

  const [articles, { data: lues }, { data: favoris }, { data: logements }, { data: coches }] = await Promise.all([
    getCachedPublishedActualites(),
    userId ? supabase.from('user_actualite_reads').select('actualite_id').eq('user_id', userId) : vide,
    userId ? supabase.from('user_actualite_favorites').select('actualite_id').eq('user_id', userId) : vide,
    userId ? supabase.from('logements').select('adresse').eq('user_id', userId) : vide,
    // Coches de l'hôte (migration 20261224_239) : rien tant qu'elle manque
    userId ? supabase.from('journal_coches').select('cle, etat').eq('user_id', userId).order('created_at', { ascending: false }).limit(1000) : vide,
  ])

  const prix = gratuit && (await getFounderRemaining()) === 0 ? '38,98 €' : '19,98 €'
  const maintenant = Date.now()
  const jour = new Date(maintenant).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
  const adresses = (logements ?? []).map((l: { adresse: string | null }) => l.adresse ?? '').filter(Boolean)
  const gardees = (favoris ?? []).map((f: { actualite_id: string }) => f.actualite_id)
  const liste = reunirSujets(forAudience(articles, 'hote'))
  const toutes = composerJournal(liste, { gratuit, gardees: new Set(gardees), adresses, maintenant })
  const nouvelles = gratuit ? toutes.filter((n, i) => i < TITRES_GRATUITS || !n.ferme) : toutes

  return (
    <>
      <VeilleTabBar />
      <InlineStyle css={CANAL_CSS + RESA_CSS + JOURNAL_CSS} />
      <JournalView
        nouvelles={nouvelles}
        dates={gratuit ? [] : datesARetenir(liste, adresses, jour)}
        gratuit={gratuit}
        prix={prix}
        jour={jour}
        lues={(lues ?? []).map((r: { actualite_id: string }) => r.actualite_id)}
        gardees={gardees}
        coches={coches ?? []}
        annonces={annoncesDuJour(jour, 9)}
      />
    </>
  )
}
