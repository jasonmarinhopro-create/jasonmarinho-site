// Page « Parrainage » de l'espace pro (06/12/2026, Jason). Partagée par les
// 3 métiers. Accès : propriétaire de la fiche, ou admin avec ?id= (aperçu).
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Gift } from '@phosphor-icons/react/dist/ssr'
import HubHero, { HeroEm } from '@/components/dashboard/HubHero'
import { resolveProFiche } from '@/lib/visibility/pro-load'
import type { ProMetier } from '@/lib/visibility/pro-stats'
import { etatParrainage } from '@/lib/parrainage/serveur'
import { KIND_DE_METIER } from '@/lib/demandes/metier-kind'
import { METIERS } from '@/lib/pros/metiers'
import ParrainageVue from './ParrainageVue'

export default async function ProParrainagePage({ metier, searchParams }: { metier: ProMetier; searchParams?: { id?: string } }) {
  const r = await resolveProFiche(metier, searchParams?.id ?? null)
  if (r.status === 'login') redirect('/auth/login')
  if (r.status === 'redirect' || r.status === 'none') redirect(METIERS[KIND_DE_METIER[metier]].espace)
  const kind = KIND_DE_METIER[metier]
  const etat = await etatParrainage(kind, r.fiche.id).catch(() => null)
  return (
    <div style={{ paddingBottom: 48, width: '100%' }}>
      <HubHero
        eyebrowIcon={<Gift size={14} weight="fill" />}
        eyebrow="Parrainage"
        title={<>Invite un pro, <HeroEm>gagne 20 % sur ton renouvellement</HeroEm></>}
        desc="Ton filleul profite de 20 % sur sa première année."
      />
      {etat
        ? <ParrainageVue etat={etat} kind={kind} apercu={r.isAdminPreview} />
        : <p style={{ padding: '24px var(--dash-page-px)', margin: 0, color: 'var(--text-2)' }}>Le parrainage est indisponible pour le moment. Réessaie dans quelques minutes.</p>}
      <p style={{ padding: '0 var(--dash-page-px)', margin: '8px 0 0', fontSize: 13, color: 'var(--text-3)' }}>
        <Link href={METIERS[kind].espace} style={{ color: 'var(--accent-text)' }}>Retour à ma fiche</Link>
      </p>
    </div>
  )
}
