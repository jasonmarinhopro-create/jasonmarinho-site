import InlineStyle from '@/components/ui/InlineStyle'
import { CANAL_CSS } from '@/app/dashboard/calendrier/cal-css'
import { RESA_CSS } from '@/app/dashboard/reservations/resa-css'
import { JOURNAL_CSS } from '@/app/dashboard/actualites/journal-css'
import { getCachedPublishedActualites } from '@/lib/queries/cache'
import { forAudience } from '@/lib/actualites/audience'
import { reunirSujets, titreNet } from '@/lib/actualites/journal'
import GuideUI, { type NouveauteFiche } from './GuideUI'
import { FICHES } from './GuideCards'
import ComparisonTable from './ComparisonTable'
import Resources from './Resources'

export const metadata = { title: 'Guide LCD, Guidhôte' }

export default async function GuidePage() {
  // Dernières actualités du sujet de chaque fiche (3 au plus)
  const limite = Date.now() - 45 * 86_400_000
  const nouveautes: Record<string, NouveauteFiche[]> = {}
  for (const a of reunirSujets(forAudience(await getCachedPublishedActualites(), 'hote'))) {
    if (!a.fiche || (nouveautes[a.fiche]?.length ?? 0) >= 3) continue
    const quand = a.published_at ?? a.created_at
    ;(nouveautes[a.fiche] ??= []).push({
      id: a.id, titre: titreNet(a.title), recent: Date.parse(quand) > limite,
      date: new Date(quand).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }),
    })
  }
  return (
    <>
      <InlineStyle css={CANAL_CSS + RESA_CSS + JOURNAL_CSS} />
      <GuideUI fiches={FICHES} nouveautes={nouveautes} tableau={<ComparisonTable />} documents={<Resources />} />
    </>
  )
}
