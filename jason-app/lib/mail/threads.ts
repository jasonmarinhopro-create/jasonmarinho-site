// Conversations de l'onglet « Mails » (22/12/2026, Jason : « quand il y a plein
// d'échanges, c'est pas du tout clair »). Calcul pur, testé : regrouper les
// e-mails en conversations, les classer tout seul, et cacher le texte cité.
import { normEmail, type MailAccountId } from './pure'

export interface EnvMsg {
  acc: MailAccountId; path: string; uid: number
  box: 'in' | 'sent'
  date: string | null
  fromName: string | null; fromAddr: string | null
  to: string[]
  subject: string
  seen: boolean; flagged: boolean; answered?: boolean; hasAtt: boolean; size: number; automated: boolean
  messageId: string | null; inReplyTo: string | null; references: string[]
}

export interface Conversation {
  key: string
  acc: MailAccountId
  msgs: EnvMsg[]            // du plus ancien au plus récent
  subject: string
  other: { name: string | null; address: string | null }
  lastDate: string | null
  lastFromMe: boolean
  lastInDate: string | null
  unread: number
  flagged: boolean
  hasAtt: boolean
  automated: boolean
  /** Ma dernière réponse à cette personne dans un autre échange (autre objet) */
  moiAilleurs?: string | null
  /** Dernier message reçu marqué « répondu » (webmail, ou « J'ai déjà répondu ») */
  dejaRepondu?: boolean
}

/** Objet sans « Re: », « Tr: », « Fwd: », pour rapprocher les messages d'un même échange. */
export function baseSubject(s: string | null | undefined): string {
  return (s ?? '').replace(/^\s*((re|tr|fw|fwd|réf|ref|aw|sv)\s*(\[\d+\])?\s*:\s*)+/i, '').replace(/\s+/g, ' ').trim().toLowerCase()
}

const idOf = (m: Pick<EnvMsg, 'messageId' | 'acc' | 'path' | 'uid'>) => m.messageId || `${m.acc}|${m.path}|${m.uid}`

/** L'autre personne d'un message : l'expéditeur, ou le destinataire si c'est moi qui écris. */
export function otherOf(m: Pick<EnvMsg, 'fromAddr' | 'fromName' | 'to'>, mine: Set<string>): { name: string | null; address: string | null } {
  if (m.fromAddr && !mine.has(m.fromAddr)) return { name: m.fromName, address: m.fromAddr }
  return { name: null, address: m.to.find(t => !mine.has(t)) ?? m.fromAddr }
}

/** Regroupe reçus et envoyés : par fil (Message-ID / Références), sinon même objet avec la même personne. */
export function buildConversations(input: EnvMsg[], mineList: string[]): Conversation[] {
  const mine = new Set(mineList.map(normEmail))
  // Un message présent dans deux dossiers (copie à soi) : gardé une fois, côté « envoyé »
  const byId = new Map<string, EnvMsg>()
  for (const m of input) {
    const id = idOf(m)
    const have = byId.get(id)
    if (!have || (have.box === 'in' && m.box === 'sent')) byId.set(id, m)
  }
  const parent = new Map<string, string>()
  const find = (x: string): string => {
    let r = x
    while (parent.get(r) !== undefined && parent.get(r) !== r) r = parent.get(r) as string
    parent.set(x, r)
    return r
  }
  const union = (a: string, b: string) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb) }
  for (const [id, m] of byId) {
    find(id)
    for (const ref of [m.inReplyTo, ...m.references]) if (ref) union(id, `ref:${ref}`)
    union(id, `ref:${id}`)
  }
  // Même objet, même personne : réponses faites depuis un autre logiciel, sans Références
  const bySubject = new Map<string, string>()
  for (const [id, m] of byId) {
    const s = baseSubject(m.subject)
    const o = otherOf(m, mine).address
    if (s.length < 4 || !o || m.automated) continue
    const k = `${o}|${s}`
    const first = bySubject.get(k)
    if (first) union(id, first); else bySubject.set(k, id)
  }
  const groups = new Map<string, EnvMsg[]>()
  for (const [id, m] of byId) {
    const r = find(id)
    const g = groups.get(r)
    if (g) g.push(m); else groups.set(r, [m])
  }
  const out: Conversation[] = []
  for (const msgs of groups.values()) {
    msgs.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
    const last = msgs[msgs.length - 1]
    const received = msgs.filter(m => m.box === 'in')
    const lastIn = received[received.length - 1]
    const ref = lastIn ?? last
    const other = otherOf(ref, mine)
    if (!other.name) other.name = received.map(m => (m.fromAddr === other.address ? m.fromName : null)).filter(Boolean).pop() ?? null
    out.push({
      key: idOf(msgs[0]),
      acc: ref.acc,
      msgs,
      subject: (msgs[0].subject || '(sans objet)').replace(/^\s*((re|tr|fw|fwd)\s*:\s*)+/i, '').trim() || '(sans objet)',
      other,
      lastDate: last.date,
      lastFromMe: last.box === 'sent' || (!!last.fromAddr && mine.has(last.fromAddr)),
      lastInDate: lastIn?.date ?? null,
      unread: received.filter(m => !m.seen).length,
      flagged: msgs.some(m => m.flagged),
      hasAtt: msgs.some(m => m.hasAtt),
      automated: received.length > 0 && received.every(m => m.automated),
      dejaRepondu: !!lastIn?.answered,
    })
  }
  // Répondu à la même personne dans un autre échange (nouvel objet) : ça compte
  const ecrit = new Map<string, string>()
  for (const c of out) for (const m of c.msgs) if (m.box === 'sent' && m.date) for (const t of m.to) if (m.date > (ecrit.get(t) ?? '')) ecrit.set(t, m.date)
  for (const c of out) c.moiAilleurs = (c.other.address && ecrit.get(c.other.address)) || null
  return out.sort((a, b) => (b.lastDate ?? '').localeCompare(a.lastDate ?? ''))
}

