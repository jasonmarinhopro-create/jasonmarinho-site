import 'server-only'
// Chargement de « Messages à envoyer » (08/12/2026) : séjours proches
// (contrats, séjours saisis, réservations importées du calendrier), fusionnés
// par logement et date d'arrivée, réglages de la séquence et messages déjà
// envoyés. Tolérant tant que la migration 211 n'est pas appliquée.
import type { createClient } from '@/lib/supabase/server'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { feedsInScope, inScope, type LogementScope } from '@/lib/logements/scope'
import { addDays, stayKey, type Platform, type StayForMessages, type MomentSetting } from './sequence'
import type { FillLogement } from './auto-fill'
import { TEXTE_COLS, type TexteHote } from './textes'

type Supa = Awaited<ReturnType<typeof createClient>>

export interface MessagesLogement extends FillLogement { id: string }

export interface MessagesData {
  stays: StayForMessages[]
  logements: MessagesLogement[]
  settings: MomentSetting[]
  /** Ids `${clé du séjour}|${moment}` déjà envoyés */
  sent: string[]
  /** Jour d'envoi (Paris) de chaque id de `sent` */
  sentLe: Record<string, string>
  sentThisMonth: number
  hasCalendar: boolean
  tablesReady: boolean
  /** Textes réécrits et messages ajoutés (vide tant que la migration 234 manque) */
  textes: TexteHote[]
}

function normalizePlatform(raw: string | null | undefined): Platform {
  const s = (raw ?? '').toLowerCase()
  if (s.includes('airbnb')) return 'airbnb'
  if (s.includes('booking')) return 'booking'
  if (s.includes('vrbo') || s.includes('abritel') || s.includes('homeaway')) return 'vrbo'
  return 'direct'
}

