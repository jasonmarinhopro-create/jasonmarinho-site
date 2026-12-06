// Avis vérifiés (06/12/2026, Jason) : un avis n'existe que pour une mise en
// relation confirmée par l'hôte (relance de 48 h, « Oui, avec… »), un par
// demande, pour le pro choisi. Règles pures et e-mails, testés (regles.test.ts).
import { signerLien, verifierLien } from '@/lib/liens-signes'
import { buildEmail, EMAIL_COLORS, EMAIL_SANS, EMAIL_SERIF, escHtml } from '@/lib/email/template'
import { pied } from '@/lib/demandes/relance'
import { MENTION_AVIS } from './affichage'
export { MENTION_AVIS, resumeAvis, noteFr, type Resume } from './affichage'

/** Demande d'avis : 2 jours après la mission, ou 7 jours après la confirmation si la date est inconnue */
export const AVIS_APRES_MISSION_J = 2
export const AVIS_SANS_DATE_J = 7
/** Une seule relance, 5 jours après la demande d'avis */
export const RELANCE_AVIS_J = 5
/** Validité du lien de l'avis */
export const LIEN_AVIS_JOURS = 60
export const COMMENTAIRE_MAX = 1500
export const REPONSE_MAX = 1000

const JOUR = 86_400_000

export interface MiseEnRelation {
  id: string
  confirmed_at: string
  date_mission: string | null
  avis_demande_at: string | null
  avis_relance_at: string | null
  hote_email: string | null
}

/** Date à partir de laquelle on demande l'avis */
export function dateDemandeAvis(m: Pick<MiseEnRelation, 'confirmed_at' | 'date_mission'>): Date {
  if (m.date_mission) return new Date(new Date(`${m.date_mission}T09:00:00Z`).getTime() + AVIS_APRES_MISSION_J * JOUR)
  return new Date(new Date(m.confirmed_at).getTime() + AVIS_SANS_DATE_J * JOUR)
}

/** Que faire pour cette mise en relation : demander l'avis, relancer une fois, ou rien */
export function etapeAvis(m: MiseEnRelation, aDejaUnAvis: boolean, now: Date): 'demande' | 'relance' | null {
  if (aDejaUnAvis || !m.hote_email) return null
  if (!m.avis_demande_at) return now >= dateDemandeAvis(m) ? 'demande' : null
  if (m.avis_relance_at) return null
  return now.getTime() - new Date(m.avis_demande_at).getTime() >= RELANCE_AVIS_J * JOUR ? 'relance' : null
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function lienAvis(miseEnRelationId: string, secret: string, now = new Date()): string {
  return signerLien('avis', [miseEnRelationId], new Date(now.getTime() + LIEN_AVIS_JOURS * JOUR), secret)
}

export function lireLienAvis(token: string, secret: string, now = new Date()): { ok: true; miseEnRelationId: string } | { ok: false; raison: 'invalide' | 'expire' } {
  const v = verifierLien('avis', token, 1, secret, now)
  if (!v.ok) return v
  return UUID.test(v.parts[0]) ? { ok: true, miseEnRelationId: v.parts[0] } : { ok: false, raison: 'invalide' }
}

/** Nom affiché de l'auteur : prénom et initiale (« Marie D. »), jamais le nom entier */
export function auteurAffiche(nom: string | null | undefined): string {
  const mots = String(nom ?? '').trim().split(/\s+/).filter(Boolean)
  if (!mots.length) return 'Un hôte'
  const prenom = mots[0].charAt(0).toUpperCase() + mots[0].slice(1).toLowerCase()
  const initiale = mots[1]?.match(/\p{L}/u)?.[0]?.toUpperCase()
  return (initiale ? `${prenom} ${initiale}.` : prenom).slice(0, 60)
}

const nettoie = (v: unknown, max: number) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max)

export function cleanAvis(note: unknown, commentaire: unknown): { note: number; commentaire: string | null } | { error: string } {
  const n = Number(note)
  if (!Number.isInteger(n) || n < 1 || n > 5) return { error: 'Choisis une note de 1 à 5 étoiles.' }
  return { note: n, commentaire: nettoie(commentaire, COMMENTAIRE_MAX) || null }
}

export function cleanReponse(texte: unknown): { texte: string } | { error: string } {
  const t = nettoie(texte, REPONSE_MAX)
  if (t.length < 2) return { error: 'Écris ta réponse avant de la publier.' }
  return { texte: t }
}


// ── E-mails ──────────────────────────────────────────────────────────

