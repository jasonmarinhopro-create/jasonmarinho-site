// Page « Mes avis » de l'espace pro (06/12/2026, Jason) : note moyenne, nombre
// d'avis, répartition des notes, liste avec une réponse publique par avis, lien
// vers la fiche publique. Accès : propriétaire, ou admin avec ?id= (lecture seule).
// Mise en page : blocs .jm-block (règle de docs/claude/conventions.md).
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowSquareOut, Star } from '@phosphor-icons/react/dist/ssr'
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
  const url = r.fiche.status === 'active' && r.fiche.slug ? proPublicUrl(metier, r.fiche.slug) : null
  return (
    <AvisPageVue
      avis={avis}
      url={url}
      ficheHref={r.isAdminPreview ? `${METIERS[kind].espace}?id=${r.fiche.id}` : METIERS[kind].espace}
      lectureSeule={r.isAdminPreview}
    />
  )
}

export function AvisPageVue({ avis, url, ficheHref, lectureSeule }: { avis: Awaited<ReturnType<typeof avisDuPro>>; url: string | null; ficheHref: string; lectureSeule: boolean }) {
  const resume = resumeAvis(avis.map(a => a.note))
  const parNote = [5, 4, 3, 2, 1].map(n => ({ n, c: avis.filter(a => a.note === n).length }))
  const max = Math.max(1, ...parNote.map(x => x.c))
  return (
    <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%', display: 'flex', flexDirection: 'column', gap: 10, fontFamily: 'var(--font-outfit), sans-serif' }}>
      <section className="jm-block" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '20px 32px' }}>
        <div style={{ minWidth: 0, flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(26px, 3vw, 32px)', lineHeight: 1.1, margin: 0, color: 'var(--text)' }}>Mes avis</h1>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-2)', lineHeight: 1.5, maxWidth: '62ch' }}>Après une mission obtenue via une demande d’hôte, je demande son avis à l’hôte. Tu peux répondre une fois, publiquement, à chaque avis.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 16px' }}>
            {url
              ? <a href={`${url}#avis`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 'var(--inner-radius)', background: 'var(--accent-text)', color: 'var(--bg)', fontWeight: 600, fontSize: 14, textDecoration: 'none', whiteSpace: 'nowrap' }}>Voir ma fiche publique <ArrowSquareOut size={15} weight="bold" /></a>
              : <span style={{ fontSize: 13.5, color: 'var(--text-3)' }}>Ta fiche n’est pas en ligne pour le moment.</span>}
            <Link href={ficheHref} style={{ fontSize: 13.5, color: 'var(--text-2)' }}>Modifier ma fiche</Link>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: 'var(--font-fraunces), serif', fontSize: 'clamp(36px, 4vw, 48px)', lineHeight: 1, color: 'var(--text)' }}>{resume ? noteFr(resume.moyenne) : '-'}<span style={{ fontSize: 18, color: 'var(--text-3)' }}> / 5</span></span>
            <span style={{ display: 'inline-flex', gap: 2 }} aria-hidden>{[1, 2, 3, 4, 5].map(n => <Star key={n} size={16} weight={resume && n <= Math.round(resume.moyenne) ? 'fill' : 'regular'} color={resume && n <= Math.round(resume.moyenne) ? '#C99A1E' : 'var(--text-3)'} />)}</span>
            <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>{resume ? `${resume.nombre} avis vérifié${resume.nombre > 1 ? 's' : ''}` : 'Aucun avis pour le moment'}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: 180 }} aria-label="Répartition des notes">
            {parNote.map(({ n, c }) => (
              <div key={n} style={{ display: 'grid', gridTemplateColumns: '12px minmax(0, 1fr) 20px', gap: 8, alignItems: 'center', fontSize: 12, color: 'var(--text-3)' }}>
                <span>{n}</span>
                <span style={{ height: 6, borderRadius: 3, background: 'var(--tile-bg)', border: '1px solid var(--line-soft)', overflow: 'hidden' }}>
                  <span style={{ display: 'block', height: '100%', width: `${(c / max) * 100}%`, background: '#C99A1E', borderRadius: 3 }} />
                </span>
                <span style={{ textAlign: 'right' }}>{c}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <AvisRecus avis={avis} lectureSeule={lectureSeule} titre="Tes avis" />
    </div>
  )
}
