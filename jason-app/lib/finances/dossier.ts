// Dossier de l'année pour le comptable (25/12/2026) : tableau et résumé PDF.
import { CANAL_LABEL, type ChargeLine, type RevenueLine } from './engine'
import { chargeCategory } from './categories'
import { argentDe, sansFacture, totalCharge } from './reste'

export interface DossierInput {
  annee: number; today: string; lieu: string
  lignes: RevenueLine[]; charges: ChargeLine[]
  /** chemin → nom dans le dossier */
  factures: Map<string, string>
}

const EXT = /\.([a-z]+)$/
/** « 2026-05-04-menage-45,00-1.jpg » : rangé par date dans n'importe quel explorateur */
export function nomFacture(c: ChargeLine, n: number): string {
  const type = chargeCategory(c.categorie).label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `${c.date}-${type}-${totalCharge(c).toFixed(2).replace('.', ',')}-${n}.${c.facture?.match(EXT)?.[1] ?? 'jpg'}`
}

const n2 = (n: number) => n.toFixed(2).replace('.', ',')
// Un tableur exécute une cellule qui commence par = + - @ : apostrophe devant
const cel = (v: string) => `"${(/^[=+@\t\r]|^-(?!\d)/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`

export function csvDossier(d: DossierInput): string {
  const tete = ['Date', 'Type', 'Logement', 'Libellé', 'Canal ou catégorie', 'Montant', 'Commission', 'Commission estimée', 'Dont capital', 'Fiscalité', 'Facture']
  const rows = [
    ...d.lignes.map(l => [l.date, 'Recette', l.logementNom, l.label, CANAL_LABEL[l.canal], n2(l.brut), l.commission != null ? n2(l.commission) : '', l.commissionEstimee ? 'oui' : '', '', l.aDeclarer ? 'à déclarer' : 'hors fiscalité', '']),
    ...d.charges.map(c => [c.date, c.dureeAmortissement ? `Gros achat sur ${c.dureeAmortissement} ans` : 'Dépense', c.logementNom, c.description ?? '', chargeCategory(c.categorie).label, `-${n2(totalCharge(c))}`, '', '', c.capital != null ? n2(c.capital) : '', c.deductible ? (c.capital ? 'intérêts seulement, au réel' : 'déductible au réel') : 'non déductible', (c.facture && d.factures.get(c.facture)) || '']),
  ].sort((a, b) => a[0].localeCompare(b[0]))
  return `\ufeff${[tete, ...rows].map(r => r.map(cel).join(';')).join('\r\n')}\r\n`
}

export async function pdfDossier(d: DossierInput): Promise<Uint8Array> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const a = argentDe(d.lignes, d.charges, `${d.annee}-01-01`, `${d.annee}-12-31`, d.today)
  const txt = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ').replace(/[’‘]/g, "'").replace(/−/g, '-')
  const eur = (n: number) => txt(new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n))
  const jour = (s: string) => s.split('-').reverse().join('/')
  let y = 24
  const page = (h: number) => { if (y + h > 280) { doc.addPage(); y = 22 } }
  doc.setFont('times', 'normal'); doc.setFontSize(24); doc.setTextColor(0, 76, 63)
  doc.text(`Dossier ${d.annee}`, 18, y); y += 8
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(90, 100, 96)
  const lieu = doc.splitTextToSize(txt(`${d.lieu}. Du 1er janvier au ${d.today.startsWith(String(d.annee)) ? jour(d.today) : `31/12/${d.annee}`}.`), 174) as string[]
  doc.text(lieu, 18, y); y += lieu.length * 5 + 6
  const titre = (t: string) => { page(20); doc.setFont('times', 'normal'); doc.setFontSize(15); doc.setTextColor(0, 76, 63); doc.text(txt(t), 18, y); y += 7 }
  const ligne = (l: string, v: string, fort = false) => {
    page(8); doc.setFont('helvetica', fort ? 'bold' : 'normal'); doc.setFontSize(10.5); doc.setTextColor(11, 29, 22)
    doc.text(txt(l), 18, y); doc.text(v, 192, y, { align: 'right' }); y += 2.4
    doc.setDrawColor(226, 230, 226); doc.line(18, y, 192, y); y += 5.2
  }
  titre('Recettes, au prix payé par les voyageurs')
  a.parCanal.forEach(c => ligne(c.canal === 'autre' ? 'Notées à la main' : CANAL_LABEL[c.canal], eur(c.brut)))
  ligne('Total', eur(a.recu), true); y += 4
  titre('Commissions des plateformes')
  ligne(a.parCanal.some(c => c.estimee) ? 'Total, en partie estimé au taux de la plateforme' : 'Total', eur(a.plateformes), true); y += 4
  if (a.parCategorie.length || a.credit > 0) {
    titre('Dépenses')
    a.parCategorie.forEach(c => ligne(chargeCategory(c.categorie).label, eur(c.montant)))
    if (a.depenses > 0) ligne('Total des dépenses', eur(a.depenses), true)
    if (a.interets > 0) ligne(a.capital > 0 ? "Intérêts d'emprunt" : 'Crédit', eur(a.interets))
    if (a.capital > 0) ligne('Capital remboursé (non déductible)', eur(a.capital))
    y += 4
  }
  const gros = d.charges.filter(c => c.dureeAmortissement)
  if (gros.length) {
    titre('Gros achats de l\'année, étalés')
    gros.forEach(c => ligne(`${jour(c.date)}, ${(c.description || 'Achat').slice(0, 60)}, sur ${c.dureeAmortissement} ans`, eur(c.montant))); y += 4
  }
  titre('Factures')
  ligne('Jointes à ce dossier', String(d.factures.size))
  const sans = d.charges.filter(sansFacture).length
  if (sans > 0) ligne('Dépenses sans facture', String(sans))
  y += 4; page(16); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90, 100, 96)
  doc.text(doc.splitTextToSize("Résumé des montants notés dans Guidhôte. Ce n'est ni une déclaration ni une comptabilité. Compare les recettes avec le récapitulatif de chaque plateforme et garde tes factures d'origine.", 174) as string[], 18, y)
  return new Uint8Array(doc.output('arraybuffer'))
}
