// Page « Mes avis » de l'espace pro (06/12/2026, Jason) : note moyenne, nombre
// d'avis, répartition des notes, liste avec une réponse publique par avis, lien
// vers la fiche publique. Accès : propriétaire, ou admin avec ?id= (lecture seule).
// Affichage refait le 25/12/2026 (maquette validée par Jason) : AvisVue.tsx.
import { redirect } from 'next/navigation'
import { resolveProFiche, proPublicUrl } from '@/lib/visibility/pro-load'
import type { ProMetier } from '@/lib/visibility/pro-stats'
import { avisDuPro, avisEnRoute } from '@/lib/avis/serveur'
import { KIND_DE_METIER } from '@/lib/demandes/metier-kind'
import { METIERS } from '@/lib/pros/metiers'
import AvisVue from './AvisVue'

export default async function ProAvisPage({ metier, searchParams }: { metier: ProMetier; searchParams?: { id?: string } }) {
  const r = await resolveProFiche(metier, searchParams?.id ?? null)
  if (r.status === 'login') redirect('/auth/login')
  if (r.status === 'redirect' || r.status === 'none') redirect(METIERS[KIND_DE_METIER[metier]].espace)
  const kind = KIND_DE_METIER[metier]
  // Aperçu admin : pas de nom d'hôte dont l'avis n'est pas public
  const [tous, enRoute] = await Promise.all([avisDuPro(kind, r.fiche.id), r.isAdminPreview ? [] : avisEnRoute(kind, r.fiche.id).catch(() => [])])
  const url = r.fiche.status === 'active' && r.fiche.slug ? proPublicUrl(metier, r.fiche.slug) : null
  return (
    <AvisVue
      avis={tous.filter(a => a.statut !== 'retire').map(({ id, note, commentaire, auteur, ville, created_at, reponse, statut }) => ({ id, note, commentaire, auteur, ville, created_at, reponse, signale: statut === 'signale' }))}
      enRoute={enRoute}
      kind={kind}
      url={url}
      ficheHref={r.isAdminPreview ? `${METIERS[kind].espace}?id=${r.fiche.id}` : METIERS[kind].espace}
      lectureSeule={r.isAdminPreview}
    />
  )
}
