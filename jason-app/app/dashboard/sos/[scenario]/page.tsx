import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr'
import InlineStyle from '@/components/ui/InlineStyle'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { loadMessagesData } from '@/lib/messages/load'
import { entree } from '@/lib/messages/compose'
import { parisToday, addDaysIso } from '@/lib/stripe/deposit-window'
import { CHANNELS, SOS_SCENARIOS, type Channel } from '@/lib/sos/scenarios'
import { PARCOURS, VERIFIE_LE, sejoursPour, type SejourSOS } from '@/lib/sos/parcours'
import { SOS_CSS } from '@/components/sos/sos-css'
import SOSParcours from '@/components/sos/SOSParcours'

export const metadata = { title: 'SOS Hôte' }

// SOS Hôte, version 2 (28/12/2026) : une étape par écran, messages remplis
// avec le séjour en cours. Contenu : lib/sos/parcours.ts.
export default async function ScenarioPage({ params, searchParams }: { params: { scenario: string }; searchParams: { canal?: string } }) {
  const profile = await getProfile()
  if (!profile) redirect('/auth/login')
  const def = SOS_SCENARIOS.find(s => s.slug === params.scenario)
  if (!def) notFound()
  if (profile.plan === 'decouverte' && profile.role !== 'admin') redirect(`/dashboard/abonnement?source=sos-${def.slug}`)

  const today = parisToday()
  let sejours: SejourSOS[] = []
  if (def.moment !== 'aucun') {
    // Une urgence s'affiche toujours : sans séjours si la lecture échoue
    try {
      const d = await loadMessagesData(await createClient(), profile.userId, today)
      sejours = sejoursPour(def.moment, d.stays.map(s => {
        const l = d.logements.find(x => x.nom.trim().toLowerCase() === s.logementNom.toLowerCase()) ?? null
        return { cle: s.key, prenom: s.prenom ?? null, tel: s.tel ?? null, logement: s.logementNom, canal: s.platform as Channel, arrivee: s.dateArrivee, depart: s.dateDepart, heureDepart: l?.heure_depart ?? null, entree: def.slug === 'voyageur-n-entre-pas' ? entree(l, 'fr') : null }
      }), today, n => addDaysIso(today, -n))
    } catch { sejours = [] }
  }
  const c = searchParams.canal as Channel
  const parcours = PARCOURS[def.slug]

  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <InlineStyle css={SOS_CSS} />
      <Link href="/dashboard" className="so-back" style={{ alignSelf: 'flex-start', minHeight: 24 }}><ArrowLeft size={15} /> Accueil</Link>
      <SOSParcours key={def.slug} slug={def.slug} titre={def.title} parcours={parcours} canaux={def.channels} canalInitial={CHANNELS.includes(c) && def.channels.includes(c) ? c : null} sejours={sejours} today={today} />
      <p className="so-n" style={{ margin: '4px 0 0' }}>
        Loi, délais et numéros vérifiés le {new Date(VERIFIE_LE + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })}. Ce guide ne remplace pas un avocat.
        {parcours.sources && <> Sources : {parcours.sources.map((x, i) => <span key={x.href}>{i > 0 && ', '}<a href={x.href} target="_blank" rel="noopener noreferrer">{x.nom}</a></span>)}.</>}
      </p>
    </div>
  )
}
