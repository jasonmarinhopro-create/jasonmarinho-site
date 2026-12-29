import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { parJeton } from '@/lib/refonte/serveur'
import { A_CREER, euros, jourLong } from '@/lib/refonte/regles'
import { parisToday } from '@/lib/stripe/deposit-window'
import Cadre from '../../Cadre'
import { Imprimer } from '../Boutons'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Facture · Guidhôte', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const r = await parJeton((await params).token)
  if (!r?.paye_at || !r.facture_num) notFound()
  const jour = jourLong(parisToday(new Date(r.paye_at)))
  return (
    <Cadre etroit droite={<a className="np" href={`/refonte/${r.jeton}`}>Ma commande</a>}>
      <section className="rf-c">
        <div className="rf-h"><h2>Facture RA-{String(r.facture_num).padStart(4, '0')}</h2><span className="rf-t">{jour}</span></div>
        <div className="rf-2"><p className="rf-t">Jason Marinho EI<br />Guidhôte, Paris 75015, France<br />SIRET 832 891 931 00012<br />contact@guidhote.fr</p><p className="rf-t">{r.client.nom_facture || r.client.prenom}<br />{r.client.email}</p></div>
        <table className="rf-fa" style={{ width: '100%', borderCollapse: 'collapse' }}><tbody>
          <tr><td>{r.lien === A_CREER || (r.reponses as { creation?: boolean } | null)?.creation ? 'Création' : 'Refonte'} d’une annonce Airbnb, commande n° {r.numero}<br /><span className="rf-s" style={{ overflowWrap: 'anywhere' }}>{r.lien === A_CREER ? '' : r.lien}</span></td><td>1 × {euros(r.prix_cents)}</td></tr>
          <tr><td><b>Total</b></td><td><b>{euros(r.prix_cents)}</b></td></tr>
        </tbody></table>
        <p className="rf-s">TVA non applicable, art. 293 B du CGI. Payée par carte le {jour}.{r.rembourse_at ? ` Remboursée en entier le ${jourLong(parisToday(new Date(r.rembourse_at)))}.` : ''}</p>
        <Imprimer>Enregistrer en PDF</Imprimer>
      </section>
    </Cadre>
  )
}