export type ViewKey = 'repondre' | 'relancer' | 'attente' | 'tous' | 'pros' | 'membres' | 'liens' | 'auto' | 'suivis' | 'envoyes'

export interface WhoLite { kind: 'pro' | 'membre' | 'lien' | 'inscrit' | 'partenaire'; myReplyAt?: string | null; stage?: string; sansReponse?: string | null }

/** Étapes où il n'y a plus rien à relancer ni à répondre d'urgence. */
const CLOS = ['pas_interesse', 'desinscrit', 'invalide']
/** Jours sans nouvelles avant de proposer une relance (comme dans Prospection). */
export const RELANCE_JOURS = 5

/** Date de ma dernière réponse, dans la boîte ou ailleurs (Gmail, noté par la prospection). */
export function maDerniereReponse(c: Conversation, who?: WhoLite): string | null {
  const dates = [c.lastFromMe ? c.lastDate : null, who?.myReplyAt, c.moiAilleurs, c.dejaRepondu ? c.lastInDate : null]
    .filter((d): d is string => !!d && (!c.lastInDate || at(d) >= at(c.lastInDate)))
  return dates.length ? dates.reduce((a, b) => (at(b) > at(a) ? b : a)) : null
}
// Supabase écrit « +00:00 », les e-mails « Z » : comparer des instants, pas du texte
const at = (iso: string) => new Date(iso).getTime()

/** Est-ce à moi de répondre ? Le dernier mot est à l'autre, et je n'ai pas déjà répondu ailleurs. */
export function aRepondre(c: Conversation, who?: WhoLite): boolean {
  if (c.automated || !c.lastInDate || (who?.stage && CLOS.includes(who.stage))) return false
  return !maDerniereReponse(c, who)
}

/** Le classement automatique : dans quelles catégories va une conversation. */
export function inView(c: Conversation, view: ViewKey, who?: WhoLite, now = Date.now()): boolean {
  const received = c.msgs.some(m => m.box === 'in')
  switch (view) {
    case 'repondre': return aRepondre(c, who)
    case 'attente': return !c.automated && !!maDerniereReponse(c, who)
    case 'relancer': {
      // Une personne connue (pro, site partenaire) à qui j'ai répondu il y a 5 jours ou plus, sans nouvelles
      const moi = maDerniereReponse(c, who)
      if (c.automated || !moi || !received || !who || who.kind === 'membre' || (who.stage && [...CLOS, 'inscrit', 'client'].includes(who.stage))) return false
      return now - at(moi) >= RELANCE_JOURS * 86400_000
    }
    case 'tous': return !c.automated && received
    case 'pros': return !c.automated && (who?.kind === 'pro' || who?.kind === 'inscrit')
    case 'membres': return !c.automated && who?.kind === 'membre'
    case 'liens': return !c.automated && (who?.kind === 'lien' || who?.kind === 'partenaire')
    case 'auto': return c.automated
    case 'suivis': return c.flagged
    case 'envoyes': return c.msgs.some(m => m.box === 'sent')
  }
}

