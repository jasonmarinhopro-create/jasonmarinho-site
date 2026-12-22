// Fenêtres « WhatsApp », « E-mail » et « QR code » de l'Accueil des pros
// (22/12/2026, Jason : « le même panneau » que le badge). Textes et liens
// seulement : les fenêtres sont dans components/pros/accueil/.
import type { ProMetierSlug } from './groupes-clients'

export type CanalPartage = 'whatsapp' | 'email' | 'signature' | 'qr'

/**
 * Lien de la fiche avec son canal : sans lui, WhatsApp, un e-mail ou un QR
 * code scanné arrivent sans origine et passent en « Lien direct ». Volontairement
 * court (il se lit dans le message). Le badge du site, lui, reste sans paramètre.
 */
export function lienPartage(ficheUrl: string, canal: CanalPartage): string {
  return `${ficheUrl}?utm_source=${canal}`
}

export type Destinataire = 'hote' | 'conciergerie' | 'client'
export const DESTINATAIRES: Record<Destinataire, string> = {
  hote: 'Un hôte',
  conciergerie: 'Une conciergerie',
  client: 'Un ancien client',
}

interface Qui { metier: ProMetierSlug; nom: string; ville: string | null; lien: string }

const MOTS: Record<ProMetierSlug, {
  titre: string; jeFais: string; fiche: string; besoin: string; quelquun: string; objetHote: string; objetConciergerie: string; accroche: string
}> = {
  photographe: {
    titre: 'Photographe',
    jeFais: 'Je photographie les locations courte durée',
    fiche: 'Mes formules et des exemples de mon travail',
    besoin: 'Si vos logements ont besoin de nouvelles photos',
    quelquun: 'quelqu’un pour ses photos',
    objetHote: 'Les photos de votre location',
    objetConciergerie: 'Les photos de vos logements',
    accroche: 'Des photos qui donnent envie de réserver',
  },
  menage: {
    titre: 'Équipe de ménage',
    jeFais: 'Je m’occupe du ménage des locations courte durée',
    fiche: 'Mes prestations et mes tarifs',
    besoin: 'Si vous cherchez du renfort pour vos logements',
    quelquun: 'quelqu’un pour le ménage',
    objetHote: 'Le ménage de votre location',
    objetConciergerie: 'Le ménage de vos logements',
    accroche: 'Un logement prêt pour chaque voyageur',
  },
  depannage: {
    titre: 'Dépannage et maintenance',
    jeFais: 'J’interviens pour le dépannage et l’entretien des locations courte durée',
    fiche: 'Mes prestations et mes tarifs',
    besoin: 'Si vous cherchez quelqu’un pour les pannes de vos logements',
    quelquun: 'quelqu’un pour un dépannage',
    objetHote: 'Le dépannage de votre location',
    objetConciergerie: 'Le dépannage de vos logements',
    accroche: 'Un souci dans votre logement ?',
  },
}

const prenomDe = (nom: string) => nom.trim().split(/\s+/)[0] ?? ''
const autour = (ville: string | null) => (ville?.trim() ? ` à ${ville.trim()} et autour` : '')

/** « Photographe, Lyon » */
export function titrePro(metier: ProMetierSlug, ville: string | null): string {
  return `${MOTS[metier].titre}${ville?.trim() ? `, ${ville.trim()}` : ''}`
}

export const accrocheAffichette = (metier: ProMetierSlug) => MOTS[metier].accroche

/** Message court, écrit pour des hôtes (vouvoiement) : le pro l'ajuste avant d'envoyer */
export function messageWhatsapp(a: Destinataire, q: Qui): string {
  const m = MOTS[q.metier]
  const prenom = prenomDe(q.nom)
  const bonjour = prenom ? `Bonjour, c’est ${prenom}.` : 'Bonjour !'
  if (a === 'client') return `${bonjour} J’espère que vous allez bien.\n\nSi un hôte autour de vous cherche ${m.quelquun}, vous pouvez lui envoyer ma fiche :\n${q.lien}\n\nMerci beaucoup !`
  if (a === 'conciergerie') return `${bonjour} ${m.jeFais}${autour(q.ville)}.\n\n${m.besoin}, voici ma fiche :\n${q.lien}\n\nJe peux m’organiser avec votre planning.`
  return `${bonjour} ${m.jeFais}${autour(q.ville)}.\n\n${m.fiche} sont ici :\n${q.lien}\n\nUne question ? Répondez-moi directement.`
}

