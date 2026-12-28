// Le rapport tel que le client le verra, avant l'envoi
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/admin/require-admin'
import { adressesPhotos, parId } from '@/lib/refonte/serveur'
import { lireBrouillon, lirePhotos, type Reponses } from '@/lib/refonte/regles'
import Rapport from '@/app/refonte/[token]/Rapport'
import InlineStyle from '@/components/ui/InlineStyle'
import { RF_CSS } from '@/app/refonte/css'

export const metadata = { title: 'Aperçu du rapport, Admin' }
export const dynamic = 'force-dynamic'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const r = /^[0-9a-f-]{36}$/i.test(id) ? await parId(id) : null, photos = lirePhotos(r?.photos), l = lireBrouillon(r?.brouillon, photos.length)
  if (!r || !l) notFound()
  return <div className="rf"><InlineStyle css={RF_CSS} /><div className="rf-w" style={{ paddingTop: 20 }}><a className="rf-s np" href={`/dashboard/admin/refontes?n=${r.numero}`}>Retour à la relecture</a><Rapport prenom={r.client.prenom} r={r.reponses as Reponses} photos={photos} b={l.b} mot={r.mot || 'Ton mot arrivera ici.'} urls={await adressesPhotos(r)} point={r.point_at ? r.point : null} /></div></div>
}
