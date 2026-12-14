// Prospection par e-mail : règles pures (testées dans engine.test.ts).
// Planification des étapes (J+n, jours d'envoi), fin de séquence (boucle,
// enchaînement), gabarits {prenom}, texte d'information CNIL, extraction
// d'e-mails d'un site et des adresses en échec d'un rebond.

import { isKnownFirstName } from './first-names'

export type Audience = 'photographe' | 'menage' | 'depannage' | 'hote' | 'autre'
export type Stage =
  | 'a_trouver' | 'a_contacter' | 'contacte' | 'a_repondu' | 'interesse'
  | 'inscrit' | 'client' | 'pas_interesse' | 'desinscrit' | 'invalide'
export type Source = 'manuel' | 'csv' | 'sirene' | 'google' | 'datatourisme' | 'site'

export const AUDIENCES: Record<Audience, { label: string; plural: string }> = {
  photographe: { label: 'Photographe', plural: 'Photographes' },
  menage:      { label: 'Équipe de ménage', plural: 'Équipes de ménage' },
  depannage:   { label: 'Dépannage', plural: 'Pros du dépannage' },
  hote:        { label: 'Hôte', plural: 'Hôtes' },
  autre:       { label: 'Autre', plural: 'Autres' },
}

/** Pipeline, dans l'ordre d'affichage. `open` : le contact peut encore recevoir une séquence. */
export const STAGES: Array<{ key: Stage; label: string; hint: string; open: boolean }> = [
  { key: 'a_trouver',     label: 'E-mail à trouver', hint: 'Repéré, sans adresse e-mail', open: false },
  { key: 'a_contacter',   label: 'À contacter',      hint: 'Prêt pour une séquence', open: true },
  { key: 'contacte',      label: 'Contacté',         hint: 'Au moins un e-mail envoyé', open: true },
  { key: 'a_repondu',     label: 'A répondu',        hint: 'Réponse reçue, à traiter à la main', open: false },
  { key: 'interesse',     label: 'Intéressé',        hint: 'Veut en savoir plus ou s\'inscrire', open: true },
  { key: 'inscrit',       label: 'Inscrit',          hint: 'Compte ou fiche créé', open: true },
  { key: 'client',        label: 'Client',           hint: 'Abonnement actif', open: true },
  { key: 'pas_interesse', label: 'Pas intéressé',    hint: 'Ne plus relancer', open: false },
  { key: 'desinscrit',    label: 'Désinscrit',       hint: 'Opposition : plus aucun e-mail', open: false },
  { key: 'invalide',      label: 'Adresse invalide', hint: 'Rebond ou adresse fausse', open: false },
]
export const STAGE_LABEL = Object.fromEntries(STAGES.map(s => [s.key, s.label])) as Record<Stage, string>
export const CLOSED_STAGES: Stage[] = ['desinscrit', 'invalide', 'pas_interesse']

export const SOURCE_LABEL: Record<Source, string> = {
  manuel: 'Ajout manuel',
  csv: 'Import de fichier',
  sirene: 'Annuaire des entreprises (INSEE)',
  google: 'Google Maps',
  datatourisme: 'DATAtourisme',
  site: 'Site web',
}

// ─── Dates (AAAA-MM-JJ, calculs en UTC) ─────────────────────────────────────

