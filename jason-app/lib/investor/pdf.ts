// Prévisionnel PDF d'un bien, pour accompagner une demande de prêt
// (25/12/2026). Mêmes calculs et mêmes repères que « Mon achat ». Deux pages.
// Ne contient ni revenus, ni crédits, ni épargne : seulement le bien et, si la
// personne le veut, l'apport et le prêt. jsPDF est lourd : import dynamique.
import { jsPDF } from 'jspdf'
import { findRegulation, LEVEL_LABELS, REGULATION_VERIFIED_AT } from '@/lib/lcd/regulation'
import { financer, REGLES, revenus, type Bien, type Marche, type Situation } from './calcul'
import { villeSeule } from './formats'

type RGB = [number, number, number]
const VERT: RGB = [0, 76, 63], CLAIR: RGB = [236, 243, 239], ENCRE: RGB = [26, 32, 30], GRIS: RGB = [100, 112, 107], TRAIT: RGB = [221, 228, 224], JAUNE: RGB = [240, 190, 70]
const MOIS = ['Janv.', 'Févr.', 'Mars', 'Avril', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.']

/** Les polices de base du PDF ne connaissent ni l'apostrophe courbe ni les espaces insécables */
export const net = (t: string) => t.replace(/[’‘]/g, "'").replace(/[«»“”]/g, '"').replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/œ/g, 'oe').replace(/≤/g, 'au plus').replace(/≥/g, 'au moins').replace(/[—–]/g, '-').replace(/…/g, '...')
const eur = (n: number) => `${n < 0 ? '- ' : ''}${Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+$)/g, ' ')} €`

export interface OptionsPdf { porteur: string; financement: boolean; jour?: Date }

