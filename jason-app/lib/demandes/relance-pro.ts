// « Où en es-tu ? » : e-mail au pro qui a pris une demande, au jour 5
// (26/12/2026, accord de Jason). Une seule fois, trois réponses en un clic par
// lien signé. Règles pures et e-mail, testés (suite.test.ts) ; envoi : suite-serveur.ts.
import { signerLien, verifierLien } from '@/lib/liens-signes'
import { buildEmail, EMAIL_COLORS, EMAIL_SANS, escHtml } from '@/lib/email/template'
import { bouton, pied, prenomDe, LIEN_RELANCE_JOURS } from './relance'
import { REPONSES_PRO, type ReponsePro } from './suite'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function lienSuitePro(demandeId: string, contactId: string, reponse: ReponsePro, secret: string, now = new Date()): string {
  return signerLien('suite-pro', [demandeId, contactId, reponse], new Date(now.getTime() + LIEN_RELANCE_JOURS * 86_400_000), secret)
}

export type LienSuiteLu = { ok: true; demandeId: string; contactId: string; reponse: ReponsePro } | { ok: false }

export function lireLienSuitePro(token: string, secret: string, now = new Date()): LienSuiteLu {
  const v = verifierLien('suite-pro', token, 3, secret, now)
  if (!v.ok) return { ok: false }
  const [demandeId, contactId, reponse] = v.parts
  if (!UUID.test(demandeId) || !UUID.test(contactId) || !REPONSES_PRO.includes(reponse as ReponsePro)) return { ok: false }
  return { ok: true, demandeId, contactId, reponse: reponse as ReponsePro }
}

const C = EMAIL_COLORS

export function relanceProEmail(o: { proNom: string; hoteNom: string; ville: string; faitUrl: string; enCoursUrl: string; nonUrl: string; desinscriptionUrl: string }): { subject: string; html: string; text: string } {
  const pro = prenomDe(o.proNom)
  const hote = prenomDe(o.hoteNom) || 'l’hôte'
  const question = `Où en es-tu avec la demande de ${hote} à ${o.ville} ?`
  const body = `<p style="margin:0 0 18px;font-family:${EMAIL_SANS};font-size:15px;line-height:1.65;color:${C.text};">Bonjour${pro ? ` ${escHtml(pro)}` : ''}, tu as pris la demande de ${escHtml(hote)} à ${escHtml(o.ville)} il y a quelques jours. Un clic suffit pour me dire où ça en est.</p>
${bouton(o.faitUrl, 'C’est bon, on travaille ensemble', true)}
${bouton(o.enCoursUrl, 'On est en train d’en parler', false)}
${bouton(o.nonUrl, 'Finalement, je ne peux pas', false)}
<p style="margin:16px 0 0;font-family:${EMAIL_SANS};font-size:13px;line-height:1.6;color:${C.soft};">Si tu ne peux pas, ce n’est pas grave : la demande repart chez un autre pro de la zone. Je ne t’enverrai pas d’autre rappel pour cette demande.</p>`
  const html = buildEmail({ preview: 'Un clic pour me dire où ça en est.', etiquette: 'Ta demande en cours', title: escHtml(question), body, signature: true, footer: pied(o.desinscriptionUrl, 'Tu reçois cet e-mail car tu as pris une demande sur Guidhôte.'), track: 'demande-pro' })
  const text = [`Bonjour${pro ? ` ${pro}` : ''},`, '', `Où en es-tu avec la demande de ${hote} à ${o.ville} ?`, '',
    `C'est bon, on travaille ensemble : ${o.faitUrl}`, `On est en train d'en parler : ${o.enCoursUrl}`, `Finalement, je ne peux pas : ${o.nonUrl}`, '', `Ne plus recevoir ces e-mails : ${o.desinscriptionUrl}`].join('\n')
  return { subject: `Guidhôte - ${question}`, html, text }
}
