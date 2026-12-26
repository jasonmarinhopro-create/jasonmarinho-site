// Onglet « Mails » de l'admin (22/12/2026, maquette validée par Jason) :
// calculs purs, sans réseau, testés dans pure.test.ts.

export type MailAccountId = 'guidhote' | 'contact_jm' | 'jason_jm'

export interface MailAccountConfig {
  id: MailAccountId
  email: string
  /** Libellé court (menu, pastilles) */
  label: string
  /** Couleur de la pastille (couleurs de la marque, jamais de bleu ni de violet) */
  color: string
  imapHost: string
  imapPort: number
  smtpHost: string
  smtpPort: number
  user: string
  pass: string
  fromName: string
}

type Env = Record<string, string | undefined>
const val = (env: Env, k: string) => env[k]?.trim() || undefined
const pass = (env: Env, k: string) => env[k]?.replace(/^[\r\n]+|[\r\n]+$/g, '') || undefined


export interface AccountSlot { id: MailAccountId; email: string; label: string; color: string; secret: string }

/** Les 3 boîtes prévues, branchées ou non (la page dit lesquelles attendent leur mot de passe). */
// 22/12/2026 : la boîte de la prospection (OUTREACH_SMTP_USER) est en fait
// jason@jasonmarinho.com. Dans ce cas, une seule entrée pour cette boîte.
const prospectionUser = (env: Env) => normEmail(val(env, 'OUTREACH_SMTP_USER')) || 'contact@jasonmarinho.com'
const jasonUser = (env: Env) => normEmail(val(env, 'MAIL_JASON_USER')) || 'jason@jasonmarinho.com'
const memeBoite = (env: Env) => prospectionUser(env) === jasonUser(env)

export function accountSlots(env: Env): AccountSlot[] {
  const pu = prospectionUser(env)
  const slots: AccountSlot[] = [
    { id: 'guidhote', email: val(env, 'MAIL_GUIDHOTE_USER') || 'contact@guidhote.fr', label: 'contact@guidhote.fr', color: '#004C3F', secret: 'MAIL_GUIDHOTE_PASS' },
    { id: 'contact_jm', email: pu, label: pu, color: '#D9A21B', secret: memeBoite(env) ? 'OUTREACH_SMTP_PASS et MAIL_JASON_PASS' : 'OUTREACH_SMTP_PASS' },
  ]
  if (!memeBoite(env)) slots.push({ id: 'jason_jm', email: jasonUser(env), label: jasonUser(env), color: '#6E5446', secret: 'MAIL_JASON_PASS' })
  return slots
}

/** Boîtes branchées : celles dont le mot de passe est présent. */
export function mailAccounts(env: Env): MailAccountConfig[] {
  const out: MailAccountConfig[] = []
  const slots = accountSlots(env)
  const g = pass(env, 'MAIL_GUIDHOTE_PASS')
  if (g) out.push({
    ...slotBase(slots[0]),
    imapHost: val(env, 'MAIL_GUIDHOTE_IMAP_HOST') || 'imap.mail.ovh.net', imapPort: 993,
    smtpHost: val(env, 'MAIL_GUIDHOTE_SMTP_HOST') || 'smtp.mail.ovh.net', smtpPort: 465,
    user: slots[0].email, pass: g, fromName: 'Jason Marinho, Guidhôte',
  })
  const cHost = val(env, 'OUTREACH_SMTP_HOST'), cUser = val(env, 'OUTREACH_SMTP_USER')
  // Même boîte que jason@ : le mot de passe le plus récent (MAIL_JASON_PASS) d'abord
  const cPass = (memeBoite(env) ? pass(env, 'MAIL_JASON_PASS') : '') || pass(env, 'OUTREACH_SMTP_PASS')
  if (cHost && cUser && cPass) out.push({
    ...slotBase(slots[1]),
    imapHost: val(env, 'OUTREACH_IMAP_HOST') || cHost.replace(/^smtp\./i, 'imap.'), imapPort: Number(val(env, 'OUTREACH_IMAP_PORT')) || 993,
    smtpHost: cHost, smtpPort: Number(val(env, 'OUTREACH_SMTP_PORT')) || 465,
    user: cUser, pass: cPass, fromName: val(env, 'OUTREACH_FROM_NAME') || 'Jason Marinho',
  })
  const j = pass(env, 'MAIL_JASON_PASS')
  if (j && slots[2]) out.push({
    ...slotBase(slots[2]),
    imapHost: val(env, 'MAIL_JASON_IMAP_HOST') || 'imap.hostinger.com', imapPort: 993,
    smtpHost: val(env, 'MAIL_JASON_SMTP_HOST') || 'smtp.hostinger.com', smtpPort: 465,
    user: slots[2].email, pass: j, fromName: 'Jason Marinho',
  })
  return out
}
function slotBase(s: AccountSlot) { return { id: s.id, email: s.email, label: s.label, color: s.color } }

