import { getServiceClient } from '@/lib/supabase/service'
import { redirect } from 'next/navigation'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { getProfile } from '@/lib/queries/profile'
import { perfTimer } from '@/lib/perf/server-timing'
import MaFichePhotographe from './MaFichePhotographe'
import type { ViewsTrend } from '@/lib/pros/views'
import { getViewsTrendCached } from '@/lib/pros/views-cached'
import { Suspense } from 'react'
import FicheVisibilite from '@/components/pros/FicheVisibilite'
import AvisEtParrainage from '@/components/pros/AvisEtParrainage'
import { SuiviActivitePanel } from '@/components/pros/SuiviActivite'
import { ProStatsTeaser, StatsTeaserSkeleton } from '@/components/pros/stats/StatsTeaser'

export const metadata = { title: 'Ma fiche photographe' }
export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams?: Promise<{ id?: string; paid?: string; canceled?: string }>
}

export default async function Page({ searchParams }: PageProps) {
  const sp = await searchParams
  const previewId = sp?.id

  const timer = perfTimer('page /dashboard/ma-fiche-photographe')
  const user = await getAuthIdentity()
  if (!user) redirect('/auth/login?as=photographe')

  const admin = getServiceClient()
  // Multi-espaces : pas de strict role gating. L'accès se vérifie via la
  // présence d'une fiche rattachée au compte (sinon état vide). Seul l'aperçu
  // admin (?id=) est gardé. Rôle lu par getProfile (déjà chargé par le
  // layout) : avant, une requête profiles de plus avant la fiche.
  const isAdmin = previewId ? (await getProfile())?.role === 'admin' : false
  const isAdminPreview = !!previewId && isAdmin

  let photographer: any = null
  let viewsTrend: ViewsTrend | undefined
  if (isAdminPreview) {
    // Aperçu admin : fiche et vues du mois en même temps (l'id est connu)
    const [{ data }, trend] = await Promise.all([
      admin.from('photographers').select('*').eq('id', previewId).maybeSingle(),
      getViewsTrendCached('photographer', previewId!),
    ])
    photographer = data
    viewsTrend = trend
  } else {
    const { data } = await admin
      .from('photographers')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
    photographer = data
  }
  timer.mark('fiche')

  if (!photographer) {
    return (
      <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%', fontFamily: 'var(--font-outfit), sans-serif' }}>
        <div style={{ maxWidth: 640, margin: '40px auto 0', padding: 32, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, textAlign: 'center' as const }}>
          <h1 style={{ fontFamily: 'var(--font-fraunces), serif', fontSize: 22, marginBottom: 12 }}>
            {previewId ? 'Photographe introuvable' : 'Aucune fiche photographe'}
          </h1>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.7, fontSize: 14, marginBottom: 22 }}>
            {previewId
              ? `L'identifiant ${previewId} ne correspond à aucune fiche.`
              : <>Aucune fiche photographe n'est rattachée à ce compte. Cela peut arriver si le paiement Stripe a été annulé.</>
            }
          </p>
          {!previewId && (
            <a href="https://jasonmarinho.com/annuaires/photographes/inscription" style={{ display: 'inline-block', padding: '10px 18px', background: 'var(--accent-text)', color: 'var(--bg)', borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: 13.5 }}>
              Créer ma fiche
            </a>
          )}
        </div>
      </div>
    )
  }

  if (!viewsTrend) viewsTrend = await getViewsTrendCached('photographer', photographer.id)
  timer.mark('vues du mois')
  timer.done()
  const createdAt = new Date(photographer.created_at)
  const daysActive = Math.max(1, Math.floor((Date.now() - createdAt.getTime()) / 86400000))

  return (
    <>
      <FicheVisibilite fiche={photographer} />
      <MaFichePhotographe
        photographer={photographer}
        kpis={{
          views: photographer.views_count ?? 0,
          contacts: photographer.contacts_count ?? 0,
          clics: (photographer.portfolio_clicks_count ?? 0) + (photographer.instagram_clicks_count ?? 0),
          daysActive,
        }}
        isAdminPreview={isAdminPreview}
        paymentNotice={isAdminPreview ? null : sp?.paid ? 'paid' : sp?.canceled ? 'canceled' : null}
        viewsTrend={viewsTrend}
        statsSlot={
          <Suspense fallback={<StatsTeaserSkeleton />}>
            <ProStatsTeaser metier="photographe" fiche={photographer} db={admin} isAdminPreview={isAdminPreview} />
          </Suspense>
        }
        adminSlot={isAdminPreview ? (
          <Suspense fallback={null}>
            <SuiviActivitePanel kind="photographer" proId={photographer.id} />
          </Suspense>
        ) : null}
      />
      <AvisEtParrainage kind="photographer" ficheId={photographer.id} apercu={isAdminPreview} />
    </>
  )
}