export function addDaysIso(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** Jour de la semaine ISO : 1 = lundi … 7 = dimanche */
export function isoWeekday(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return wd === 0 ? 7 : wd
}

/** Premier jour d'envoi autorisé à partir de `iso` (inclus). */
export function nextAllowedDay(iso: string, sendDays: number[]): string {
  const days = sendDays.length ? sendDays : [1, 2, 3, 4, 5]
  let d = iso
  for (let i = 0; i < 7; i++) {
    if (days.includes(isoWeekday(d))) return d
    d = addDaysIso(d, 1)
  }
  return iso
}

/** Date d'envoi d'une étape : `delayDays` après `fromIso`, reportée au prochain jour d'envoi. */
export function scheduleStep(fromIso: string, delayDays: number, sendDays: number[]): string {
  return nextAllowedDay(addDaysIso(fromIso, Math.max(0, delayDays)), sendDays)
}

// ─── Fin d'une étape / d'une séquence ───────────────────────────────────────

export interface SequenceRules {
  repeat_after_days: number | null
  max_repeats: number
  then_sequence_id: string | null
  end_stage: Stage | null
}

export type AfterSend =
  | { kind: 'next'; next_step: number; next_send_on: string }
  | { kind: 'loop'; next_step: 0; next_send_on: string; loop_count: number }
  | { kind: 'done'; chain_to: string | null; end_stage: Stage | null }

/**
 * Ce qui suit l'envoi de l'étape `sentIndex` (0 = première). `delays` :
 * délais des étapes, dans l'ordre. La dernière étape envoyée sans réponse
 * déclenche la boucle (si elle reste des tours) sinon la fin (enchaînement).
 */
export function afterSend(
  sentIndex: number, delays: number[], rules: SequenceRules, loopCount: number, today: string, sendDays: number[],
): AfterSend {
  const nextIndex = sentIndex + 1
  if (nextIndex < delays.length) {
    return { kind: 'next', next_step: nextIndex, next_send_on: scheduleStep(today, delays[nextIndex], sendDays) }
  }
  if (rules.repeat_after_days && loopCount < rules.max_repeats) {
    return { kind: 'loop', next_step: 0, next_send_on: scheduleStep(today, rules.repeat_after_days, sendDays), loop_count: loopCount + 1 }
  }
  return { kind: 'done', chain_to: rules.then_sequence_id, end_stage: rules.end_stage }
}

// ─── Gabarits ───────────────────────────────────────────────────────────────

export interface TemplateVars {
  prenom?: string | null
  nom?: string | null
  entreprise?: string | null
  ville?: string | null
  [k: string]: string | null | undefined
}

/**
 * Remplace `{prenom}`, `{ville}`… Une variable absente disparaît proprement :
 * « Bonjour {prenom}, » devient « Bonjour, » et « à {ville} » disparaît
 * avec sa préposition si on écrit « {à ville} » (préfixe facultatif).
 */
export function renderTemplate(tpl: string, vars: TemplateVars): string {
  let out = tpl.replace(/\{([^{}|]*?\s)?([a-z_]+)\}/gi, (_m, prefix: string | undefined, key: string) => {
    const v = vars[key.toLowerCase()]
    const val = typeof v === 'string' ? v.trim() : ''
    if (!val) return ''
    return `${prefix ?? ''}${val}`
  })
  // Nettoyage après une variable vide
  out = out
    .replace(/[ \t]+([,.])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +\n/g, '\n')
    // Ligne qui commençait par une variable vide (« {prenom}, pour que… ») :
    // pas de virgule en tête, majuscule à la première lettre (06/12/2026)
    .replace(/(^|\n)[ \t]*,[ \t]*(\p{L})/gu, (_m, nl: string, c: string) => nl + c.toUpperCase())
  return out
}

/**
 * Prénom plausible : champ prénom (saisi, CSV, dirigeant de l'annuaire), sinon
 * premier mot du nom seulement s'il figure dans la liste des prénoms courants.
 * Un nom d'entreprise (« The Paris Photographer », « Noir Noir ») donne « » :
 * « Bonjour {prenom}, » devient alors « Bonjour, ».
 */
export function guessFirstName(prenom?: string | null, nom?: string | null): string {
  const p = (prenom ?? '').trim()
  if (p) return capitalize(p.split(/\s+/)[0])
  const n = (nom ?? '').trim()
  if (!n || /\b(sarl|sas|eurl|sasu|sci|studio|photo|photographie|nettoyage|services?|agence|conciergerie)\b/i.test(n)) return ''
  const words = n.split(/\s+/)
  const first = words[0]
  return words.length >= 2 && /^[A-Za-zÀ-ÖØ-öø-ÿ'-]{2,20}$/.test(first) && isKnownFirstName(first) ? capitalize(first) : ''
}

function capitalize(s: string): string {
  const low = s.toLowerCase()
  return low.replace(/(^|[-'\s])([a-zà-öø-ÿ])/g, (_m, a: string, b: string) => a + b.toUpperCase())
}

/** Objet d'une relance dans le même fil */
export function replySubject(subject: string): string {
  return /^re\s*:/i.test(subject.trim()) ? subject.trim() : `Re: ${subject.trim()}`
}

// ─── Information CNIL + désinscription ──────────────────────────────────────

const SOURCE_PHRASE: Partial<Record<Source, { tu: string; vous: string }>> = {
  google: { tu: 'ta fiche Google Maps', vous: 'votre fiche Google Maps' },
  sirene: { tu: "l'annuaire public des entreprises (INSEE)", vous: "l'annuaire public des entreprises (INSEE)" },
  datatourisme: { tu: 'DATAtourisme, la base publique des offices de tourisme', vous: 'DATAtourisme, la base publique des offices de tourisme' },
  site: { tu: 'ton site internet', vous: 'votre site internet' },
}

/**
 * Audiences écrites au vouvoiement : le ménage depuis le 20/11/2026, toutes
 * depuis le 06/12/2026 (Jason : « tu tutoies sur les mails, ne fais plus ça »).
 */
export const FORMAL_AUDIENCES: Audience[] = ['photographe', 'menage', 'depannage', 'hote', 'autre']

/** Texte écrit au vouvoiement (aperçu et e-mail d'essai d'une étape) */
export function isFormalText(text: string): boolean {
  // Limites de mot qui tiennent compte des accents (« hôtes » ne contient pas « tes »)
  return /(?<!\p{L})(vous|votre|vos)(?!\p{L})/iu.test(text) && !/(?<!\p{L})(tu|ton|ta|tes|toi)(?!\p{L})|(?<!\p{L})t'/iu.test(text)
}

/**
 * Pied de message : origine de l'adresse (premier message) et désinscription.
 * Prospection B2B : pas de consentement préalable, mais information et
 * opposition simple obligatoires (CNIL). L'expéditeur est dans la signature.
 * Court depuis le 20/11/2026 : trois lignes juridiques avant la signature
 * faisaient « e-mail de masse ». Plus de mention du taux d'ouverture : la
 * mesure est retirée (elle faisait baisser les réponses et comptait surtout
 * des robots).
 */
export function complianceFooter(opts: { source: Source; firstMessage: boolean; unsubscribeUrl: string; formal?: boolean }): string {
  const f = !!opts.formal
  const lines: string[] = []
  if (opts.firstMessage) {
    const where = SOURCE_PHRASE[opts.source]?.[f ? 'vous' : 'tu']
    if (where) lines.push(f ? `Je vous écris car votre activité est présentée publiquement sur ${where}.` : `Je t'écris car ton activité est présentée publiquement sur ${where}.`)
  }
  lines.push(f
    ? `Pas intéressé ? Répondez « stop » ou cliquez ici : ${opts.unsubscribeUrl}`
    : `Pas intéressé ? Réponds « stop » ou clique ici : ${opts.unsubscribeUrl}`)
  return lines.join('\n')
}

// ─── Mise en forme : texte brut → HTML simple (meilleure délivrabilité) ─────

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Paragraphes et liens cliquables, sans image ni pixel de suivi. */
/**
 * Signature par défaut : celle de la boîte Gmail de Jason (contact@), sans
 * le logo (une image dans un premier e-mail pèse sur la délivrabilité).
 */
export const DEFAULT_SIGNATURE = 'Jason Marinho\nEntrepreneur\ncontact@jasonmarinho.com\n06 30 21 25 92\n75015 Paris\nguidhote.fr' // ancien-domaine : adresse interne (alertes, réponses, prospection)
/** Photo ronde de Jason (192 px, affichée en 64 px), hébergée sur le site : JPEG car beaucoup de messageries ignorent le WebP */
export const SIGNATURE_PHOTO_URL = 'https://guidhote.fr/signature-jason.jpg'
/** Ancienne signature par défaut, remplacée par la nouvelle si elle est restée telle quelle */
export const LEGACY_DEFAULT_SIGNATURE = 'Jason Marinho\nhttps://guidhote.fr'

/** Étiquette : espaces réduits, 40 caractères max, casse d'origine gardée pour l'affichage */
export function cleanTag(tag: string): string {
  return tag.replace(/\s+/g, ' ').trim().slice(0, 40)
}
/** Comparaison d'étiquettes sans tenir compte de la casse ni des accents */
export function normalizeTag(tag: string): string {
  return cleanTag(tag).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}
/** Ajoute des étiquettes sans doublon (comparaison normalisée) */
export function mergeTags(current: string[], added: string[]): string[] {
  const out = [...current]
  const seen = new Set(current.map(normalizeTag))
  for (const t of added.map(cleanTag).filter(Boolean)) {
    if (!seen.has(normalizeTag(t))) { seen.add(normalizeTag(t)); out.push(t) }
  }
  return out
}

/** Jours sans nouvelle : depuis le dernier e-mail, la dernière réponse ou l'ajout du contact */
export function daysWithoutNews(c: { last_contacted_at: string | null; replied_at: string | null; created_at: string }, now = Date.now()): number {
  const last = Math.max(...[c.last_contacted_at, c.replied_at, c.created_at].filter(Boolean).map(d => new Date(d as string).getTime()))
  return Math.max(0, Math.floor((now - last) / 86400_000))
}

const linkify = (escaped: string) => escaped
  .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1">$1</a>')

/**
 * Signature en HTML, mise en forme comme la signature Gmail : nom en gras,
 * fonction, puis coordonnées en gris (e-mail, téléphone et site cliquables).
 */
export function signatureToHtml(signature: string, photoUrl?: string | null): string {
  const lines = signature.trim().split(/\n/).map(l => l.trim()).filter(Boolean)
  const line = (raw: string, i: number) => {
    const e = escapeHtml(raw)
    let html = linkify(e)
    if (html === e) {
      if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(raw)) html = `<a href="mailto:${e}" style="color:#9b9b9b;">${e}</a>`
      else if (/^\+?[\d .]{9,}$/.test(raw)) html = `<a href="tel:${raw.replace(/[ .]/g, '')}" style="color:#9b9b9b;text-decoration:none;">${e}</a>`
      else if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(raw)) html = `<a href="https://${e}" style="color:#1155cc;">${e}</a>`
    }
    const style = i === 0 ? 'color:#4a4a4a;font-weight:700;' : i === 1 ? 'color:#4a4a4a;' : 'color:#9b9b9b;'
    return `<div style="${style}">${html}</div>`
  }
  const head = lines.slice(0, 2).map(line).join('')
  const rest = lines.slice(2).map((l, i) => line(l, i + 2)).join('')
  const text = `${head}${rest ? `<div style="height:8px;line-height:8px;font-size:1px;">&nbsp;</div>${rest}` : ''}`
  const font = 'font-family:Helvetica,Arial,sans-serif;font-size:13.5px;line-height:1.5;'
  if (!photoUrl) return `<div style="margin:18px 0 0;${font}">${text}</div>`
  // Tableau comme la signature Gmail : photo à gauche, coordonnées à droite
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 0;border-collapse:collapse;"><tr>`
    + `<td valign="top" style="padding:2px 16px 0 0;"><img src="${escapeHtml(photoUrl)}" width="64" height="64" alt="${escapeHtml(lines[0] ?? '')}" style="display:block;width:64px;height:64px;border-radius:50%;border:0;"></td>`
    + `<td valign="top" style="${font}">${text}</td></tr></table>`
}

/**
 * Bouton dans un e-mail (14/12/2026, fiches à revendiquer) : un paragraphe
 * qui ne contient que `[Libellé](https://…)` devient un bouton vert ;
 * `[[Libellé]](https://…)` devient un simple lien gris. Dans la version
 * texte, « Libellé : https://… ».
 */
const BUTTON_RE = /^\[(\[)?([^\[\]\n]{2,60})\]?\]\((https:\/\/[^\s)]+)\)$/

export function buttonsToText(text: string): string {
  return text.split(/\n{2,}/).map(b => {
    const m = b.trim().match(BUTTON_RE)
    return m ? `${m[2]} : ${m[3]}` : b
  }).join('\n\n')
}

function buttonHtml(label: string, url: string, discret: boolean): string {
  const l = escapeHtml(label), u = escapeHtml(url)
  if (discret) return `<p style="margin:0 0 14px;"><a href="${u}" style="color:#6b7a72;font-size:13.5px;text-decoration:underline;">${l}</a></p>`
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px;border-collapse:separate;"><tr>`
    + `<td style="border-radius:10px;background:#004C3F;"><a href="${u}" style="display:inline-block;padding:13px 22px;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">${l}</a></td></tr></table>`
}

export function textToHtml(text: string, footer: string, signature?: string, photoUrl?: string | null): string {
  const para = (block: string) => linkify(escapeHtml(block)).replace(/\n/g, '<br>')
  const body = text.trim().split(/\n{2,}/).map(b => {
    const m = b.trim().match(BUTTON_RE)
    return m ? buttonHtml(m[2], m[3], !!m[1]) : `<p style="margin:0 0 14px;">${para(b)}</p>`
  }).join('')
  const sig = signature?.trim() ? signatureToHtml(signature, photoUrl) : ''
  const foot = footer.trim().split(/\n/).map(l => para(l)).join('<br>')
  return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14.5px;line-height:1.6;color:#1f2a24;">${body}${sig}<p style="margin:22px 0 0;font-size:12px;color:#6b7a72;">${foot}</p></div>`
}

// ─── E-mails trouvés sur un site ────────────────────────────────────────────

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}/gi
const JUNK_RE = /(\.(png|jpe?g|gif|webp|svg|css|js)$)|(^|@)(example|exemple|domain|email|votre|your|test)\.|sentry|wixpress|noreply|no-reply|donotreply|u003e|@2x|@3x/i
// Domaines d'exemple laissés dans les modèles de site (« contact@domaine.com »,
// « vous@yourcompany.example.com ») ou réservés (RFC 2606 / 6761) : ils ne
// reçoivent rien, et le serveur répond 554 5.7.1, compté à tort comme un refus
// pour spam (01/11/2026 : la montée en charge est restée bloquée 2 semaines).
const PLACEHOLDER_DOMAIN_RE = /(^|\.)(example|exemple|domain|domaine|email|votre|votresite|votredomaine|yourcompany|yourdomain|mondomaine|monsite|test)\.[a-z]{2,}$|\.(example|test|invalid|localhost|local)$/i

/** Adresse factice ou sur un domaine qui ne reçoit pas de courrier. */
export function isPlaceholderEmail(email: string): boolean {
  const domain = String(email).toLowerCase().split('@')[1] ?? ''
  return !domain || PLACEHOLDER_DOMAIN_RE.test(domain)
}

/** Adresses e-mail d'une page (mailto et texte), sans doublon ni adresse technique. */
export function extractEmails(html: string): string[] {
  const decoded = html
    .replace(/\s*(?:&#64;|&commat;|\[at\]|\(at\)|\sarobase\s)\s*/gi, '@')
    .replace(/\s*(?:&#46;|\[dot\]|\(dot\))\s*/gi, '.')
  const found = new Set<string>()
  for (const m of decoded.matchAll(EMAIL_RE)) {
    const e = m[0].toLowerCase().replace(/^mailto:/, '').replace(/\.+$/, '')
    if (!JUNK_RE.test(e) && !isPlaceholderEmail(e) && e.length <= 80) found.add(e)
  }
  return Array.from(found)
}

/** Meilleure adresse : même domaine que le site, puis contact@/bonjour@/hello@, puis la première. */
export function bestEmail(emails: string[], siteUrl?: string | null): string | null {
  if (!emails.length) return null
  let host = ''
  try { host = siteUrl ? new URL(siteUrl).hostname.replace(/^www\./, '') : '' } catch { host = '' }
  const score = (e: string) => {
    const [local, domain] = e.split('@')
    let s = 0
    if (host && (domain === host || host.endsWith(`.${domain}`) || domain.endsWith(`.${host}`))) s += 10
    if (/^(contact|bonjour|hello|info|studio|photo|reservation)/.test(local)) s += 3
    if (/^(rgpd|dpo|privacy|legal|admin|webmaster|support|compta|facturation)/.test(local)) s -= 5
    return s
  }
  return [...emails].sort((a, b) => score(b) - score(a))[0]
}

// ─── Rebonds (DSN) ──────────────────────────────────────────────────────────

/** Adresses en échec d'un message de non-remise (Final-Recipient, « failed recipient »). */
export function bouncedAddresses(text: string): string[] {
  const out = new Set<string>()
  for (const m of text.matchAll(/(?:Final-Recipient|Original-Recipient)\s*:\s*rfc822\s*;\s*<?([^\s>]+@[^\s>]+)>?/gi)) out.add(m[1].toLowerCase())
  for (const m of text.matchAll(/X-Failed-Recipients\s*:\s*([^\s,]+@[^\s,]+)/gi)) out.add(m[1].toLowerCase())
  return Array.from(out)
}

/** Expéditeur d'un rebond (serveur de messagerie), à ne pas confondre avec une vraie réponse. */
export function isBounceSender(from: string): boolean {
  return /mailer-daemon|postmaster|mail delivery|delivery status/i.test(from)
}

// ── Reconnaître une réponse (06/10/2026) ──
// Avant : seule l'adresse d'expédition exacte comptait. Un pro qui répond
// depuis une autre adresse (Gmail perso au lieu de l'adresse du studio,
// renvoi d'un collègue) restait dans « Contactés ». Ordre : adresse connue,
// puis fil de discussion (In-Reply-To / References = un de nos Message-ID),
// puis même domaine pro (jamais un webmail partagé).

const WEBMAILS = new Set([
  'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr', 'live.com', 'live.fr', 'msn.com',
  'yahoo.com', 'yahoo.fr', 'icloud.com', 'me.com', 'mac.com', 'orange.fr', 'wanadoo.fr', 'free.fr', 'sfr.fr', 'neuf.fr',
  'laposte.net', 'bbox.fr', 'gmx.fr', 'gmx.com', 'aol.com', 'protonmail.com', 'proton.me', 'numericable.fr',
])

/** Domaine d'un site (« https://www.studio-x.fr/contact » → « studio-x.fr ») */
export function siteDomain(site: string | null | undefined): string | null {
  const raw = String(site ?? '').trim()
  if (!raw) return null
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.toLowerCase().replace(/^www\./, '') || null
  } catch { return null }
}

/**
 * Lien entre l'adresse et le site où elle a été trouvée (20/11/2026) :
 * « site » (même domaine, ou sous-domaine), « webmail » (Gmail, Orange…),
 * « autre » (souvent le webmaster, l'hébergeur ou un ancien domaine). Mesuré
 * sur les envois : 23 % de rebonds pour « autre » (13 sur 57, aucune
 * réponse), 3 % pour les deux autres. « autre » n'entre plus tout seul dans
 * les séquences ; sans site connu, on ne peut pas juger : « inconnu ».
 */
export function emailSiteMatch(email: string, site: string | null | undefined): 'site' | 'webmail' | 'autre' | 'inconnu' {
  const ed = String(email).toLowerCase().split('@')[1] ?? ''
  if (!ed) return 'autre'
  if (WEBMAILS.has(ed) || /^(gmail|hotmail|outlook|yahoo|live|icloud|gmx|aol|proton(mail)?)\./.test(ed)) return 'webmail'
  const sd = siteDomain(site)
  if (!sd) return 'inconnu'
  return ed === sd || sd.endsWith(`.${ed}`) || ed.endsWith(`.${sd}`) ? 'site' : 'autre'
}

/** Identifiants de message d'un en-tête (« <a@b> <c@d> ») → minuscules sans chevrons */
export function messageIdsOf(header: string | null | undefined): string[] {
  if (!header) return []
  return Array.from(header.matchAll(/<([^<>\s]+)>/g)).map(m => m[1].toLowerCase())
}

export const normalizeMessageId = (id: string) => id.trim().replace(/^<|>$/g, '').toLowerCase()

/** Domaine d'une adresse, null pour un webmail grand public */
export function proDomainOf(email: string): string | null {
  const d = email.toLowerCase().split('@')[1] ?? ''
  return d && !WEBMAILS.has(d) ? d : null
}

/**
 * Contact (son adresse connue) auquel rattacher un message reçu, ou null.
 * `byThread` : Message-ID envoyé → adresse du contact ; `byDomain` : domaine
 * pro → adresse du contact (seulement si un seul contact a ce domaine).
 */
export function matchReply(msg: { from: string; inReplyTo?: string | null; references?: string | null }, known: Set<string>, byThread: Map<string, string>, byDomain: Map<string, string>): { email: string; how: 'adresse' | 'fil' | 'domaine' } | null {
  const from = msg.from.toLowerCase()
  if (known.has(from)) return { email: from, how: 'adresse' }
  for (const id of [...messageIdsOf(msg.inReplyTo), ...messageIdsOf(msg.references)]) {
    const email = byThread.get(id)
    if (email) return { email, how: 'fil' }
  }
  const domain = proDomainOf(from)
  const email = domain ? byDomain.get(domain) : undefined
  return email ? { email, how: 'domaine' } : null
}

/** Domaines pro portés par un seul contact (un domaine partagé ne prouve rien) */
export function uniqueProDomains(emails: Iterable<string>): Map<string, string> {
  const count = new Map<string, string[]>()
  for (const e of emails) {
    const d = proDomainOf(e)
    if (d) count.set(d, [...(count.get(d) ?? []), e])
  }
  return new Map(Array.from(count.entries()).filter(([, l]) => l.length === 1).map(([d, l]) => [d, l[0]]))
}

// ─── Réponses « stop » et « non merci » (21/11/2026) ────────────────────────

/** Texte nouveau d'une réponse : avant la citation de notre message. */
export function replyNewText(text: string): string {
  const lines = String(text ?? '').replace(/\r/g, '').split('\n')
  const out: string[] = []
  for (const l of lines) {
    const t = l.trim()
    if (/^>/.test(t)) break
    if (/^(le|on)\s.{3,200}(a écrit|wrote)\s*:?\s*$/i.test(t)) break
    if (/^-{2,}\s*(original|message d'origine|forwarded|message transféré)/i.test(t)) break
    if (/^(de|from)\s*:\s*.+@/i.test(t)) break
    if (/^envoyé de mon|^sent from my/i.test(t)) break
    out.push(l)
  }
  return out.join('\n').trim()
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’]/g, "'")

/**
 * Nature d'une réponse courte : « stop » (opposition : plus aucun e-mail,
 * liste d'opposition), « non » (pas intéressé), sinon « reponse » (à traiter
 * par Jason). Seules les réponses courtes sont classées : un message long qui
 * contient « stop » au milieu reste une vraie réponse.
 */
export function classifyReply(text: string): 'stop' | 'non' | 'reponse' {
  const t = fold(replyNewText(text)).replace(/\s+/g, ' ').trim()
  if (!t || t.length > 280) return 'reponse'
  if (/(^|[^a-z])(stop|stopp?ez|unsubscribe|desinscri\w*|desabonn\w*|retire[rz]?[- ]moi|supprime[rz]?[- ]moi|enleve[rz]?[- ]moi|ne (plus )?(me |m')?(contacte[rz]?|ecri\w*|relance[rz]?)|ne plus (me )?(contacter|recevoir|ecrire)|ne me (re)?contacte[rz]? plus|arrete[rz]? (de m'ecrire|les (mails|e-mails|messages)))([^a-z]|$)/.test(t)) return 'stop'
  if (t.length <= 160 && /(^|[^a-z])(non merci|pas interesse\w*|ca ne m'interesse pas|cela ne m'interesse pas|ne m'interesse pas|pas pour moi|pas concerne\w*|no thanks|not interested)([^a-z]|$)/.test(t)) return 'non'
  return 'reponse'
}