export const normEmail = (e: string | null | undefined) => (e ?? '').trim().toLowerCase()

/** E-mail automatique (lettre, alerte, notification, rebond) d'après ses en-têtes. */
export function isAutomated(h: { from?: string | null; listUnsubscribe?: boolean; autoSubmitted?: string | null; precedence?: string | null }): boolean {
  const from = normEmail(h.from)
  if (h.listUnsubscribe) return true
  if (h.autoSubmitted && !/^no$/i.test(h.autoSubmitted.trim())) return true
  if (h.precedence && /^(bulk|list|junk)$/i.test(h.precedence.trim())) return true
  return /(^|[._+-])(no-?reply|ne-?pas-?repondre|donotreply|notifications?|mailer-daemon|postmaster|bounce[s]?)@/.test(from)
}

export const isBounceFrom = (from: string | null | undefined) => /^(mailer-daemon|postmaster)@/.test(normEmail(from))

/** Objet de réponse ou de transfert, sans empiler « Re: Re: ». */
export function replySubject(subject: string | null | undefined, mode: 'reply' | 'forward'): string {
  const base = (subject ?? '').replace(/^\s*((re|tr|fw|fwd)\s*:\s*)+/i, '').trim() || '(sans objet)'
  return `${mode === 'reply' ? 'Re' : 'Tr'}: ${base}`
}

/** Citation du message d'origine sous la réponse, à la manière de Gmail. */
export function quoteText(text: string | null | undefined, who: string, dateIso: string | null): string {
  const d = dateIso ? new Date(dateIso) : null
  const quand = d && !Number.isNaN(d.getTime())
    ? d.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : ''
  const lines = (text ?? '').replace(/\r/g, '').trim().split('\n').slice(0, 200).map(l => `> ${l}`)
  return `Le ${quand}, ${who} a écrit :\n${lines.join('\n')}`.replace('Le , ', '')
}

/** Adresses d'un champ saisi (virgules, points-virgules, espaces), valides seulement. */
export function parseRecipients(input: string): string[] {
  const out: string[] = []
  for (const part of input.split(/[,;\s]+/)) {
    const m = part.match(/<?([^<>\s@]+@[^<>\s@]+\.[a-z]{2,})>?/i)
    if (m && !out.includes(m[1].toLowerCase())) out.push(m[1].toLowerCase())
  }
  return out
}

/** Boîte d'envoi par défaut d'une réponse : celle qui a reçu le message, sinon la première branchée. */
export function defaultFrom(received: MailAccountId | null, available: MailAccountId[]): MailAccountId | null {
  if (received && available.includes(received)) return received
  return available[0] ?? null
}

/** Texte vers HTML simple (échappé), pour la partie HTML des e-mails envoyés. */
export function plainToHtml(text: string): string {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const linked = esc.replace(/\bhttps?:\/\/[^\s<]+/g, u => `<a href="${u}">${u}</a>`)
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1a1a1a">${linked.replace(/\n/g, '<br>')}</div>`
}

