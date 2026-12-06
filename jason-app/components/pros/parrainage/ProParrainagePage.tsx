// Page « Parrainage » de l'espace pro (06/12/2026, Jason). Partagée par les
// 3 métiers. Accès : propriétaire de la fiche, ou admin avec ?id= (aperçu).
// Mise en page : blocs .jm-block (règle de docs/claude/conventions.md).
import { redirect } from 'next/navigation'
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
  if (!etat) {
    return (
      <div style={{ padding: '20px var(--dash-page-px) 48px', width: '100%' }}>
        <section className="jm-block">
          <h1 style={{ fontFamily: 'var(--font-fraunces), serif', fontWeight: 400, fontSize: 'clamp(26px, 3vw, 32px)', lineHeight: 1.1, margin: 0, color: 'var(--text)' }}>Parrainage</h1>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-2)' }}>Le parrainage est indisponible pour le moment. Réessaie dans quelques minutes.</p>
        </section>
      </div>
    )
  }
  return <ParrainageVue etat={etat} kind={kind} apercu={r.isAdminPreview} />
}
