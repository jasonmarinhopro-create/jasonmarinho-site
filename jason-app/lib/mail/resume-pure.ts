// Résumé des e-mails pour l'accueil de l'admin et les pastilles du menu
// (22/12/2026). Pur et testé ; lecture des boîtes dans resume.ts.
import { inView, type Conversation } from './threads'
import type { WhoTag } from './contacts'

export interface LigneMail { nom: string; objet: string; date: string | null; etiquette: string | null; nonLu: boolean; href: string }
export interface ResumeMails { at: number; aRepondre: number; aRelancer: number; lignes: LigneMail[] }

export const hrefConversation = (c: Conversation): string => {
  const m = [...c.msgs].reverse().find(x => x.box === 'in' && x.messageId)
  return m?.messageId ? `/dashboard/admin/mails?m=${encodeURIComponent(m.messageId)}` : '/dashboard/admin/mails'
}

export function resumeDe(convs: Conversation[], who: Record<string, WhoTag>, now = Date.now(), max = 3): ResumeMails {
  const de = (c: Conversation) => (c.other.address ? who[c.other.address] : undefined)
  const rep = convs.filter(c => inView(c, 'repondre', de(c), now)).sort((a, b) => (b.lastInDate ?? '').localeCompare(a.lastInDate ?? ''))
  return {
    at: now,
    aRepondre: rep.length,
    aRelancer: convs.filter(c => inView(c, 'relancer', de(c), now)).length,
    lignes: rep.slice(0, max).map(c => ({
      nom: c.other.name || c.other.address || 'Sans nom', objet: c.subject || '(sans objet)', date: c.lastInDate,
      etiquette: de(c)?.label ?? null, nonLu: c.unread > 0, href: hrefConversation(c),
    })),
  }
}
