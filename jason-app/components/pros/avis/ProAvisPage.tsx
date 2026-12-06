// Page « Mes avis » de l'espace pro (06/12/2026, Jason) : note moyenne, nombre
// d'avis, liste avec une réponse publique par avis, lien vers la fiche publique.
// Accès : propriétaire de la fiche, ou admin avec ?id= (aperçu en lecture seule).
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { SealCheck, ArrowSquareOut, Star } from '@phosphor-icons/react/dist/ssr'
import HubHero, { HeroEm, heroCard, heroCta } from '@/components/dashboard/HubHero'
import { resolveProFiche, proPublicUrl } from '@/lib/visibility/pro-load'
import type { ProMetier } from '@/lib/visibility/pro-stats'
import { avisDuPro } from '@/lib/avis/serveur'
import { resumeAvis, noteFr } from '@/lib/avis/affichage'
import { KIND_DE_METIER } from '@/lib/demandes/metier-kind'
import { METIERS } from '@/lib/pros/metiers'
import AvisRecus from '../AvisRecus'

export default async function ProAvisPage({ metier, searchParams }: { metier: ProMetier; searchParams?: { id?: string } }) {
  const r = await resolveProFiche(metier, searchParams?.id ?? null)
  if (r.status === 'login') redirect('/auth/login')
  if (r.status === 'redirect' || r.status === 'none') redirect(METIERS[KIND_DE_METIER[metier]].espace)
  const kind = KIND_DE_METIER[metier]
  const avis = (await avisDuPro(kind, r.fiche.id)).filter(a => a.statut !== 'retire')
  const resume = resumeAvis(avis.map(a => a.note))
  const url = r.fiche.status === 'active' && r.fiche.slug ? proPublicUrl(metier, r.fiche.slug) : null
  return (
    <div style={{ paddingBottom: 48, width: '100%' }}>
      <HubHero
        eyebrowIcon={<SealCheck size={14} weight="fill" />}
        eyebrow="Mes avis"
        title={<>Les avis <HeroEm>vérifiés</HeroEm> de tes clients</>}
        desc="Après une mission obtenue via une demande d’hôte, je demande son avis à l’hôte. Tu peux répondre une fois, publiquement, à chaque avis."
        aside={
          <div style={{ ...heroCard, flex: '1 1 100%', minWidth: 0 }}>
            <div style={{ fontSize: 13, color: 'var(--text-2)' }}>Note moyenne</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'var(--font-fraunces), serif', fontSize: 40, lineHeight: 1, color: 'var(--text)' }}>{resume ? noteFr(resume.moyenne) : '-'}</span>
              <span style={{ display: 'inline-flex', gap: 2 }} aria-hidden>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={18} weight={resume && n <= Math.round(resume.moyenne) ? 'fill' : 'regular'} color={resume && n <= Math.round(resume.moyenne) ? '#C99A1E' : 'var(--text-3)'} />)}</span>
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--text-2)' }}>{resume ? `${resume.nombre} avis vérifié${resume.nombre > 1 ? 's' : ''}` : 'Aucun avis pour le moment'}</div>
          </div>
        }
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 16px' }}>
          {url
            ? <a href={`${url}#avis`} target="_blank" rel="noopener noreferrer" style={heroCta}>Voir ma fiche publique <ArrowSquareOut size={15} weight="bold" /></a>
            : <span style={{ fontSize: 13.5, color: 'var(--text-2)' }}>Ta fiche n’est pas en ligne pour le moment.</span>}
          <Link href={METIERS[kind].espace} style={{ fontSize: 13.5, color: 'var(--text-2)' }}>Modifier ma fiche</Link>
        </div>
      </HubHero>
      <div style={{ padding: '24px var(--dash-page-px) 0', minWidth: 0 }}>
        <AvisRecus avis={avis} lectureSeule={r.isAdminPreview} titre="Tes avis" />
      </div>
    </div>
  )
}
