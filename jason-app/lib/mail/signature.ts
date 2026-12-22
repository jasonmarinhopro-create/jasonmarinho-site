// Signature des e-mails de l'onglet « Mails » (22/12/2026, Jason : « améliore
// à fond cette signature »). Elle n'est plus écrite dans la zone de texte :
// aperçu sous le message, ajoutée à l'envoi. HTML en tableaux, seul format
// respecté par toutes les messageries. Pur, testé.
import type { MailAccountId } from './pure'

const VERT = '#004C3F', JAUNE = '#F2BE3D', GRIS = '#5E6B65'
const PHOTO = 'https://guidhote.fr/signature-jason.jpg'
const FONT = 'font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Helvetica,Arial,sans-serif;'

interface Coord { email: string; tel?: string }
const COORD = (acc: MailAccountId, email: string): Coord =>
  acc === 'guidhote' ? { email } : { email, tel: '06 30 21 25 92' }

export function signatureTexte(acc: MailAccountId, email: string): string {
  const c = COORD(acc, email)
  return ['Jason Marinho', 'Fondateur de Guidhôte', c.tel, c.email, 'https://guidhote.fr'].filter(Boolean).join('\n')
}

export function signatureHtml(acc: MailAccountId, email: string): string {
  const c = COORD(acc, email)
  const lien = (href: string, t: string) => `<a href="${href}" style="color:${GRIS};text-decoration:none;white-space:nowrap">${t}</a>`
  const infos = [c.tel && lien(`tel:+33${c.tel.replace(/\D/g, '').slice(1)}`, c.tel), lien(`mailto:${c.email}`, c.email)].filter(Boolean).join('<br>')
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0;border-collapse:collapse;${FONT}"><tr>`
    + `<td width="74" style="width:74px;min-width:74px;padding:0 16px 0 0;vertical-align:middle"><img src="${PHOTO}" width="70" height="70" alt="Jason Marinho" style="display:block;width:70px;max-width:none;height:70px;border-radius:50%;border:2px solid #DDE8E3"></td>`
    + `<td style="padding:2px 0 2px 16px;vertical-align:middle;border-left:2px solid ${JAUNE}">`
    + `<div style="font-family:Georgia,'Times New Roman',serif;font-size:19px;line-height:1.2;color:${VERT}">Jason Marinho</div>`
    + `<div style="font-size:13px;line-height:1.5;color:${GRIS};padding:2px 0 6px">Fondateur de <a href="https://guidhote.fr" style="color:${VERT};font-weight:700;text-decoration:none">Guidhôte</a></div>`
    + `<div style="font-size:12.5px;line-height:1.6;color:${GRIS}">${infos}</div>`
    + '</td></tr></table>'
}
