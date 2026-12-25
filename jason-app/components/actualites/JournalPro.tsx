// Le journal d'un métier (25/12/2026, maquette validée par Jason) : photographe,
// ménage, dépannage. Même page que le journal de l'hôte (JournalView), composée
// par lib/actualites/journal-pro.ts. Les pros voient tout.
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { getCachedPublishedActualites } from '@/lib/queries/cache'
import { datesARetenir } from '@/lib/actualites/journal'
import { composerJournalPro, DATES_MIN_PRO, listePro, RUBRIQUES_PRO, TITRES_PRO } from '@/lib/actualites/journal-pro'
import { datesPro } from '@/lib/actualites/dates-pro'
import { annoncesPro } from '@/lib/actualites/annonces-pro'
import type { MetierJournal } from '@/lib/actualites/detail'
import InlineStyle from '@/components/ui/InlineStyle'
import { CANAL_CSS } from '@/app/dashboard/calendrier/cal-css'
import { RESA_CSS } from '@/app/dashboard/reservations/resa-css'
import { JOURNAL_CSS } from '@/app/dashboard/actualites/journal-css'
import JournalView from '@/app/dashboard/actualites/JournalView'

export default async function JournalPro({ metier, apercu }: { metier: MetierJournal; apercu?: string }) {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  const userId = profile?.userId ?? null
  const vide = Promise.resolve({ data: [] as never[] })
  const [articles, { data: lues }, { data: favoris }, { data: coches }] = await Promise.all([
    getCachedPublishedActualites(),
    userId ? supabase.from('user_actualite_reads').select('actualite_id').eq('user_id', userId) : vide,
    userId ? supabase.from('user_actualite_favorites').select('actualite_id').eq('user_id', userId) : vide,
    userId ? supabase.from('journal_coches').select('cle, etat').eq('user_id', userId).order('created_at', { ascending: false }).limit(1000) : vide,
  ])

  const maintenant = Date.now()
  const jour = new Date(maintenant).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
  const gardees = (favoris ?? []).map((f: { actualite_id: string }) => f.actualite_id)
  const liste = listePro(articles, metier)

  return (
    <>
      <InlineStyle css={CANAL_CSS + RESA_CSS + JOURNAL_CSS} />
      <JournalView
        pro={{ titre: TITRES_PRO[metier], rubriques: RUBRIQUES_PRO, datesTrimestre: datesARetenir(liste, [], jour, datesPro(metier, jour, true), DATES_MIN_PRO) }}
        nouvelles={composerJournalPro(liste, { gardees: new Set(gardees), maintenant })}
        dates={datesARetenir(liste, [], jour, datesPro(metier, jour, false), DATES_MIN_PRO)}
        gratuit={false}
        prix=""
        jour={jour}
        lues={(lues ?? []).map((r: { actualite_id: string }) => r.actualite_id)}
        gardees={gardees}
        coches={coches ?? []}
        annonces={annoncesPro(metier, jour, apercu)}
      />
    </>
  )
}