/** Une réponse déjà rédigée attend dans cette conversation (seulement les pros de la prospection qui m'ont écrit). */
export function propositionPrete(c: Conversation, who?: WhoLite, now = Date.now()): 'reponse' | 'relance' | null {
  if (who?.kind !== 'pro' || !['a_repondu', 'interesse'].includes(who.stage ?? '')) return null
  if (who.sansReponse && (!c.lastDate || new Date(c.lastDate) <= new Date(who.sansReponse))) return null
  return aRepondre(c, who) ? 'reponse' : inView(c, 'relancer', who, now) ? 'relance' : null
}

// ── Texte cité ───────────────────────────────────────────────────────────
const MARKERS = [
  /^\s*Le\s.{4,300}?\sa\sécrit\s*:\s*$/i,
  /^\s*On\s.{4,300}?\swrote\s*:\s*$/i,
  /^\s*-{2,}\s*(message d.origine|original message|message transféré|forwarded message)\s*-{2,}/i,
  /^\s*_{10,}\s*$/,
]
/** Coupe un message texte avant l'historique cité (« Le … a écrit : », « > », bloc Outlook). */
export function splitQuoted(text: string | null | undefined): { main: string; quoted: string } {
  const lines = (text ?? '').replace(/\r\n?/g, '\n').split('\n')
  let cut = -1
  for (let i = 0; i < lines.length && cut < 0; i++) {
    const one = lines[i]
    const two = `${lines[i]} ${lines[i + 1] ?? ''}`
    const three = `${two} ${lines[i + 2] ?? ''}`
    if (MARKERS.some(r => r.test(one)) || (/^\s*(Le|On)\s/i.test(one) && [two, three].some(x => MARKERS[0].test(x) || MARKERS[1].test(x)))) cut = i
    else if (/^\s*(De|From)\s*:\s.+/i.test(one) && /^\s*(Envoyé|Sent|Date|À|To|Objet|Subject)\s*:/im.test(lines.slice(i + 1, i + 5).join('\n'))) cut = i
    else if (/^\s*>/.test(one) && lines.slice(i).filter(l => l.trim()).every(l => /^\s*>/.test(l))) cut = i
  }
  if (cut < 0) return { main: lines.join('\n').trim(), quoted: '' }
  const main = lines.slice(0, cut).join('\n').trim()
  const quoted = lines.slice(cut).join('\n').trim()
  // Tout est cité (réponse vide au-dessus) : on montre l'ensemble
  return main ? { main, quoted } : { main: quoted, quoted: '' }
}

const HTML_MARKERS = [
  /<div[^>]+class=["'][^"']*gmail_quote/i,
  /<blockquote[^>]*type=["']?cite/i,
  /<div[^>]+id=["']?(divRplyFwdMsg|appendonsend|x_divRplyFwdMsg)/i,
  /<div[^>]+class=["'][^"']*(yahoo_quoted|moz-cite-prefix|protonmail_quote)/i,
  /<div[^>]+name=["']?messageReplySection/i,
]
/** Même chose pour un e-mail HTML : ce qui précède la première citation connue. */
export function splitQuotedHtml(html: string): { main: string; quoted: boolean } {
  let cut = -1
  for (const r of HTML_MARKERS) {
    const m = r.exec(html)
    if (m && (cut < 0 || m.index < cut)) cut = m.index
  }
  if (cut < 0) return { main: html, quoted: false }
  // Outlook met un trait juste avant son bloc d'en-têtes
  const hr = html.lastIndexOf('<hr', cut)
  if (hr >= 0 && cut - hr < 400) cut = hr
  const main = html.slice(0, cut)
  if (!htmlToText(main).trim()) return { main: html, quoted: false }
  return { main, quoted: true }
}

/** HTML vers texte lisible (aperçu d'une ligne, citation). Jamais affiché comme HTML. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ').replace(/&#39;|&rsquo;|&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&eacute;/gi, 'é').replace(/&egrave;/gi, 'è').replace(/&agrave;/gi, 'à').replace(/&amp;/gi, '&')
    .replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

export function snippet(text: string, n = 140): string {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}