export async function loadMessagesData(supabase: Supa, userId: string, today: string, scope: LogementScope | null = null): Promise<MessagesData> {
  const from = addDays(today, -10)
  const to = addDays(today, 12)
  const monthStart = today.slice(0, 8) + '01'

  const [contracts, sejours, logementsRes, feeds, events, settingsRes, sendsRes, textesRes] = await Promise.all([
    supabase.from('contracts')
      .select('id, logement_nom, date_arrivee, date_depart, locataire_prenom, locataire_telephone, locataire_email')
      .eq('user_id', userId).neq('statut', 'annule')
      .gte('date_depart', from).lte('date_arrivee', to),
    supabase.from('sejours')
      .select('id, logement, date_arrivee, date_depart, contrat_plateforme, voyageurs(prenom, source, telephone, email)')
      .eq('user_id', userId).is('annule_at', null)
      .gte('date_depart', from).lte('date_arrivee', to),
    supabase.from('logements')
      .select('id, nom, adresse, code_acces, wifi_nom, wifi_mdp, heure_arrivee, heure_depart, infos_pratiques, ical_airbnb, ical_booking, ical_vrbo, ical_autre')
      .eq('user_id', userId).order('nom'),
    supabase.from('ical_feeds').select('id, url, name').eq('user_id', userId),
    supabase.from('ical_events')
      .select('id, feed_id, title, description, start_date, end_date')
      .eq('user_id', userId).gte('end_date', from).lte('start_date', to).limit(1000),
    supabase.from('message_moments').select('moment, enabled, template_id').eq('user_id', userId),
    supabase.from('message_sends').select('reservation_key, moment, sent_at').eq('user_id', userId)
      .gte('sent_at', addDays(today, -40) + 'T00:00:00Z').limit(1000),
    supabase.from('message_textes').select(TEXTE_COLS).eq('user_id', userId).order('created_at').limit(100),
  ])

  const logementsRaw = (logementsRes.data ?? []) as Array<MessagesLogement & { ical_airbnb: string | null; ical_booking: string | null; ical_vrbo: string | null; ical_autre: string | null }>
  const byKey = new Map<string, StayForMessages>()
  const put = (s: StayForMessages, rank: number, ranks: Map<string, number>) => {
    const prev = byKey.get(s.key)
    if (!prev) { byKey.set(s.key, s); ranks.set(s.key, rank); return }
    // Garde la source la plus riche, complète le prénom s'il manquait
    const complet = (a: StayForMessages, b: StayForMessages) => ({ ...a, prenom: a.prenom ?? b.prenom, tel: a.tel ?? b.tel, email: a.email ?? b.email })
    if (rank < (ranks.get(s.key) ?? 9)) { byKey.set(s.key, complet(s, prev)); ranks.set(s.key, rank) }
    else byKey.set(s.key, complet(prev, s))
  }
  const ranks = new Map<string, number>()

  for (const c of (contracts.data ?? []) as Array<{ logement_nom: string | null; date_arrivee: string | null; date_depart: string | null; locataire_prenom: string | null; locataire_telephone: string | null; locataire_email: string | null }>) {
    if (!c.date_arrivee || !c.date_depart) continue
    const nom = c.logement_nom?.trim() || 'Logement'
    put({ key: stayKey(nom, c.date_arrivee), prenom: c.locataire_prenom?.trim() || null, logementNom: nom, dateArrivee: c.date_arrivee, dateDepart: c.date_depart, platform: 'direct', tel: c.locataire_telephone?.trim() || null, email: c.locataire_email?.trim() || null }, 0, ranks)
  }
  for (const s of (sejours.data ?? []) as unknown as Array<{ logement: string | null; date_arrivee: string | null; date_depart: string | null; contrat_plateforme: string | null; voyageurs: { prenom?: string | null; source?: string | null; telephone?: string | null; email?: string | null } | null }>) {
    if (!s.date_arrivee || !s.date_depart) continue
    const nom = s.logement?.trim() || 'Logement'
    put({ key: stayKey(nom, s.date_arrivee), prenom: s.voyageurs?.prenom?.trim() || null, logementNom: nom, dateArrivee: s.date_arrivee, dateDepart: s.date_depart, platform: normalizePlatform(s.voyageurs?.source ?? s.contrat_plateforme), tel: s.voyageurs?.telephone?.trim() || null, email: s.voyageurs?.email?.trim() || null }, 1, ranks)
  }
  for (const r of icalReservationsForDisplay(logementsRaw, feeds.data ?? [], events.data ?? [])) {
    const nom = r.logementName?.trim() || 'Logement'
    put({ key: stayKey(nom, r.dateArrivee), prenom: null, logementNom: nom, dateArrivee: r.dateArrivee, dateDepart: r.dateDepart, platform: r.platform ?? 'direct' }, 2, ranks)
  }

  const tablesReady = !settingsRes.error && !sendsRes.error
  const sends = (sendsRes.data ?? []) as Array<{ reservation_key: string; moment: string; sent_at: string }>
  // Logement choisi dans le menu : ses séjours, son calendrier, sa fiche d'abord
  const mine = scope ? logementsRaw.filter(l => inScope(scope, { logement_id: l.id, nom: l.nom })) : logementsRaw
  const hasCalendar = feedsInScope(scope, logementsRaw, (feeds.data ?? []) as Array<{ id: string; url: string | null }>).length > 0 || mine.some(l => l.ical_airbnb || l.ical_booking || l.ical_vrbo || l.ical_autre)

  return {
    stays: [...byKey.values()].filter(s => inScope(scope, { nom: s.logementNom })),
    logements: (scope ? [...mine, ...logementsRaw.filter(l => !mine.includes(l))] : logementsRaw).map(({ id, nom, adresse, code_acces, wifi_nom, wifi_mdp, heure_arrivee, heure_depart, infos_pratiques }) =>
      ({ id, nom, adresse, code_acces, wifi_nom, wifi_mdp, heure_arrivee, heure_depart, infos_pratiques })),
    settings: (settingsRes.data ?? []) as MomentSetting[],
    sent: sends.map(s => `${s.reservation_key}|${s.moment}`),
    sentLe: Object.fromEntries(sends.map(s => [`${s.reservation_key}|${s.moment}`, new Date(s.sent_at).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })])),
    sentThisMonth: sends.filter(s => s.sent_at.slice(0, 10) >= monthStart).length,
    hasCalendar,
    tablesReady,
    textes: (textesRes.data ?? []) as unknown as TexteHote[],
  }
}
