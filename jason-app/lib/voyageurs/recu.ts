// Reçu de séjour (30/12/2026, Jason : « on ne peut plus faire de facture »).
// Remplace la facture de l'app : un justificatif rempli depuis la réservation,
// avec ou sans contrat. Rien n'est gardé en base. Calculs purs, testés.
export type LangueRecu = 'fr' | 'en' | 'pt'
export type MoyenRecu = 'virement' | 'carte' | 'especes' | null

export interface RecuDonnees {
  sejourId: string
  langue: LangueRecu
  voyageur: string
  entreprise: string
  logement: string
  adresse: string
  arrivee: string
  depart: string
  /** Prix du séjour, ménage compris, sans la taxe de séjour ni la caution */
  montant: number
  menage: number | null
  taxe: number | null
  paye: boolean
  moyen: MoyenRecu
  hote: string
  numero: string
}

/** Langue de départ d'après la nationalité (code pays), modifiable dans la fenêtre */
export const langueRecu = (pays: string | null | undefined): LangueRecu => !pays || ['FR', 'BE', 'CH', 'LU', 'MC'].includes(pays) ? 'fr' : ['PT', 'BR', 'AO', 'MZ', 'CV'].includes(pays) ? 'pt' : 'en'

const LOCALE: Record<LangueRecu, string> = { fr: 'fr-FR', en: 'en-GB', pt: 'pt-PT' }
export const MOTS = {
  fr: { recu: 'Reçu de séjour', recap: 'Récapitulatif de séjour', paye: 'Payé', apayer: 'À payer', arrivee: 'Arrivée', depart: 'Départ', nuit: 'nuit', nuits: 'nuits', voyageur: 'Voyageur', compte: 'Pour le compte de', sejour: 'Séjour', hebergement: 'Hébergement', menage: 'Ménage', taxe: 'Taxe de séjour', totalPaye: 'Total reçu', total: 'Total à payer', hote: 'Hôte', numero: 'numéro', non: "Ce document n'est pas une facture.",
    par: { virement: 'Réglé par virement.', carte: 'Réglé par carte.', especes: 'Réglé en espèces.' } },
  en: { recu: 'Stay receipt', recap: 'Stay summary', paye: 'Paid', apayer: 'To be paid', arrivee: 'Check-in', depart: 'Check-out', nuit: 'night', nuits: 'nights', voyageur: 'Guest', compte: 'On behalf of', sejour: 'Stay', hebergement: 'Accommodation', menage: 'Cleaning', taxe: 'Tourist tax', totalPaye: 'Total received', total: 'Total to be paid', hote: 'Host', numero: 'number', non: 'This document is not an invoice.',
    par: { virement: 'Paid by bank transfer.', carte: 'Paid by card.', especes: 'Paid in cash.' } },
  pt: { recu: 'Comprovativo de estadia', recap: 'Resumo da estadia', paye: 'Pago', apayer: 'Por pagar', arrivee: 'Chegada', depart: 'Partida', nuit: 'noite', nuits: 'noites', voyageur: 'Hóspede', compte: 'Por conta de', sejour: 'Estadia', hebergement: 'Alojamento', menage: 'Limpeza', taxe: 'Taxa turística', totalPaye: 'Total recebido', total: 'Total a pagar', hote: 'Anfitrião', numero: 'número', non: 'Este documento não é uma fatura.',
    par: { virement: 'Pago por transferência.', carte: 'Pago com cartão.', especes: 'Pago em numerário.' } },
} as const

const midi = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`)
export const jourRecu = (iso: string, l: LangueRecu) => midi(iso).toLocaleDateString(LOCALE[l], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const eurosRecu = (n: number, l: LangueRecu) => new Intl.NumberFormat(LOCALE[l], { style: 'currency', currency: 'EUR' }).format(n)
const cents = (n: number) => Math.round(n * 100)

/** Même séjour, même référence : elle vient de la date et de l'identifiant, sans compteur */
export const refRecu = (sejourId: string, arrivee: string) => `${arrivee.slice(0, 10).replace(/-/g, '')}-${sejourId.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase()}`

export type ErreurRecu = 'montant' | 'menage' | 'entreprise' | 'voyageur'
/** Ce qui empêche un reçu juste */
export function erreurRecu(d: RecuDonnees, pourEntreprise: boolean): ErreurRecu | null {
  if (!(d.montant > 0)) return 'montant'
  if ((d.menage ?? 0) > d.montant) return 'menage'
  if (!d.voyageur.trim()) return 'voyageur'
  if (pourEntreprise && !d.entreprise.trim()) return 'entreprise'
  return null
}

export function composerRecu(d: RecuDonnees) {
  const t = MOTS[d.langue], e = (n: number) => eurosRecu(n, d.langue)
  const nuits = Math.max(0, Math.round((midi(d.depart).getTime() - midi(d.arrivee).getTime()) / 86400000))
  const menage = d.menage && d.menage > 0 ? d.menage : 0, taxe = d.taxe && d.taxe > 0 ? d.taxe : 0
  const lignes: Array<[string, string]> = [[t.voyageur, d.voyageur.trim()]]
  if (d.entreprise.trim()) lignes.push([t.compte, d.entreprise.trim()])
  lignes.push([menage ? t.hebergement : t.sejour, e((cents(d.montant) - cents(menage)) / 100)])
  if (menage) lignes.push([t.menage, e(menage)])
  if (taxe) lignes.push([t.taxe, e(taxe)])
  return {
    titre: d.paye ? t.recu : t.recap,
    ref: refRecu(d.sejourId, d.arrivee),
    logement: d.logement, adresse: d.adresse,
    etat: d.paye ? t.paye : t.apayer,
    arrivee: [t.arrivee, jourRecu(d.arrivee, d.langue)] as const,
    depart: [t.depart, jourRecu(d.depart, d.langue)] as const,
    nuits: `${nuits} ${nuits > 1 ? t.nuits : t.nuit}`,
    lignes,
    totalNom: d.paye ? t.totalPaye : t.total,
    total: e((cents(d.montant) + cents(taxe)) / 100),
    pied: [d.paye && d.moyen ? t.par[d.moyen] : '', d.hote.trim() ? `${t.hote}${d.langue === 'fr' ? ' ' : ''}: ${d.hote.trim()}${d.numero.trim() ? `, ${t.numero} ${d.numero.trim()}` : ''}.` : '', t.non].filter(Boolean).join(' '),
  }
}
export type Recu = ReturnType<typeof composerRecu>

/** Message à coller avec le PDF, dans la langue du reçu */
export function messageRecu(d: RecuDonnees, prenom: string) {
  const du = jourRecu(d.arrivee, d.langue), au = jourRecu(d.depart, d.langue), p = prenom.trim()
  if (d.langue === 'en') return `Hello${p && ` ${p}`},\n\nPlease find attached the ${d.paye ? 'receipt' : 'summary'} for your stay from ${du} to ${au}.\n\nHave a nice day,\n${d.hote}`.trim()
  if (d.langue === 'pt') return `Olá${p && ` ${p}`},\n\nSegue em anexo o ${d.paye ? 'comprovativo' : 'resumo'} da sua estadia de ${du} a ${au}.\n\nTenha um bom dia,\n${d.hote}`.trim()
  return `Bonjour${p && ` ${p}`},\n\nVoici le ${d.paye ? 'reçu' : 'récapitulatif'} de votre séjour du ${du} au ${au}, en pièce jointe.\n\nBonne journée,\n${d.hote}`.trim()
}