/** Corps envoyé : message, signature, puis message précédent replié sous la citation (texte et HTML). */
export function corpsEmail(o: { message: string; signature: { texte: string; html: string } | null; quote: string | null }): { text: string; html: string } {
  const message = o.message.trimEnd()
  const text = [message, o.signature && `-- \n${o.signature.texte}`, o.quote].filter(Boolean).join('\n\n')
  let html = message ? plainToHtml(message) : ''
  if (o.signature) html += o.signature.html
  if (o.quote) {
    const [intro, ...lignes] = o.quote.split('\n')
    const inner = (t: string) => plainToHtml(t).replace(/^<div[^>]*>|<\/div>$/g, '')
    html += `<div class="gmail_quote" style="margin-top:22px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#6b7a72">${inner(intro)}<blockquote style="margin:8px 0 0;padding:0 0 0 12px;border-left:2px solid #dfe5e1">${inner(lignes.map(l => l.replace(/^> ?/, '')).join('\n'))}</blockquote></div>`
  }
  return { text, html }
}

/** Taille lisible : 340 Ko, 2,1 Mo, 0,4 Go. */
export function humanSize(bytes: number | null | undefined): string {
  const b = Math.max(0, bytes ?? 0)
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} Ko`
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
  return `${(b / 1024 ** 3).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go`
}

/** Seuils du tri du mois. */
export const TRI = { automatiquesApresJours: 90, grosOctets: 10 * 1024 * 1024 }

export interface TriLigne { cle: 'automatiques' | 'rebonds' | 'gros'; nombre: number; octets: number; action: 'supprimer' | 'voir' }

/** Lignes du tri à proposer (vides retirées), dans l'ordre de la maquette. */
export function lignesTri(s: { automatiques: { n: number; octets: number }; rebonds: { n: number; octets: number }; gros: { n: number; octets: number } }): TriLigne[] {
  const l: TriLigne[] = [
    { cle: 'automatiques', nombre: s.automatiques.n, octets: s.automatiques.octets, action: 'supprimer' },
    { cle: 'rebonds', nombre: s.rebonds.n, octets: s.rebonds.octets, action: 'supprimer' },
    { cle: 'gros', nombre: s.gros.n, octets: s.gros.octets, action: 'voir' },
  ]
  return l.filter(x => x.nombre > 0)
}

/** Petit modèle de réponse de la boîte, choisi dans le menu « Modèles ». */
export const MODELES: Array<{ id: string; titre: string; texte: string }> = [
  { id: 'merci', titre: 'Merci, je reviens vers vous', texte: 'Bonjour,\n\nMerci pour votre message. Je regarde cela et je reviens vers vous rapidement.\n\nBonne journée,' },
  { id: 'fiche', titre: 'Créer sa fiche pro', texte: 'Bonjour,\n\nMerci pour votre retour. La fiche sur Guidhôte est gratuite, et la première demande d\'hôte vous est offerte, avec ses coordonnées, sans commission. Comptez une dizaine de minutes, avec votre SIRET et une photo de votre travail. Tout se passe ici : https://guidhote.fr\n\nJe reste disponible si vous avez la moindre question.\n\nBonne journée,' },
  { id: 'appel', titre: 'Proposer un appel', texte: 'Bonjour,\n\nLe plus simple serait peut-être d\'en parler cinq minutes par téléphone. Quel moment vous arrange cette semaine ?\n\nBonne journée,' },
  { id: 'membre', titre: 'Réponse à un hôte (tutoiement)', texte: 'Bonjour,\n\nMerci pour ton message. \n\nN\'hésite pas si tu as d\'autres questions, je suis là pour t\'aider.\n\nBonne journée,' },
]

/** E-mail sans mise en page (ni fond, ni tableau, ni feuille de style) : il peut
 *  prendre les couleurs du mode sombre sans devenir illisible. */
export function emailSimple(html: string): boolean {
  return !/<(table|style|font)\b|\bbgcolor\s*=|background(-color|-image)?\s*:/i.test(html)
}