export function construirePdf(bien: Bien, s: Situation | null, m: Marche | null, o: OptionsPdf): jsPDF | null {
  // Sans le financement : l'apport n'apparaît pas et le prêt couvre tout le projet
  const sit = o.financement ? s : null, b: Bien = sit ? bien : { ...bien, pret: null }
  const r = revenus(b, sit, m), f = financer(b, sit, m)
  if (!r) return null
  const bas = revenus(b, sit, m, 'prudent')!, haut = revenus(b, sit, m, 'bon')!
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }), M = 18, D = 192, L = D - M
  let y = 0
  const police = (t: number, c: RGB = ENCRE, gras = false) => { doc.setFont('helvetica', gras ? 'bold' : 'normal'); doc.setFontSize(t); doc.setTextColor(...c) }
  const ecrire = (t: string, x: number, yy: number, align: 'left' | 'right' | 'center' = 'left') => doc.text(net(t), x, yy, { align })
  const titre = (t: string) => { y += 5; police(12.5, VERT, true); ecrire(t, M, y); y += 2.5; doc.setDrawColor(...VERT); doc.setLineWidth(0.4); doc.line(M, y, D, y); y += 6 }
  const ligne = (a: string, v: string, gras = false) => { police(10, gras ? ENCRE : GRIS, gras); ecrire(a, M, y); police(gras ? 11 : 10, gras ? VERT : ENCRE, gras); ecrire(v, D, y, 'right'); y += 2.2; doc.setDrawColor(...TRAIT); doc.setLineWidth(0.15); doc.line(M, y, D, y); y += 4.6 }
  const para = (t: string, taille = 9, c: RGB = GRIS) => { police(taille, c); const l = doc.splitTextToSize(net(t), L) as string[]; doc.text(l, M, y); y += l.length * taille * 0.46 + 2 }

  doc.setFillColor(...VERT); doc.rect(0, 0, 210, 40, 'F')
  police(20, [255, 255, 255], true); ecrire('Prévisionnel locatif', M, 18)
  police(11, [214, 228, 222]); ecrire(b.nom, M, 26)
  police(9, [214, 228, 222])
  ecrire(`Établi le ${(o.jour ?? new Date()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })}${o.porteur ? ` pour ${o.porteur}` : ''}`, M, 32.5)
  ecrire('guidhote.fr', D, 18, 'right')

  y = 48
  const cases: Array<[string, string]> = [['Loyers par an', eur(Math.round(r.an / 100) * 100)], ['Coût du projet', eur(f.total)], ['Mensualité estimée', eur(r.mensualite)], ['Reste par mois', eur(r.reste)]]
  doc.setFillColor(...CLAIR); doc.roundedRect(M, y, L, 21, 3, 3, 'F')
  cases.forEach(([a, v], i) => { const x = M + L / 4 * (i + 0.5); police(8.5, GRIS); ecrire(a, x, y + 7.5, 'center'); police(14, VERT, true); ecrire(v, x, y + 15.5, 'center') })
  y += 27

  titre('Le bien')
  ligne('Commune', villeSeule(b.ville) === b.ville ? `${b.ville}${m ? ` (${m.dep})` : ''}` : b.ville)
  ligne('Logement', [b.type === 'maison' ? 'Maison' : 'Appartement', b.chambres === 0 ? 'studio' : `${b.chambres} chambre${b.chambres > 1 ? 's' : ''}`, b.surface && `${b.surface} m²`, b.dpe && `DPE ${b.dpe}`].filter(Boolean).join(', '))
  if (b.surface) ligne('Prix demandé au m²', `${eur(b.prix / b.surface)}${b.type === 'appartement' && m?.prixM2 ? ` (ventes de la commune : ${eur(m.prixM2)})` : ''}`)

  titre('Coût et financement')
  ligne('Prix demandé', eur(b.prix))
  ligne(`Frais d'achat estimés à ${Math.round(REGLES.frais * 100)} %`, eur(f.frais))
  if (b.travaux) ligne('Travaux et meubles', eur(b.travaux))
  ligne('Coût total', eur(f.total), true)
  if (sit) ligne('Apport', eur(f.apport))
  ligne(sit ? 'Prêt demandé' : 'Prêt, si tout est emprunté', eur(f.pret))
  ligne(`Mensualité estimée, ${sit?.duree ?? REGLES.dureeMax} ans à ${String(sit?.taux ?? REGLES.taux).replace('.', ',')} % et ${String(REGLES.assurance).replace('.', ',')} % d'assurance`, eur(r.mensualite), true)

  titre('Location à la nuit, année moyenne')
  ligne('Prix moyen par nuit, ménage compris', eur(r.prix))
  ligne('Nuits louées par an', String(r.nuits))
  ligne('Loyers encaissés par mois', eur(r.loyers), true)
  ligne(`Commission de la plateforme, TVA comprise (${String(Math.round(REGLES.commission * 1000) / 10).replace('.', ',')} %)`, eur(-r.commission))
  ligne('Ménage entre deux séjours', eur(-r.menage))
  ligne('Charges du logement', b.charges === null ? 'non renseignées' : eur(-r.charges))
  ligne('Mensualité du prêt', eur(-r.mensualite))
  ligne('Reste par mois, avant impôt', eur(r.reste), true)

  doc.addPage(); y = 16
  if (r.parMois) {
    titre('Loyers mois par mois')
    const h = 32, max = Math.max(...r.parMois, 1), w = L / 12, tri = [...r.parMois].sort((a, z) => z - a)[3]
    r.parMois.forEach((v, i) => {
      const H = Math.max(1, v / max * h), x = M + i * w
      doc.setFillColor(...(v >= tri ? JAUNE : [178, 205, 195] as RGB)); doc.roundedRect(x + 1.5, y + 4 + h - H, w - 3, H, 0.8, 0.8, 'F')
      police(7.5, ENCRE); ecrire(eur(v), x + w / 2, y + 2.5 + h - H, 'center'); police(8, GRIS); ecrire(MOIS[i], x + w / 2, y + h + 8.5, 'center')
    })
    y += h + 13
  }

  titre(b.nuits_an ? 'Seuil d’équilibre' : 'Si l’année est moins bonne')
  if (!b.nuits_an) for (const [n, x] of [['Prudente', bas], ['Moyenne', r], ['Bonne', haut]] as const) ligne(`Année ${n.toLowerCase()}, ${x.nuits} nuits : ${eur(Math.round(x.an / 100) * 100)} de loyers`, `${eur(x.reste)} par mois`, n === 'Moyenne')
  ligne('Nuits à louer par an pour payer tous les frais', r.seuil === null || r.seuil > 365 ? 'plus de 365' : String(r.seuil))

  if (f.lld !== null) {
    titre('Plan B : location à l’année')
    ligne(`Loyer au mois${b.loyer_lld ? ', indiqué par le porteur du projet' : ", d'après les annonces de la commune"}`, eur(f.lld))
    ligne('Reste par mois, prêt et charges payés, avant impôt', eur(f.lld - r.mensualite - r.charges), true)
  }

  titre('Règles locales')
  const reg = findRegulation(villeSeule(b.ville), 'FR')
  para(reg ? `${LEVEL_LABELS[reg.niveau]}. ${reg.resume} Source : ${reg.source.label}, vérifié en ${REGULATION_VERIFIED_AT}. À confirmer auprès de la mairie.` : 'À vérifier auprès de la mairie : enregistrement du meublé de tourisme et, selon la commune, changement d’usage.', 9.5, ENCRE)
  const dit = (v: boolean | undefined) => v === undefined ? 'à vérifier' : v ? 'oui, d’après le porteur du projet' : 'non, d’après le porteur du projet'
  y += 1
  ligne('La mairie autorise la courte durée', dit(b.points.mairie))
  if (b.type !== 'maison' || b.points.copro !== undefined) ligne('La copropriété la permet', dit(b.points.copro))

  titre('Sources')
  para(b.prix_nuit ? 'Prix par nuit : indiqué par le porteur du projet.' : `Prix par nuit : ${m!.nuit!.releve ? `relevé à ${villeSeule(m!.nom)}, ${m!.nuit!.source}, ${m!.nuit!.date}` : `repère indicatif de ${m!.nuit!.date}, à confirmer sur des annonces comparables`}.`)
  para(b.nuits_an ? 'Nuits louées : indiquées par le porteur du projet.' : `Nuits louées : ${m!.nuitsRelevees ? `relevé à ${villeSeule(m!.nom)}` : 'moyenne de Lyon, Bordeaux et du Pays basque'}, Inside Airbnb, septembre 2026, estimées d'après les avis Airbnb.`)
  para('Saisons : Eurostat, nuits louées en 2025 par région. Loyers au mois : Carte des loyers 2025, ministère du Logement et ANIL. Prix au m² : Pillr, d’après les ventes DVF 2022-2026. Ménage : Observatoire Olympe.')

  y += 2; doc.setFillColor(...CLAIR)
  police(9, ENCRE)
  const av = doc.splitTextToSize(net("Ce document est une estimation, préparée à partir des informations saisies par le porteur du projet et de moyennes publiques. Il n'est ni une expertise, ni une offre de prêt, ni un avis sur son obtention. Les revenus réels peuvent être plus bas. La banque décide."), L - 10) as string[]
  doc.roundedRect(M, y, L, av.length * 4.3 + 7, 3, 3, 'F'); doc.text(av, M + 5, y + 6.5)

  const n = doc.getNumberOfPages()
  for (let p = 1; p <= n; p++) { doc.setPage(p); police(8, GRIS); ecrire('Préparé avec Guidhôte', M, 289); ecrire(`Page ${p} sur ${n}`, D, 289, 'right') }
  return doc
}

export const nomPdf = (nom: string) => `previsionnel-${net(nom).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'bien'}.pdf`
