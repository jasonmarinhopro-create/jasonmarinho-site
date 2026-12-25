// Devis acceptés à facturer (25/12/2026, page Facturation des pros). Règles
// pures : la facture se fait dans l'outil du pro, l'app l'aide à ne rien
// oublier et à recopier les lignes.
import { eur, lineAmount, type ProDocument } from './billing'

export type DevisAFacturer = Pick<ProDocument, 'id' | 'number' | 'title' | 'client_name' | 'client_address' | 'client_is_pro' | 'client_siren' | 'lines' | 'vat_mode' | 'vat_rate' | 'total_ht' | 'total_tva' | 'total_ttc' | 'accepted_at'> & { facture_at: string | null }

/** Facturé, sauf si le devis a été accepté de nouveau depuis */
export const estFacture = (d: Pick<DevisAFacturer, 'facture_at' | 'accepted_at'>) =>
  !!d.facture_at && (!d.accepted_at || d.facture_at >= d.accepted_at)

const nombre = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })

const unite = (n: number, u: string) => (n >= 2 && !/^(kg|km|mois)$/.test(u) ? `${u}s` : u)

/** Le texte copié : client, lignes et total, prêt à coller dans la facture */
export function texteACopier(d: DevisAFacturer): string {
  const entete = [
    d.client_name, d.client_address, d.client_is_pro && d.client_siren ? `SIREN ${d.client_siren}` : null,
    [d.number ? `Devis ${d.number}` : null, d.title].filter(Boolean).join(', ') || null,
  ].filter(Boolean)
  const lignes = d.lines.map(l => [
    `${l.label}${l.detail ? ` (${l.detail})` : ''}`,
    `${nombre(Number(l.qty) || 0)} ${unite(Number(l.qty) || 0, l.unit)} x ${eur(Number(l.unit_price) || 0)} = ${eur(lineAmount(l))}`,
  ].join(' : '))
  const total = d.vat_mode === 'tva'
    ? [`Total HT : ${eur(d.total_ht)}`, `TVA ${nombre(d.vat_rate)} % : ${eur(d.total_tva)}`, `Total TTC : ${eur(d.total_ttc)}`]
    : [`Total : ${eur(d.total_ttc)}`]
  return [entete.join('\n'), lignes.join('\n'), total.join('\n')].filter(Boolean).join('\n\n')
}