export function messageEmail(a: Destinataire, q: Qui): { objet: string; corps: string } {
  const m = MOTS[q.metier]
  const nom = q.nom.trim()
  const fin = `Bonne journée,${nom ? `\n${nom}` : ''}`
  if (a === 'client') return { objet: 'Un petit service', corps: `Bonjour,\n\nJ’espère que vous allez bien depuis ma dernière venue.\n\nSi un hôte autour de vous cherche ${m.quelquun}, vous pouvez lui envoyer ma fiche :\n${q.lien}\n\nMerci beaucoup !\n\n${fin}` }
  const intro = `Bonjour,\n\n${m.jeFais}${autour(q.ville)}.`
  if (a === 'conciergerie') return { objet: m.objetConciergerie, corps: `${intro}\n\n${m.besoin}, voici ma fiche :\n${q.lien}\n\nJe peux m’organiser avec votre planning. Répondez à cet e-mail et on en parle.\n\n${fin}` }
  return { objet: m.objetHote, corps: `${intro}\n\n${m.fiche} sont ici :\n${q.lien}\n\nRépondez simplement à cet e-mail si vous avez une question.\n\n${fin}` }
}

export const whatsappUrl = (texte: string) => `https://wa.me/?text=${encodeURIComponent(texte)}`
export const mailtoUrl = (objet: string, corps: string) => `mailto:?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(corps.replace(/\n/g, '\r\n'))}`

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Signature à coller dans Gmail, Outlook… Styles en ligne et tableau : les messageries ignorent le reste. */
export function signatureHtml(q: Qui & { badgeUrl: string }): string {
  const lien = attr(q.lien)
  return `<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,sans-serif;color:#17241F"><tr>`
    + `<td style="padding-right:16px;border-right:3px solid #F2BE3D"><a href="${lien}"><img src="${attr(q.badgeUrl)}" alt="${attr(`${q.nom.trim() || 'Ma fiche'} sur Guidhôte`)}" width="140" height="44" style="border:0;display:block"></a></td>`
    + `<td style="padding-left:16px;font-size:13px;line-height:1.5">${q.nom.trim() ? `<strong style="font-size:15px">${attr(q.nom.trim())}</strong><br>` : ''}${attr(titrePro(q.metier, q.ville))}<br><a href="${lien}" style="color:#004C3F">Voir ma fiche</a></td>`
    + `</tr></table>`
}

export function signatureTexte(q: Qui): string {
  return [q.nom.trim(), titrePro(q.metier, q.ville), `Ma fiche : ${q.lien}`].filter(Boolean).join('\n')
}

export type FormatQr = 'carte' | 'affichette' | 'seul'
/** Tailles à 300 points par pouce : 85 x 55 mm, A5, et un carré de 10 cm */
export const FORMATS_QR: Record<FormatQr, { nom: string; largeur: number; hauteur: number; fichier: string; etapes: string[] }> = {
  carte: { nom: 'Carte de visite', largeur: 1004, hauteur: 650, fichier: 'carte-de-visite', etapes: ['Télécharge ta carte', 'Fais-la imprimer en 85 x 55 mm', 'Laisse-en une après chaque mission'] },
  affichette: { nom: 'Affichette', largeur: 1748, hauteur: 2480, fichier: 'affichette', etapes: ['Télécharge ton affichette', 'Imprime-la en A5 ou en A4', 'Pose-la là où passent des hôtes'] },
  seul: { nom: 'QR code seul', largeur: 1200, hauteur: 1200, fichier: 'qr-code', etapes: ['Télécharge ton QR code', 'Ajoute-le sur tes devis ou ta voiture', 'Teste-le avec ton téléphone avant d’imprimer'] },
}
