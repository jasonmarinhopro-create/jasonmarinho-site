// Page serveur « Mes statistiques », partagée par les espaces photographe et
// ménage (05/10/2026). Accès : propriétaire, ou admin avec ?id=.
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { unstable_cache } from 'next/cache'
import { ChartLineUp } from '@phosphor-icons/react/dist/ssr'
import { parisToday } from '@/lib/stripe/deposit-window'
import { perfTimer } from '@/lib/perf/server-timing'
import { loadProStats, proStatsPath, resolveProFiche } from '@/lib/visibility/pro-load'
import { parseProPeriod, type ProMetier } from '@/lib/visibility/pro-stats'
import { periodeChemin } from '@/lib/visibility/chemin'
import ProStatsView from './ProStatsView'

export default async function ProStatsPage({ metier, searchParams }: {
  metier: ProMetier
  searchParams?: { id?: string; periode?: string }
}) {
  const timer = perfTimer(`page ${proStatsPath(metier)}`)
  const previewId = searchParams?.id ?? null
  const resolved = await resolveProFiche(metier, previewId)
  timer.mark('fiche')
  if (resolved.status === 'login') redirect(`/auth/login?as=${metier}`)
  if (resolved.status === 'redirect') redirect(resolved.to)
  if (resolved.status === 'none') return <NoFiche metier={metier} preview={!!previewId} />

  // Gardé 5 min par fiche, période et jour (10/11/2026) : la page faisait ~14
  // lectures (visites de la fiche et de sa ville, vues, clics, demandes,
  // Google) à chaque ouverture et à chaque changement de période. Accès vérifié
  // juste avant (propriétaire ou admin) ; un résultat incomplet (Google ou
  // visites en erreur) n'est jamais gardé.
  const periodKey = parseProPeriod(searchParams?.periode)
  const today = parisToday()
  const run = () => loadProStats({
    metier,
    fiche: resolved.fiche,
    db: resolved.db,
    periodKey,
    today,
    // Semaines entières : les barres additionnées donnent le total
    period: periodeChemin(periodKey, today),
    googlePeriod: periodeChemin(periodKey, today, true),
    isAdminPreview: resolved.isAdminPreview,
    isAdmin: resolved.isAdmin,
  })
  const key = ['pro-stats-v2', metier, resolved.fiche.id, periodKey, today, String(resolved.isAdminPreview), String(resolved.isAdmin)]
  // Résultat incomplet (Google ou visites en erreur) : jamais dans le cache de
  // 5 min, mais gardé 1 min en mémoire (18/11/2026). Avant, chaque ouverture
  // refaisait alors ses 16 à 22 lectures tant que Google restait en erreur.
  const memoKey = key.join('|')
  const memo = partialMemo.get(memoKey)
  if (memo && Date.now() - memo.at < PARTIAL_TTL_MS) {
    timer.mark('statistiques')
    timer.done()
    return <ProStatsView data={memo.data} basePath={proStatsPath(metier)} previewId={resolved.isAdminPreview ? resolved.fiche.id : null} />
  }
  let partial: Awaited<ReturnType<typeof loadProStats>> | null = null
  const data = await unstable_cache(
    async () => {
      const d = await run()
      if (d.google.status === 'error' || d.visits.adminError || d.google.adminError) { partial = d; throw new Error('stats-partielles') }
      return d
    },
    key,
    { revalidate: 1800, tags: [`pro-stats:${resolved.fiche.id}`] },
  )().catch(async () => {
    const d = partial ?? await run()
    if (partialMemo.size > 200) partialMemo.clear()
    partialMemo.set(memoKey, { at: Date.now(), data: d })
    return d
  })
  timer.mark('statistiques')
  timer.done()

  return <ProStatsView data={data} basePath={proStatsPath(metier)} previewId={resolved.isAdminPreview ? resolved.fiche.id : null} />
}

const PARTIAL_TTL_MS = 5 * 60_000
const partialMemo = new Map<string, { at: number; data: Awaited<ReturnType<typeof loadProStats>> }>()

function NoFiche({ metier, preview }: { metier: ProMetier; preview: boolean }) {
  const photo = metier === 'photographe'
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
      <div style={{ maxWidth: 560, margin: '40px auto 0', padding: '32px 28px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, textAlign: 'center' }}>
        <span style={{ width: 52, height: 52, borderRadius: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-bg)', color: 'var(--accent-text)', border: '1px solid var(--accent-border)', marginBottom: 14 }}>
          <ChartLineUp size={26} weight="duotone" />
        </span>
        <h1 style={{ fontFamily: 'var(--font-fraunces), serif', fontSize: 24, fontWeight: 400, margin: '0 0 10px', color: 'var(--text)' }}>
          {preview ? 'Fiche introuvable' : 'Crée ta fiche'}
        </h1>
        <p style={{ color: 'var(--text-2)', lineHeight: 1.65, fontSize: 14.5, margin: '0 0 22px' }}>
          {preview
            ? 'Cet identifiant ne correspond à aucune fiche.'
            : `Tes statistiques s'affichent ici dès que ta fiche ${photo ? 'photographe' : metier === 'depannage' ? 'dépannage' : 'équipe de ménage'} est dans l'annuaire : qui la voit, d'où, et ce que Google en montre.`}
        </p>
        {!preview && (
          <Link href={`/dashboard/creer-fiche-${metier}`} style={{ display: 'inline-flex', padding: '12px 20px', background: 'var(--accent-text)', color: 'var(--bg)', borderRadius: 12, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
            Créer ma fiche
          </Link>
        )}
      </div>
    </div>
  )
}
