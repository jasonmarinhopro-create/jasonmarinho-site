import { getProfile } from '@/lib/queries/profile'
import { parisToday } from '@/lib/stripe/deposit-window'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import LogementDetail from './LogementDetail'
import TitleSetter from '@/components/layout/TitleSetter'
import SibaConfigCard from '@/components/logements/SibaConfigCard'
import { getLogementIcalStatus } from '../actions'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { loadFinances } from '@/lib/finances/load'
import { inScope, periodOf, totaux } from '@/lib/finances/engine'
import { normalizeIcalUrl } from '@/lib/menage/ical-occupations'

export default async function LogementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await getProfile()
  if (!profile) return null

  const supabase = await createClient()

  // Logement + contracts en parallèle : tous deux n'ont besoin que de `id`.
  // sejours doit attendre logement.nom (pas encore de logement_id sur sejours).
  const [
    { data: logement, error: logementError },
    { data: contractsByLogementId },
  ] = await Promise.all([
    supabase
      .from('logements')
      .select('*')
      .eq('id', id)
      .eq('user_id', profile.userId)
      .single(),
    supabase
      .from('contracts')
      .select('id, statut, date_arrivee, date_depart, montant_loyer, locataire_prenom, locataire_nom')
      .eq('user_id', profile.userId)
      .eq('logement_id', id),
  ])

  if (logementError || !logement) notFound()

  // Séjours rattachés (matching par nom, logement_id n'existe pas encore sur sejours)
  // + statut iCal + liste voyageurs pour la modale rapide (en parallèle, indépendants)
  // Réservations Airbnb / Booking / Vrbo de CE logement (flux reliés par
  // l'URL iCal de la fiche), depuis le 1er janvier : prochains séjours et taux
  // d'occupation de la fiche (avant : seuls les séjours saisis à la main).
  const today = parisToday()
  const logementUrls = new Set(
    [logement.ical_airbnb, logement.ical_booking, logement.ical_vrbo, logement.ical_autre]
      .map((u: string | null) => normalizeIcalUrl(u)).filter(Boolean),
  )
  const [{ data: sejours }, icalStatus, { data: allVoyageurs }, { data: feeds }, fin] = await Promise.all([
    supabase
      .from('sejours')
      .select('id, voyageur_id, logement, date_arrivee, date_depart, montant, contrat_statut, contrat_date_signature, contrat_lien, voyageurs(id, prenom, nom, email, telephone)')
      .eq('user_id', profile.userId)
      .eq('logement', logement.nom)
      .is('annule_at', null)
      .order('date_arrivee', { ascending: false }),
    getLogementIcalStatus(id),
    supabase
      .from('voyageurs')
      .select('id, prenom, nom, email, telephone')
      .eq('user_id', profile.userId)
      .order('nom'),
    supabase.from('ical_feeds').select('id, url, name').eq('user_id', profile.userId),
    loadFinances(),
  ])
  // Même calcul que « Mon argent », limité à ce logement
  const scope = { logement: { id, nom: logement.nom } }
  const an = periodOf('annee', today)
  const t = fin && totaux(fin.allLines.filter(x => inScope(x, scope)), fin.allCharges.filter(x => inScope(x, scope)), [], an.start, an.end, today)
  const myFeeds = (feeds ?? []).filter(f => logementUrls.has(normalizeIcalUrl(f.url)))
  const { data: events } = myFeeds.length
    ? await supabase
        .from('ical_events')
        .select('id, feed_id, title, description, start_date, end_date')
        .eq('user_id', profile.userId)
        .in('feed_id', myFeeds.map(f => f.id))
        .gte('end_date', `${today.slice(0, 4)}-01-01`)
        .limit(500)
    : { data: [] }
  const icalResas = icalReservationsForDisplay([logement], myFeeds, events ?? [])
    .map(r => ({ id: r.id, label: r.label, platform: r.platform, dateArrivee: r.dateArrivee, dateDepart: r.dateDepart }))

  // Supabase retourne voyageurs sous forme d'array (relation 1-1), on aplatit
  const sejoursList = ((sejours ?? []) as any[]).map(s => ({
    ...s,
    voyageurs: Array.isArray(s.voyageurs) ? (s.voyageurs[0] ?? null) : (s.voyageurs ?? null),
  })) as Array<{
    id: string
    voyageur_id: string
    logement: string | null
    date_arrivee: string
    date_depart: string
    montant: number | null
    contrat_statut: string | null
    contrat_date_signature: string | null
    contrat_lien: string | null
    voyageurs: { id: string; prenom: string; nom: string; email: string | null; telephone: string | null } | null
  }>

  return (
    <>
      <TitleSetter title={logement.nom ?? 'Logement'} />
      <LogementDetail
        logement={logement as any}
        sejours={sejoursList}
        contractsCount={contractsByLogementId?.length ?? 0}
        icalStatus={icalStatus}
        voyageurs={allVoyageurs ?? []}
        today={today}
        icalResas={icalResas}
        nbLogements={fin?.logements.length ?? 2}
        bilan={t ? { recu: t.revenus, reste: t.benefice } : null}
        sideExtra={logement.pays === 'PT' ? (
        // Config SIBA accessible EN AMONT (avant, uniquement via le modal
        // d'une déclaration en attente, impossible si le widget est vide)
        <SibaConfigCard
          logementId={logement.id}
          configured={!!(logement.siba_unidade && logement.siba_chave)}
          initial={{
            siba_unidade: logement.siba_unidade ?? '',
            siba_estabelecimento: logement.siba_estabelecimento ?? '00',
            siba_chave: logement.siba_chave ?? '',
            siba_abreviatura: logement.siba_abreviatura ?? '',
            siba_localidade: logement.siba_localidade ?? '',
            siba_codigo_postal: logement.siba_codigo_postal ?? '',
            siba_zona_postal: logement.siba_zona_postal ?? '',
            siba_telefone: logement.siba_telefone ?? '',
            siba_auto_envoi: logement.siba_auto_envoi ?? true,
          }}
        />
        ) : null}
      />
    </>
  )
}
