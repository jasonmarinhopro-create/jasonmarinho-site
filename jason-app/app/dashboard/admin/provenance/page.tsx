import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { loadProvenance } from '@/lib/acquisition/load'
import { perfTimer } from '@/lib/perf/server-timing'
import { isPrivateChannel } from '@/lib/acquisition/rules'
import { loadNewsletterTab } from '@/lib/newsletter/stats'
import { loadGroupStats } from '@/lib/acquisition/groupes-load'
import { EDITIONS, type Edition } from '@/lib/newsletter/editions'
import { loadTrafic } from '@/lib/visibility/trafic-load'
import { parseProvRub } from '@/lib/visibility/trafic'
import { parseDuree } from '@/lib/visibility/semaines'
import { parisToday } from '@/lib/stripe/deposit-window'
import Cadre, { Alerte } from '../_trafic/Cadre'
import { cadreDe } from '../_trafic/cadre-data'
import RubriqueVue from '../_trafic/RubriqueVue'
import Direct from '../_trafic/Direct'
import { OutilsLiens, DerniersInscrits } from '../_trafic/Outils'
import NewsletterTab from './NewsletterTab'
import GroupesTab from './GroupesTab'
import MessagesPrivesTab from './MessagesPrivesTab'

// Trafic & SEO (26/12/2026) : rubriques En direct, Inscrits, Groupes, Messages
// privés, Liens suivis et La lettre. Mêmes adresses qu'avant (?onglet=…).
export const metadata = { title: 'Trafic & SEO, Admin' }
export const dynamic = 'force-dynamic'
// La lettre : statistiques Brevo et composition de la prochaine
export const maxDuration = 60

export default async function ProvenancePage({ searchParams }: { searchParams: { periode?: string; onglet?: string; edition?: string; voir?: string } }) {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  if (profile.role !== 'admin') redirect('/dashboard')

  const rub = parseProvRub(searchParams.onglet)
  const duree = parseDuree(searchParams.periode)
  const edition: Edition = (EDITIONS as string[]).includes(searchParams.edition ?? '') ? (searchParams.edition as Edition) : 'hote'
  const t = perfTimer('/dashboard/admin/provenance')
  const [d, prov, lettre, groupes] = await Promise.all([
    loadTrafic(duree, parisToday()),
    rub === 'newsletter' || rub === 'groupes' ? null : loadProvenance(30, { frais: rub === 'direct' }),
    rub === 'newsletter' ? loadNewsletterTab({ edition, voir: searchParams.voir ?? null }) : null,
    rub === 'groupes' ? loadGroupStats() : null,
  ])
  t.done()
  const r = d.rubriques[rub]

  return (
    <Cadre c={cadreDe(d)} rub={rub}>
      {prov?.missingMigration && <Alerte>La migration 20261010_126_provenance.sql manque : les liens suivis ne peuvent pas être créés.</Alerte>}
      {r && <RubriqueVue key={`${rub}-${duree}`} r={r} duree={duree} conseil={d.conseils.find(c => c.rub === rub)} />}
      {rub === 'direct' && prov && <Direct t={prov.today} />}
      {rub === 'inscrits' && prov && <DerniersInscrits report={prov.report} />}
      {rub === 'liens' && prov && <OutilsLiens links={prov.report.links} />}
      {rub === 'groupes' && groupes && <div className="tf-outil"><GroupesTab stats={groupes} /></div>}
      {rub === 'messages' && prov && (
        <div className="tf-outil"><MessagesPrivesTab periodLabel="30 derniers jours"
          stats={prov.report.links.filter(l => isPrivateChannel(l.channel)).map(l => ({ code: l.code, clicks: l.clicks, clicksTotal: l.clicksTotal, visitors: l.visitors, signups: l.signups.map(s => ({ id: s.id, name: s.name })) }))} /></div>
      )}
      {rub === 'newsletter' && lettre && <div className="tf-outil"><NewsletterTab data={lettre} edition={edition} periode={duree} /></div>}
    </Cadre>
  )
}
