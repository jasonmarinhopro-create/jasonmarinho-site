import 'server-only'
// Messages dus, déjà remplis (28/12/2026) : cloche, page Notifications, accueil
// et envoi automatique partent du même texte que Mes messages.
import type { createClient } from '@/lib/supabase/server'
import { getCachedTemplatesCatalog } from '@/lib/queries/cache'
import type { MessagesData } from './load'
import { composer, coteDe, type MessageSources } from './compose'
import { arriveesAPreparer, messagesDus } from './rappels'
import { MOMENT_BY_KEY, type MessageItem, type MomentKey } from './sequence'
import type { MessagePret } from '@/lib/notifications/afaire'

type Supa = Awaited<ReturnType<typeof createClient>>
const PLATEFORME: Record<string, string | null> = { airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo', direct: null }

export interface PretComplet extends MessagePret { email: string | null; date: string }

export async function sourcesMessages(db: Supa, userId: string, data: MessagesData, hostFullName: string | null): Promise<MessageSources> {
  const [catalogue, custos] = await Promise.all([
    getCachedTemplatesCatalog(),
    db.from('user_template_customizations').select('template_id, content, content_en, content_pt').eq('user_id', userId).limit(500),
  ])
  return {
    templates: catalogue.map(t => ({ id: t.id, title: t.title, content: t.content, corps_en: t.corps_en ?? null })),
    customizations: (custos.data ?? []).map(c => ({ template_id: c.template_id as string, content: c.content, content_en: c.content_en ?? null, content_pt: c.content_pt ?? null })),
    settings: data.settings, textes: data.textes, hostFullName,
  }
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')

export function preparer(items: MessageItem[], data: MessagesData, src: MessageSources): PretComplet[] {
  return items.flatMap((i): PretComplet[] => {
    const lg = data.logements.find(l => norm(l.nom ?? '') === norm(i.stay.logementNom)) ?? null
    const c = composer(src, i.moment, i.stay, lg, 'fr')
    if (!c || !c.texte.trim()) return []
    return [{
      id: i.id, moment: i.moment, date: i.date,
      titreMoment: MOMENT_BY_KEY[i.moment as MomentKey]?.label ?? data.textes.find(t => t.cle === i.moment)?.titre ?? 'Message',
      prenom: i.stay.prenom, lieu: i.stay.logementNom, arrivee: i.stay.dateArrivee, depart: i.stay.dateDepart,
      heureArrivee: lg?.heure_arrivee ?? null, cote: coteDe(src, i.moment), mail: !!i.stay.email, email: i.stay.email ?? null,
      plateforme: PLATEFORME[i.stay.platform] ?? null, texte: c.texte, trous: c.trous,
    }]
  })
}

/** Ce qui est dû maintenant. « Tout va bien ? » n'apparaît qu'à partir de 17 h, le jour de l'arrivée. */
export async function messagesPrets(db: Supa, userId: string, data: MessagesData, hostFullName: string | null, today: string, heure: number): Promise<PretComplet[]> {
  if (!data.tablesReady) return []
  const items = messagesDus(data, today).filter(i => !(i.moment === 'arrivee' && i.date === today && heure < 17))
  if (!items.length) return []
  return preparer(items, data, await sourcesMessages(db, userId, data, hostFullName))
}

/** Arrivées dans 2 ou 3 jours : le message est montré, il ne part jamais d'ici (son texte dit souvent « demain ») */
export function messagesPrevus(data: MessagesData, today: string, auto = false): MessagePret[] {
  if (!data.tablesReady) return []
  // Envoi automatique allumé et e-mail connu : il partira tout seul la veille
  return arriveesAPreparer(data, today).filter(i => !(auto && i.stay.email)).map(i => ({
    id: i.id, moment: i.moment, titreMoment: "Message d'arrivée", prenom: i.stay.prenom, lieu: i.stay.logementNom, arrivee: i.stay.dateArrivee, depart: i.stay.dateDepart,
    heureArrivee: null, cote: 'arrivee', mail: false, plateforme: PLATEFORME[i.stay.platform] ?? null, texte: '', trous: [], prevu: i.date,
  }))
}

