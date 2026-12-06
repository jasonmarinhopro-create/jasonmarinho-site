import 'server-only'
// E-mail « paiement confirmé » de l'offre des pros (06/12/2026) : une fiche
// gratuite a pris l'abonnement Standard, ses demandes verrouillées sont
// débloquées. Texte pur dans offre-emails-texte.ts (testé).
import { Resend } from 'resend'
import { buildEmail, emailBtn, emailP, emailSmall, escHtml, EMAIL_FROM, EMAIL_REPLY_TO, htmlToText } from '@/lib/email/template'
import { emailTags } from '@/lib/email/tracking'
import { logger } from '@/lib/logger'
import { METIERS, type ProKind } from './metiers'
import { deblocageTexte } from './offre-emails-texte'

const log = logger('pros/offre-emails')
const APP = 'https://app.jasonmarinho.com'

export async function envoyerDeblocageConfirme({ kind, email, prenom, debloquees }: { kind: ProKind; email: string; prenom: string; debloquees: number }): Promise<void> {
  const key = process.env.RESEND_API_KEY
  if (!key || !email) return
  const t = deblocageTexte(debloquees)
  const html = buildEmail({
    preview: t.preview,
    etiquette: 'Abonnement · Paiement confirmé',
    title: t.titre,
    body: [
      emailP(prenom ? `Bonjour ${escHtml(prenom)},` : 'Bonjour,', 10),
      emailP(escHtml(t.intro)),
      emailP(escHtml(t.suite)),
      emailBtn(`${APP}${METIERS[kind].espace}/demandes`, 'Voir mes demandes', 'green'),
      emailSmall(escHtml(t.fiche)),
    ].join(''),
    signature: true,
    track: 'bienvenue-pro',
  })
  await new Resend(key).emails.send({ tags: emailTags('bienvenue-pro'), from: EMAIL_FROM, replyTo: EMAIL_REPLY_TO, to: email, subject: t.titre, html, text: htmlToText(html) })
    .catch(e => log.error('e-mail paiement confirmé', { err: e instanceof Error ? e.message : String(e) }))
}
