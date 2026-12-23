// L'espace d'un pro vu par l'admin (?id=) : les mêmes pages que le pro, avec ses
// vrais chiffres, sans nom, coordonnée ni message d'hôte (lib/pros/masque.ts).
import { redirect } from 'next/navigation'
import { METIERS, type ProKind } from '@/lib/pros/metiers'
import { ficheApercu, contactsApercu, clientsApercu, docsApercu, ownerApercu, type FicheApercu } from '@/lib/pros/apercu'
import { BILLING_BASE, loadBillingProfile } from '@/lib/pros/billing-server'
import { getServiceClient } from '@/lib/supabase/service'
import { loadProWeek } from '@/lib/menage/pro-week'
import { parisToday, addDaysIso } from '@/lib/stripe/deposit-window'
import ProAccueil from '@/components/pros/accueil/ProAccueil'
import DemandesRecues from '@/components/pros/DemandesRecues'
import ClientsCrm from '@/components/pros/ClientsCrm'
import BillingHub from '@/components/pros/billing/BillingHub'
import { GUIDE } from '@/components/pros/billing/BillingPages'
import TrouverClientsPage from '@/components/pros/TrouverClientsPage'
import ActualitesScreen from '@/components/actualites/ActualitesScreen'
import PlanningMenage from '@/app/dashboard/ma-fiche-menage/planning/PlanningMenage'
import BarreApercu from './BarreApercu'
import GardeApercu from './GardeApercu'
import { lectureSeule } from './lecture-seule'

type PageApercu = 'accueil' | 'demandes' | 'clients' | 'devis' | 'planning' | 'trouver-des-clients' | 'actualites'

const cadre = (n: React.ReactNode) => <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>{n}</div>

async function contenu(kind: ProKind, page: PageApercu, fiche: FicheApercu) {
  switch (page) {
    case 'accueil': return <ProAccueil kind={kind} apercu={fiche} />
    case 'trouver-des-clients': return <TrouverClientsPage kind={kind} apercu={fiche} />
    case 'actualites': return <ActualitesScreen audience={METIERS[kind].slug} />
    case 'demandes': return cadre(
      <DemandesRecues contacts={await contactsApercu(kind, fiche.id)} gratuit={fiche.tier === 'gratuit'} onUpdateStatus={lectureSeule} onUpdateNotes={lectureSeule}
        onDelete={lectureSeule} onAddToClients={lectureSeule} espace={METIERS[kind].espace} />)
    case 'clients': return cadre(
      <ClientsCrm clients={await clientsApercu(kind, fiche.id)} docs={[]} demandes={[]} avis={[]} today={parisToday()} espace={METIERS[kind].espace} signature=""
        onCreate={lectureSeule} onUpdate={lectureSeule} onDelete={lectureSeule} onImport={lectureSeule} onRecontacte={lectureSeule} metier={METIERS[kind].slug as never} />)
    case 'devis': {
      const [docs, { profile, saved }] = await Promise.all([docsApercu(kind, fiche.id), loadBillingProfile(kind, ownerApercu(fiche), getServiceClient())])
      return <BillingHub kind={kind} base={BILLING_BASE[kind]} guideHref={GUIDE[kind]} docs={docs} profile={profile} profileSaved={saved} today={parisToday()} tableMissing={false} />
    }
    case 'planning': {
      const today = parisToday()
      const w = await loadProWeek(addDaysIso(today, -1), addDaysIso(today, 13), { apercuUserId: fiche.user_id ?? '' })
      return cadre(
        <PlanningMenage today={today} annuaire={null}
          clients={w.hotes.map((h, i) => ({ linkId: `h${i + 1}`, hostId: `h${i + 1}`, label: h.label, expired: h.expired }))}
          slots={w.slots.map(s => ({
            id: s.id, hostId: s.manuel ? '' : s.id.split('-')[0], manuel: s.manuel ? { id: s.id, hebdo: false } : undefined, clientLabel: s.client, date: s.date, startTime: s.start, endTime: s.end, logementName: s.logement,
            adresse: null, notes: null, sameDay: s.sameDay, prochainCheckIn: null, fraisMenage: null, done: s.done ? { byMe: false, note: null, photoUrls: [] } : null,
          }))} />)
    }
  }
}

export default async function ApercuPro({ kind, id, page }: { kind: ProKind; id: string; page: PageApercu }) {
  const m = METIERS[kind]
  const fiche = await ficheApercu(kind, id)
  if (!fiche) redirect(`${m.espace}/${page}`)
  const nom = String(fiche.pseudo || fiche.full_name || 'ce pro')
  return (
    <>
      <BarreApercu nom={nom} fiche={`${m.espace}?id=${fiche.id}`} liste={`/dashboard/admin/${kind === 'photographer' ? 'photographes' : m.slug}`} />
      <GardeApercu espace={m.espace} id={fiche.id} bloquer={page !== 'accueil' && page !== 'actualites'}>{await contenu(kind, page, fiche)}</GardeApercu>
    </>
  )
}