const C = EMAIL_COLORS
const QUI: Record<string, string> = { photographer: 'photographe', cleaner: 'équipe de ménage', depannage: 'pro du dépannage' }
const p = (html: string) => `<p style="margin:0 0 18px;font-family:${EMAIL_SANS};font-size:15px;line-height:1.65;color:${C.text};">${html}</p>`
function bouton(href: string, label: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;"><tr><td align="center" style="background:${C.green};border-radius:12px;">
<a href="${escHtml(href)}" style="display:block;padding:15px 22px;font-family:${EMAIL_SANS};font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;text-align:center;">${escHtml(label)}</a></td></tr></table>`
}
/** Cinq étoiles cliquables : chacune ouvre le formulaire avec la note choisie */
function etoiles(lien: string): string {
  const cell = (n: number) => `<td align="center" style="padding:0 3px;"><a href="${escHtml(`${lien}&note=${n}`)}" style="display:block;width:44px;height:44px;line-height:44px;border:1px solid ${C.line};border-radius:12px;font-family:${EMAIL_SERIF};font-size:22px;color:#C99A1E;text-decoration:none;">&#9733;</a><div style="margin-top:4px;font-family:${EMAIL_SANS};font-size:11px;color:${C.soft};">${n}</div></td>`
  return `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 18px;"><tr>${[1, 2, 3, 4, 5].map(cell).join('')}</tr></table>`
}

export function demandeAvisEmail(o: { hoteNom: string; proNom: string; proKind: string; ville: string; lien: string; relance: boolean; desinscriptionUrl: string }): { subject: string; html: string; text: string } {
  const prenom = auteurAffiche(o.hoteNom).split(' ')[0]
  const subject = o.relance ? `Un mot sur ${o.proNom} ? Il ne te faut qu’une minute` : `Comment s’est passée ta mission avec ${o.proNom} ?`
  const body = [
    p(`Bonjour ${escHtml(prenom)}, tu as trouvé ${escHtml(o.proNom)} (${escHtml(QUI[o.proKind] ?? 'prestataire')}) grâce à ta demande à ${escHtml(o.ville)}. Ton avis aide les autres hôtes à choisir, et ${escHtml(o.proNom)} à se faire connaître.`),
    etoiles(o.lien),
    bouton(o.lien, 'Donner mon avis'),
    `<p style="margin:0;font-family:${EMAIL_SANS};font-size:13px;line-height:1.6;color:${C.soft};">Ton avis paraît sur la fiche de ${escHtml(o.proNom)} avec ton prénom et l’initiale de ton nom, et la mention « ${escHtml(MENTION_AVIS)} ».${o.relance ? ' C’est le dernier rappel, promis.' : ''}</p>`,
  ].join('')
  const html = buildEmail({ preview: 'Une note, un mot si tu veux : une minute.', etiquette: 'Ton avis', title: escHtml(subject), body, signature: true, footer: pied(o.desinscriptionUrl, 'Tu reçois cet e-mail car tu as confirmé une mise en relation sur jasonmarinho.com.'), track: 'demande-hote' })
  const text = `Bonjour ${prenom},\n\nComment s’est passée ta mission avec ${o.proNom} ? Ton avis : ${o.lien}\n\nNe plus recevoir ces e-mails : ${o.desinscriptionUrl}`
  return { subject, html, text }
}

export function nouvelAvisProEmail(o: { proPrenom: string; note: number; commentaire: string | null; auteur: string; espaceUrl: string }): { subject: string; html: string; text: string } {
  const subject = `Nouvel avis vérifié : ${o.note} sur 5`
  const stars = '&#9733;'.repeat(o.note) + '&#9734;'.repeat(5 - o.note)
  const body = [
    p(`Bonjour ${escHtml(o.proPrenom)}, ${escHtml(o.auteur)} vient de laisser un avis sur ta fiche, après une mission obtenue via jasonmarinho.com.`),
    `<div style="margin:0 0 18px;padding:16px 18px;border:1px solid ${C.line};border-radius:14px;"><div style="font-size:20px;color:#C99A1E;letter-spacing:2px;">${stars}</div>${o.commentaire ? `<div style="margin-top:8px;font-family:${EMAIL_SERIF};font-size:16px;font-style:italic;line-height:1.6;color:${C.ink};">${escHtml(o.commentaire).replace(/\n/g, '<br>')}</div>` : ''}<div style="margin-top:8px;font-family:${EMAIL_SANS};font-size:13px;color:${C.soft};">${escHtml(o.auteur)}</div></div>`,
    p('Tu peux y répondre publiquement une fois, depuis ton espace. Un avis ne se modifie pas et ne se supprime pas ; s’il te semble abusif, signale-le : je le relis moi-même.'),
    bouton(o.espaceUrl, 'Répondre à l’avis'),
  ].join('')
  const html = buildEmail({ preview: `${o.auteur} a laissé un avis sur ta fiche.`, etiquette: 'Ta fiche', title: escHtml(subject), body, signature: true, track: 'demande-pro' })
  const text = `Bonjour ${o.proPrenom},\n\n${o.auteur} a laissé un avis (${o.note}/5) sur ta fiche.${o.commentaire ? `\n« ${o.commentaire} »` : ''}\n\nRépondre : ${o.espaceUrl}`
  return { subject, html, text }
}
