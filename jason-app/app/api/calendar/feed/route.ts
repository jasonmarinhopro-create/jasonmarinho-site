import { syncUserFeedsQuick } from '@/lib/ical/background'
import { getServiceClient } from '@/lib/supabase/service'
import { NextRequest } from 'next/server'
import { isBlockedIcalEvent } from '@/lib/ical/blocked'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { hoteParCodeExport, titreExport } from '@/lib/calendar/tokens'

function p2(n: number) { return String(n).padStart(2, '0') }
function icalDate(s: string) { return s.replace(/-/g, '') }
function icalDT(date: string, time: string) { return `${icalDate(date)}T${time.replace(':', '')}00` }
function nextDay(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  const nd = new Date(y, m - 1, d + 1)
  return `${nd.getFullYear()}${p2(nd.getMonth() + 1)}${p2(nd.getDate())}`
}
function esc(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}
function fold(line: string): string {
  if (line.length <= 75) return line
  const out = [line.slice(0, 75)]
  let pos = 75
  while (pos < line.length) { out.push(' ' + line.slice(pos, pos + 74)); pos += 74 }
  return out.join('\r\n')
}

// Laisse le temps à la resynchro iCal rapide (~9 s max) avant de répondre.
export const maxDuration = 30
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')
  if (!token) return new Response('Token requis', { status: 400 })

  // Lecture sans cache (timedFetch) : avant le 24/12/2026, Next resservait
  // l'ancienne réponse, même après la création d'un nouveau lien.
  const supabase = getServiceClient()

  const profile = await hoteParCodeExport(supabase, token)

  if (!profile) return new Response('Token invalide', { status: 401 })

  const uid = profile.id
  // Ancien code commun avec le lien de l'équipe de ménage : dates et logements
  // seulement (pas de nom, de description ni de diagnostic)
  const sansNoms = profile.partage
  // Resynchro Airbnb/Booking si > 1 h, à chaque lecture par l'agenda abonné
  // (plafonné à ~9 s). Voir lib/ical/background.ts.
  await syncUserFeedsQuick(supabase, uid)
  const [
    { data: contracts },
    { data: sejours },
    { data: icalEvents },
    { data: icalFeeds },
    { data: logements },
  ] = await Promise.all([
    supabase
      .from('contracts')
      .select('id, logement_nom, date_arrivee, date_depart, sejour_id, statut')
      .eq('user_id', uid),
    supabase
      .from('sejours')
      .select('id, logement, date_arrivee, date_depart, voyageurs(prenom, nom)')
      .eq('user_id', uid)
      .is('annule_at', null)
      .not('date_arrivee', 'is', null)
      .not('date_depart', 'is', null),
    supabase
      .from('ical_events')
      .select('id, feed_id, title, start_date, end_date, start_time, end_time, description')
      .eq('user_id', uid),
    supabase
      .from('ical_feeds')
      .select('id, name, url, last_synced')
      .eq('user_id', uid),
    supabase
      .from('logements')
      .select('nom, ical_airbnb, ical_booking, ical_vrbo, ical_autre')
      .eq('user_id', uid),
  ])

  // Filtre les contrats annulés en JS pour gérer correctement les statut NULL
  // (PostgreSQL traite NULL != 'annule' comme NULL/false, on les exclurait à tort)
  const activeContracts = (contracts ?? []).filter(c => c.statut !== 'annule')

  // Mode debug : ?debug=1 renvoie un JSON diagnostic au lieu du fichier iCal.
  // ?debug=full ajoute le détail complet des events iCal et séjours (dates exactes,
  //   feed associé, titre brut) pour diagnostiquer un jour bloqué/libre incorrect.
  // Le token est requis donc seul le propriétaire peut consulter.
  const debugMode = req.nextUrl.searchParams.get('debug')
  if (!sansNoms && (debugMode === '1' || debugMode === 'full')) {
    const fullEventsBase = (icalEvents ?? []).map((e: any) => {
      const feed = (icalFeeds ?? []).find((f: any) => f.id === e.feed_id) as any
      return {
        id: e.id,
        title: e.title,
        feed_name: feed?.name ?? null,
        start_date: e.start_date,
        end_date: e.end_date,
        start_time: e.start_time,
        end_time: e.end_time,
        description: e.description,
      }
    })
    return Response.json({
      user_id: uid,
      user_name: profile.full_name ?? null,
      counts: {
        contracts_total: contracts?.length ?? 0,
        contracts_actifs: activeContracts.length,
        contracts_par_statut: Object.fromEntries(
          Object.entries(
            (contracts ?? []).reduce<Record<string, number>>((acc, c) => {
              const k = c.statut ?? 'null'
              acc[k] = (acc[k] ?? 0) + 1
              return acc
            }, {})
          )
        ),
        sejours_avec_dates: sejours?.length ?? 0,
        ical_events_imported: icalEvents?.length ?? 0,
        ical_events_reservations: (icalEvents ?? []).filter(e => !isBlockedIcalEvent(e.title, e.description)).length,
        ical_events_blocages: (icalEvents ?? []).filter(e => isBlockedIcalEvent(e.title, e.description)).length,
        ical_feeds_configured: icalFeeds?.length ?? 0,
      },
      ical_feeds: (icalFeeds ?? []).map(f => ({
        id: (f as any).id,
        name: (f as any).name,
        last_synced: (f as any).last_synced,
      })),
      ...(debugMode === 'full' ? {
        all_ical_events: fullEventsBase,
        all_sejours: (sejours ?? []).map((s: any) => ({
          id: s.id,
          logement: s.logement,
          date_arrivee: s.date_arrivee,
          date_depart: s.date_depart,
        })),
      } : {
        sample_sejours: (sejours ?? []).slice(0, 3).map((s: any) => ({
          id: s.id,
          logement: s.logement,
          date_arrivee: s.date_arrivee,
          date_depart: s.date_depart,
        })),
        sample_contracts: activeContracts.slice(0, 3).map(c => ({
          id: c.id,
          statut: c.statut,
          date_arrivee: c.date_arrivee,
          date_depart: c.date_depart,
        })),
      }),
    })
  }

  // Séjours déjà couverts par un contrat → on évite le doublon dans l'export
  const sejourIdsWithContract = new Set(
    activeContracts
      .map(c => (c as any).sejour_id as string | null)
      .filter((v): v is string => !!v)
  )

  const stamp = new Date().toISOString().replace(/[-:.]/g, '').slice(0, 15) + 'Z'
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Guidhôte//Calendrier//FR',
    'X-WR-CALNAME:Calendrier Guidhôte',
    'X-WR-TIMEZONE:Europe/Paris',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    // Suggestion aux clients (Google, Apple) de rafraîchir toutes les heures
    'X-PUBLISHED-TTL:PT1H',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
  ]

  // ── Arrivées et départs depuis les contrats ───────────────────────────────
  for (const c of activeContracts) {
    if (c.date_arrivee) {
      lines.push('BEGIN:VEVENT')
      lines.push(`UID:arr-${c.id}@guidhote.fr`)
      lines.push(`DTSTAMP:${stamp}`)
      lines.push(`DTSTART;VALUE=DATE:${icalDate(c.date_arrivee)}`)
      lines.push(`DTEND;VALUE=DATE:${nextDay(c.date_arrivee)}`)
      lines.push(`SUMMARY:Arrivée · ${esc(c.logement_nom ?? 'Logement')}`)
      lines.push('END:VEVENT')
    }
    if (c.date_depart) {
      lines.push('BEGIN:VEVENT')
      lines.push(`UID:dep-${c.id}@guidhote.fr`)
      lines.push(`DTSTAMP:${stamp}`)
      lines.push(`DTSTART;VALUE=DATE:${icalDate(c.date_depart)}`)
      lines.push(`DTEND;VALUE=DATE:${nextDay(c.date_depart)}`)
      lines.push(`SUMMARY:Départ · ${esc(c.logement_nom ?? 'Logement')}`)
      lines.push('END:VEVENT')
    }
  }

  // ── Séjours sans contrat (pour ne pas doublonner avec les arr/dep) ────────
  for (const s of sejours ?? []) {
    if (sejourIdsWithContract.has((s as any).id)) continue
    const v = (s as any).voyageurs as { prenom?: string; nom?: string } | null
    const voyageurLabel = v
      ? `${v.prenom ?? ''} ${v.nom ?? ''}`.trim() || 'Voyageur'
      : 'Voyageur'
    const logement = (s as any).logement ?? 'Logement'
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:sejour-${(s as any).id}@guidhote.fr`)
    lines.push(`DTSTAMP:${stamp}`)
    lines.push(`DTSTART;VALUE=DATE:${icalDate((s as any).date_arrivee)}`)
    // date_depart est déjà la date de check-out → exclusive, pas de +1
    lines.push(`DTEND;VALUE=DATE:${icalDate((s as any).date_depart)}`)
    lines.push(fold(`SUMMARY:${esc(titreExport({ voyageur: `Séjour · ${voyageurLabel}`, logement, sansNoms }))}`))
    lines.push('END:VEVENT')
  }

  // ── Réservations importées depuis les feeds Airbnb/Booking/Vrbo ───────────
  // Par défaut on filtre les blocages techniques (Airbnb auto-bloque les dates
  // > 12 mois rolling, "CLOSED - Not available" sur Booking, etc.) qui sont
  // du bruit côté Google Agenda. Opt-in via ?includeBlocked=1 pour les garder.
  const includeBlocked = req.nextUrl.searchParams.get('includeBlocked') === '1'
  // Même règle que le calendrier de l'app : plateforme et logement nommés, et les
  // réservations Booking (titrées « CLOSED ») gardées.
  const resas = new Map(icalReservationsForDisplay(logements ?? [], icalFeeds ?? [], icalEvents ?? []).map(r => [r.id, r]))
  const exportableIcalEvents = includeBlocked
    ? (icalEvents ?? [])
    : (icalEvents ?? []).filter(e => resas.has(e.id) || !isBlockedIcalEvent(e.title, e.description))

  for (const e of exportableIcalEvents) {
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:imported-${e.id}@guidhote.fr`)
    lines.push(`DTSTAMP:${stamp}`)
    if (e.start_time) {
      lines.push(`DTSTART;TZID=Europe/Paris:${icalDT(e.start_date, e.start_time)}`)
      const ed = e.end_date ?? e.start_date
      lines.push(`DTEND;TZID=Europe/Paris:${icalDT(ed, e.end_time ?? e.start_time)}`)
    } else {
      lines.push(`DTSTART;VALUE=DATE:${icalDate(e.start_date)}`)
      // end_date stocké correspond à la dernière nuit → +1 pour DTEND exclusif
      lines.push(`DTEND;VALUE=DATE:${nextDay(e.end_date ?? e.start_date)}`)
    }
    const resa = resas.get(e.id)
    lines.push(fold(`SUMMARY:${esc(resa ? titreExport({ voyageur: resa.label, plateforme: resa.platform, logement: resa.logementName, sansNoms }) : sansNoms ? 'Indisponible' : e.title)}`))
    if (e.description && !sansNoms) lines.push(fold(`DESCRIPTION:${esc(e.description)}`))
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')

  return new Response(lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="calendrier.ics"',
      'Cache-Control': 'no-cache, no-store',
    },
  })
}
