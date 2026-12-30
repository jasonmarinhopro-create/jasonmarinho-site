// PDF du reçu de séjour. jsPDF est lourd : ce fichier s'importe à la demande.
import { jsPDF } from 'jspdf'
import type { Recu } from './recu'

type RGB = [number, number, number]
const VERT: RGB = [0, 76, 63], PALE: RGB = [207, 227, 218], ENCRE: RGB = [26, 43, 37], GRIS: RGB = [85, 100, 94], TRAIT: RGB = [230, 232, 226], JAUNE: RGB = [255, 213, 107]
/** Les polices de base du PDF ne connaissent que l'alphabet latin courant */
const net = (t: string) => t.replace(/[’‘]/g, "'").replace(/[«»“”]/g, '"').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/[łŁ]/g, c => c === 'ł' ? 'l' : 'L')
  .replace(/[^\u0000-\u00ff€]/g, c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))

export function construireRecuPdf(r: Recu): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }), M = 20, D = 190
  const police = (t: number, c: RGB, gras = false) => { doc.setFont('helvetica', gras ? 'bold' : 'normal'); doc.setFontSize(t); doc.setTextColor(...c) }
  const couper = (t: string, l: number) => doc.splitTextToSize(net(t), l) as string[]
  const droite = { align: 'right' as const }

  police(24, [255, 255, 255], true)
  const nom = couper(r.logement, 125)
  police(10.5, PALE)
  const adr = r.adresse ? couper(r.adresse, 125) : []
  const haut = 40 + nom.length * 10 + adr.length * 5
  doc.setFillColor(...VERT); doc.rect(0, 0, 210, haut, 'F')
  police(10.5, PALE); doc.text(net(`${r.titre} ${r.ref}`), M, 22)
  police(24, [255, 255, 255], true); doc.text(nom, M, 34)
  police(10.5, PALE); if (adr.length) doc.text(adr, M, 33 + nom.length * 10)
  police(11, [58, 44, 0], true)
  const l = doc.getTextWidth(net(r.etat)) + 12
  doc.setFillColor(...JAUNE); doc.roundedRect(D - l, 16, l, 9, 4.5, 4.5, 'F'); doc.text(net(r.etat), D - l / 2, 22, { align: 'center' })

  let y = haut + 16
  police(10, GRIS); doc.text(net(r.arrivee[0]), M, y); doc.text(net(r.depart[0]), D, y, droite)
  police(15, ENCRE); doc.text(net(r.arrivee[1]), M, y + 8); doc.text(net(r.depart[1]), D, y + 8, droite)
  police(10.5, VERT, true); doc.text(net(r.nuits), 105, y + 7.5, { align: 'center' })
  y += 20
  for (const [a, b] of r.lignes) {
    police(11, ENCRE, true); const v = couper(b, 110)
    doc.setDrawColor(...TRAIT); doc.setLineWidth(0.3); doc.line(M, y, D, y)
    police(11, GRIS); doc.text(net(a), M, y + 8)
    police(11, ENCRE, true); doc.text(v, D, y + 8, droite)
    y += 7.5 + v.length * 5
  }
  doc.setDrawColor(...VERT); doc.setLineWidth(0.6); doc.line(M, y, D, y)
  police(12, ENCRE, true); doc.text(net(r.totalNom), M, y + 13)
  police(24, VERT, true); doc.text(net(r.total), D, y + 14, droite)
  police(9.5, GRIS); doc.text(couper(r.pied, D - M), M, y + 30)
  return doc
}
