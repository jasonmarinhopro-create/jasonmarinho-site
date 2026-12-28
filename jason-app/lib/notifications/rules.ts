// Règles de rappel (SERVER ONLY) : génèrent les notifications d'un hôte à
// partir de ses données. Idempotentes grâce à dedup_key.
//
// Appelées par le cron quotidien (/api/cron/notifications-engine, 7 h UTC),
// à l'ouverture de la cloche (au plus toutes les 15 min) et par la page
// Notifications. Chaque règle est défensive : une règle cassée est journalisée
// et n'empêche pas les autres de tourner.
//
// Refonte 29/09/2026 : dates à l'heure de Paris (avant : UTC du serveur),
// réservations Airbnb / Booking comprises, départ signalé seulement quand une
// caution attend une décision (le ménage est dans le planning), contrat pas
// encore signé à 7 jours de l'arrivée, plafonds fiscaux calculés sur les mêmes
// recettes que Mes finances (avant : seulement les saisies manuelles), plus
// d'emoji ni de tiret cadratin, liens vers les bonnes pages.
import { allRows } from '@/lib/supabase/all-rows'
import 'server-only'
import { FISCAL_PARAMS_2026 } from '@/lib/lcd/fiscal-params'
import { getServiceClient } from '@/lib/supabase/service'
import { parisToday, addDaysIso } from '@/lib/stripe/deposit-window'
import { icalReservationsForDisplay } from '@/lib/ical/display'
import { buildRevenueLines, totaux, normName } from '@/lib/finances/engine'
import { fiscalCategory } from '@/lib/finances/fiscal'
import { getCachedPublishedActualites } from '@/lib/queries/cache'
import { forAudience } from '@/lib/actualites/audience'
import { listePro } from '@/lib/actualites/journal-pro'
import { datesPro } from '@/lib/actualites/dates-pro'
import { METIERS, KINDS } from '@/lib/pros/metiers'
import { datesARetenir, reunirSujets, type DateRetenue } from '@/lib/actualites/journal'
import { loadMessagesData } from '@/lib/messages/load'
import { lireReglages } from './reglages'
import { arriveesAPreparer, creneauDe, messagesDus, notificationArrivee, notificationRappel } from '@/lib/messages/rappels'
import { createNotification } from './create'
import { shortDate, stayLabel } from './present'

const svc = getServiceClient

type VoyageurJoin = { prenom: string | null; nom: string | null } | Array<{ prenom: string | null; nom: string | null }> | null
function guestName(v: VoyageurJoin): string {
  const one = Array.isArray(v) ? v[0] ?? null : v
  return one ? `${one.prenom ?? ''} ${one.nom ?? ''}`.trim() : ''
}
const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} €`
const endOfDay = (iso: string) => new Date(`${iso}T23:59:59+02:00`)

// ─── Arrivée demain (séjours saisis + réservations Airbnb / Booking) ─────
async function ruleArriveeDemain(userId: string, today: string): Promise<number> {
  const db = svc()
  const tomorrow = addDaysIso(today, 1)
  const [{ data: sejours }, { data: logements }, { data: feeds }, { data: events }] = await Promise.all([
    db.from('sejours')
      .select('id, logement, date_arrivee, date_depart, voyageur_id, voyageurs(prenom, nom, notes)')
      .eq('user_id', userId).is('annule_at', null).eq('date_arrivee', tomorrow),
    db.from('logements').select('nom, ical_airbnb, ical_booking, ical_vrbo, ical_autre').eq('user_id', userId),
    db.from('ical_feeds').select('id, url, name').eq('user_id', userId),
    db.from('ical_events').select('id, feed_id, title, description, start_date, end_date').eq('user_id', userId).eq('start_date', tomorrow),
  ])

  let created = 0
  const covered = new Set<string>()
  for (const s of (sejours ?? []) as Array<{ id: string; logement: string | null; date_arrivee: string; date_depart: string | null; voyageur_id: string | null; voyageurs: VoyageurJoin }>) {
    covered.add(normName(s.logement))
    const nom = guestName(s.voyageurs) || 'Ton voyageur'
    // La note privée ressort au bon moment (promesse de la fiche voyageur)
    const fiche = Array.isArray(s.voyageurs) ? s.voyageurs[0] : s.voyageurs
    const note = ((fiche as { notes?: string | null } | null)?.notes ?? '').trim().replace(/\s+/g, ' ')
    if (await createNotification({
      recipientId: userId, category: 'sejour', type: 'arrivee_demain',
      title: `Arrivée demain : ${nom}`,
      body: `${s.logement ?? 'Ton logement'}${s.date_depart ? `, ${stayLabel(s.date_arrivee, s.date_depart)}` : ''}. ${note ? `Ta note : ${note.length > 160 ? `${note.slice(0, 160)}…` : note}` : "Pense à envoyer les infos d'accès et le lien d'arrivée."}`,
      ctaLabel: 'Voir la fiche voyageur',
      ctaHref: s.voyageur_id ? `/dashboard/voyageurs/${s.voyageur_id}` : '/dashboard/reservations',
      severity: 'info',
      metadata: { sejour_id: s.id },
      dedupKey: `arrivee_demain:sejour_${s.id}`,
      expiresAt: endOfDay(addDaysIso(today, 2)),
    })) created++
  }

  // Réservations importées sans voyageur saisi : rappeler de le compléter
  const icalResas = icalReservationsForDisplay(logements ?? [], feeds ?? [], events ?? [])
  for (const r of icalResas) {
    if (r.dateArrivee !== tomorrow || covered.has(normName(r.logementName))) continue
    const src = r.platform === 'airbnb' ? 'Airbnb' : r.platform === 'booking' ? 'Booking' : r.platform === 'vrbo' ? 'Vrbo' : 'synchronisée'
    if (await createNotification({
      recipientId: userId, category: 'sejour', type: 'arrivee_demain_ical',
      title: `Arrivée demain : réservation ${src}`,
      body: `${r.logementName ?? 'Ton logement'}, ${stayLabel(r.dateArrivee, r.dateDepart)}. Le voyageur n'est pas encore saisi : ajoute-le pour sa déclaration et le suivi.`,
      ctaLabel: 'Compléter la réservation',
      ctaHref: '/dashboard/reservations',
      severity: 'warning',
      dedupKey: `arrivee_demain:ical_${r.id}`,
      expiresAt: endOfDay(addDaysIso(today, 2)),
    })) created++
  }
  return created
}

// ─── Messages aux voyageurs pas encore envoyés (matin, puis soir) ─────────
// Seulement pour les hôtes qui notent leurs messages dans l'app : les autres
// (messages automatiques d'Airbnb…) seraient relancés pour rien.
export async function ruleMessages(userId: string, today: string): Promise<number> {
  const creneau = creneauDe(Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Paris' })))
  if (!creneau) return 0
  const db = svc()
  const { data: sert } = await db.from('message_sends').select('moment').eq('user_id', userId)
    .gte('sent_at', `${addDaysIso(today, -120)}T00:00:00Z`).limit(1)
  if (!sert?.length) return 0
  const d = await loadMessagesData(db as never, userId, today)
  if (!d.tablesReady) return 0
  // Arrivée dans 2 ou 3 jours : une seule fois par séjour, le matin
  let prevue = 0
  const auto = (await lireReglages(db, userId)).auto_arrivee
  if (creneau === 'matin') for (const i of arriveesAPreparer(d, today).filter(x => !(auto && x.stay.email))) {
    const a = notificationArrivee(i, today)
    if (await createNotification({
      recipientId: userId, category: 'sejour', type: 'message_a_envoyer', title: a.titre, body: a.corps,
      ctaLabel: 'Voir le message', ctaHref: '/dashboard/gabarits', severity: 'warning', metadata: { ids: a.ids },
      dedupKey: `arrivee_a_preparer:${i.id}`, expiresAt: endOfDay(i.stay.dateArrivee),
    })) prevue++
  }
  const n = notificationRappel(messagesDus(d, today), d.textes, today, creneau)
  if (!n) return prevue
  return prevue + (await createNotification({
    recipientId: userId, category: 'sejour', type: 'message_a_envoyer',
    title: n.titre, body: n.corps,
    ctaLabel: 'Envoyer le message',
    ctaHref: '/dashboard/gabarits',
    severity: 'warning',
    metadata: { ids: n.ids },
    dedupKey: `message_a_envoyer:${today}:${creneau}`,
    expiresAt: endOfDay(addDaysIso(today, 1)),
  }) ? 1 : 0)
}

/** Rappel du soir (crontab du serveur) : hôtes qui notent leurs messages */
export async function rappelsMessagesDuSoir(): Promise<number> {
  const today = parisToday()
  const { rows } = await allRows<{ user_id: string }>((from, to) => svc().from('message_sends').select('user_id')
    .gte('sent_at', `${addDaysIso(today, -120)}T00:00:00Z`).order('user_id').order('reservation_key').order('moment').range(from, to))
  const ids = [...new Set(rows.map(r => r.user_id))]
  let n = 0
  for (let i = 0; i < ids.length; i += 5) {
    const res = await Promise.all(ids.slice(i, i + 5).map(id => ruleMessages(id, today).catch(e => { console.error('[rules:messages]', e); return 0 })))
    n += res.reduce((a, b) => a + b, 0)
  }
  return n
}

// ─── Inviter un voyageur à revenir (rappel posé par l'hôte sur sa fiche) ───
async function ruleInvitation(userId: string, today: string): Promise<number> {
  const { data } = await svc().from('voyageurs').select('id, prenom, nom, suivi')
    .eq('user_id', userId).not('bloque', 'is', true).gte('suivi->>rappel', addDaysIso(today, -3)).lte('suivi->>rappel', today).limit(50)
  let created = 0
  for (const v of (data ?? []) as Array<{ id: string; prenom: string; nom: string; suivi: { rappel?: string; jamais?: boolean } | null }>) {
    if (!v.suivi?.rappel || v.suivi.jamais) continue
    if (await createNotification({
      recipientId: userId, category: 'sejour', type: 'invitation_voyageur',
      title: `Un petit mot à ${v.prenom} ${v.nom} ?`,
      body: "Tu voulais l'inviter à revenir. Le message est prêt sur sa fiche.",
      ctaLabel: 'Voir le message',
      ctaHref: `/dashboard/voyageurs/${v.id}`,
      severity: 'info',
      dedupKey: `invitation:${v.id}_${v.suivi.rappel}`,
      expiresAt: endOfDay(addDaysIso(today, 14)),
    })) created++
  }
  return created
}

// ─── Dates à retenir du journal, 7 jours avant (abonnés, réglage « rappel ») ───
async function ruleDatesJournal(userId: string, today: string): Promise<number> {
  const db = svc()
  const { data: profil } = await db.from('profiles').select('plan').eq('id', userId).maybeSingle()
  if (!profil?.plan || profil.plan === 'decouverte') return 0
  const [{ data: coches, error }, { data: logements }, actus] = await Promise.all([
    db.from('journal_coches').select('cle').eq('user_id', userId).limit(1000),
    db.from('logements').select('adresse').eq('user_id', userId),
    getCachedPublishedActualites(),
  ])
  // Table absente ou illisible : on ne rappelle pas une date peut-être déjà faite
  if (error) return 0
  const reglees = new Set((coches ?? []).map((c: { cle: string }) => c.cle))
  if (reglees.has('rappel')) return 0
  const adresses = (logements ?? []).map((l: { adresse: string | null }) => l.adresse ?? '').filter(Boolean)
  return prevenirDates(userId, datesARetenir(reunirSujets(forAudience(actus, 'hote')), adresses, today), reglees, '/dashboard/actualites', '')
}

/** Une seule notification par jour d'échéance, dans les 7 jours, pour les dates pas encore réglées */
async function prevenirDates(userId: string, dates: DateRetenue[], reglees: Set<string>, page: string, suffixe: string): Promise<number> {
  const proches = dates.filter(d => d.jours >= 1 && d.jours <= 7 && !reglees.has(d.cle))
  let created = 0
  for (const jour of [...new Set(proches.map(d => d.date))]) {
    const l = proches.filter(d => d.date === jour)
    if (await createNotification({
      recipientId: userId, category: 'fiscal', type: 'date_journal',
      title: l.length === 1 ? `Avant le ${shortDate(jour)} : ${l[0].texte}` : `${l.length} dates à retenir avant le ${shortDate(jour)}`,
      body: l.length === 1 ? [l[0].qui, l[0].detail.risque].filter(Boolean).map(s => String(s).replace(/\.$/, '')).join('. ') + '.' : `${l.map(d => d.texte).join(', ')}.`,
      ctaLabel: 'Voir mes dates',
      ctaHref: `${page}#dates`,
      severity: 'info',
      dedupKey: `date_journal${suffixe}:${jour}`,
      expiresAt: endOfDay(jour),
    })) created++
  }
  return created
}

// ─── Les mêmes rappels pour les pros (journal de leur métier, 25/12/2026) ───
async function ruleDatesJournalPro(userId: string, today: string): Promise<number> {
  const db = svc()
  const fiches = await Promise.all(KINDS.map(k => db.from(METIERS[k].table).select('id').eq('user_id', userId).limit(1)))
  const kinds = KINDS.filter((_, i) => !!fiches[i].data?.length)
  if (!kinds.length) return 0
  const [{ data: coches, error }, actus] = await Promise.all([
    db.from('journal_coches').select('cle').eq('user_id', userId).limit(1000),
    getCachedPublishedActualites(),
  ])
  if (error) return 0
  const reglees = new Set((coches ?? []).map((c: { cle: string }) => c.cle))
  if (reglees.has('rappel')) return 0
  let created = 0
  for (const k of kinds) {
    const m = METIERS[k]
    created += await prevenirDates(userId, datesARetenir(listePro(actus, m.slug), [], today, datesPro(m.slug, today, reglees.has('urssaf-trimestre'))), reglees, `${m.espace}/actualites`, `:${m.slug}`)
  }
  return created
}

// ─── Départ aujourd'hui avec une caution à libérer ────────────────────────
async function ruleCautionDepart(userId: string, today: string): Promise<number> {
  const { data } = await svc().from('contracts')
    .select('id, sejour_id, locataire_prenom, locataire_nom, logement_nom, montant_caution')
    .eq('user_id', userId).neq('statut', 'annule').eq('date_depart', today).eq('stripe_deposit_status', 'held')
  let created = 0
  for (const c of (data ?? []) as Array<{ id: string; sejour_id: string | null; locataire_prenom: string | null; locataire_nom: string | null; logement_nom: string | null; montant_caution: number | null }>) {
    const nom = `${c.locataire_prenom ?? ''} ${c.locataire_nom ?? ''}`.trim() || 'Ton voyageur'
    if (await createNotification({
      recipientId: userId, category: 'sejour', type: 'caution_a_liberer',
      title: `Départ aujourd'hui : caution de ${nom} à libérer`,
      body: `${c.logement_nom ?? 'Ton logement'}. Fais l'état des lieux puis libère la caution${c.montant_caution ? ` de ${eur(Number(c.montant_caution))}` : ''}, ou encaisse-la en cas de dégâts, avant que la carte ne soit débloquée (environ 7 jours après le blocage).`,
      ctaLabel: 'Gérer la caution',
      ctaHref: '/dashboard/contrats',
      severity: 'warning',
      dedupKey: `caution_a_liberer:${c.id}`,
      expiresAt: endOfDay(addDaysIso(today, 5)),
    })) created++
  }
  return created
}

// ─── Contrat pas encore signé à 7 jours de l'arrivée ──────────────────────
async function ruleContratNonSigne(userId: string, today: string): Promise<number> {
  const { data } = await svc().from('contracts')
    .select('id, locataire_prenom, locataire_nom, logement_nom, date_arrivee, date_depart')
    .eq('user_id', userId).eq('statut', 'en_attente')
    .gte('date_arrivee', today).lte('date_arrivee', addDaysIso(today, 7))
  let created = 0
  for (const c of (data ?? []) as Array<{ id: string; locataire_prenom: string | null; locataire_nom: string | null; logement_nom: string | null; date_arrivee: string; date_depart: string | null }>) {
    const nom = `${c.locataire_prenom ?? ''} ${c.locataire_nom ?? ''}`.trim() || 'Ton voyageur'
    if (await createNotification({
      recipientId: userId, category: 'sejour', type: 'contrat_non_signe',
      title: `${nom} n'a pas encore signé son contrat`,
      body: `Arrivée le ${shortDate(c.date_arrivee)}${c.logement_nom ? ` à ${c.logement_nom}` : ''}. Renvoie-lui le lien de signature.`,
      ctaLabel: 'Copier le lien',
      ctaHref: '/dashboard/contrats',
      severity: 'warning',
      dedupKey: `contrat_non_signe:${c.id}`,
      expiresAt: endOfDay(c.date_arrivee),
    })) created++
  }
  return created
}

// ─── Plafonds fiscaux (France), sur les recettes de Mes finances ─────────
async function rulePlafondsFiscaux(userId: string, today: string): Promise<number> {
  const db = svc()
  const annee = today.slice(0, 4)
  const debut = `${annee}-01-01`
  const fin = `${annee}-12-31`
  // Lecture par paquets (24/11/2026) : au-delà de 1 000 lignes, les recettes
  // étaient sous-comptées et l'alerte de plafond pouvait ne jamais partir.
  const rows = <T,>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) =>
    allRows<T>(q).then(r => ({ data: r.rows }))
  const [{ data: logements }, { data: sejours }, { data: contracts }, { data: entries }] = await Promise.all([
    db.from('logements').select('id, nom, pays, type_logement, classement_etoiles, gere_conciergerie').eq('user_id', userId),
    rows((from, to) => db.from('sejours')
      .select('id, voyageur_id, logement, date_arrivee, date_depart, montant, commission_montant, contrat_plateforme, a_declarer, created_at')
      .eq('user_id', userId).is('annule_at', null).gte('date_arrivee', debut).lte('date_arrivee', fin).order('id').range(from, to)),
    rows((from, to) => db.from('contracts')
      .select('id, sejour_id, statut, montant_loyer, date_arrivee, date_depart, logement_nom, logement_id, locataire_prenom, locataire_nom, stripe_payment_enabled, stripe_payment_status, created_at')
      .eq('user_id', userId).neq('statut', 'annule').gte('date_arrivee', debut).lte('date_arrivee', fin).order('id').range(from, to)),
    rows((from, to) => db.from('revenus_entries')
      .select('id, logement_nom, montant, date_paiement, mode_paiement, type_paiement, description, a_declarer')
      .eq('user_id', userId).gte('date_paiement', debut).lte('date_paiement', fin).order('id').range(from, to)),
  ])
  // Logements gérés pour un propriétaire : c'est lui qui déclare leurs recettes
  const geres = (logements ?? []).filter(l => l.gere_conciergerie === true)
  const fr = (logements ?? []).filter(l => (l.pays ?? 'FR') === 'FR' && !geres.includes(l))
  if (fr.length === 0) return 0

  const lines = buildRevenueLines({ sejours: (sejours ?? []) as never, contracts: (contracts ?? []) as never, entries: (entries ?? []) as never, today })
    .filter(l => !geres.some(g => g.id === l.logementId || normName(g.nom) === normName(l.logementNom)))
  const t = totaux(lines, [], [], debut, fin, today)
  const recettes = t.revenus + t.aVenir
  if (recettes <= 0) return 0

  const tousClasses = fr.every(l => fiscalCategory({ typeLogement: l.type_logement, classementEtoiles: l.classement_etoiles }) !== 'nonClasse')
  const mb = FISCAL_PARAMS_2026.microBic
  const seuils = [
    tousClasses
      ? { code: 'micro_classe', plafond: mb.classe.plafond, label: `plafond du micro-BIC (${eur(mb.classe.plafond)}, meublé classé)`, apres: 'Au-delà deux années de suite, tu passes au régime réel.' }
      : { code: 'micro_non_classe', plafond: mb.nonClasse.plafond, label: `plafond du micro-BIC (${eur(mb.nonClasse.plafond)}, meublé non classé)`, apres: 'Au-delà deux années de suite, tu passes au régime réel. Le classement du logement relève ce plafond.' },
    { code: 'cotisations_23k', plafond: FISCAL_PARAMS_2026.ei.seuilLmp, label: `seuil de ${eur(FISCAL_PARAMS_2026.ei.seuilLmp)} de recettes`, apres: 'Au-delà, des cotisations sociales Urssaf sont dues, même en LMNP, à la place des prélèvements sociaux.' },
  ]

  let created = 0
  for (const s of seuils) {
    if (recettes < s.plafond * 0.8) continue
    const atteint = recettes >= s.plafond
    const detail = t.aVenir > 0 ? ` (dont ${eur(t.aVenir)} de réservations à venir)` : ''
    if (await createNotification({
      recipientId: userId, category: 'fiscal',
      type: atteint ? `plafond_${s.code}_atteint` : `plafond_${s.code}_proche`,
      title: atteint ? `Tu dépasses le ${s.label}` : `Tu approches du ${s.label}`,
      body: `Tes recettes ${annee} atteignent ${eur(recettes)}${detail}, soit ${Math.round(recettes / s.plafond * 100)} % du seuil. ${s.apres}`,
      ctaLabel: 'Voir ma fiscalité',
      ctaHref: '/dashboard/finances/fiscalite',
      severity: atteint ? 'error' : 'warning',
      metadata: { recettes, plafond: s.plafond, annee },
      dedupKey: `plafond_${s.code}_${atteint ? 100 : 80}:${annee}`,
      expiresAt: new Date(`${annee}-12-31T23:59:59+01:00`),
    })) created++
  }
  return created
}

// ─── Stripe commencé mais pas terminé ────────────────────────────────────
async function ruleStripeIncomplete(userId: string, today: string): Promise<number> {
  const db = svc()
  const { data: profile } = await db.from('profiles').select('stripe_account_id, stripe_onboarding_complete').eq('id', userId).maybeSingle()
  if (!profile || profile.stripe_onboarding_complete) return 0
  const { count } = await db.from('contracts').select('id', { count: 'exact', head: true })
    .eq('user_id', userId).eq('stripe_payment_enabled', true).neq('statut', 'annule')
  if (!profile.stripe_account_id && !count) return 0
  const ok = await createNotification({
    recipientId: userId, category: 'sync', type: 'stripe_incomplet',
    title: 'Termine ton inscription Stripe',
    body: count
      ? `${count} contrat${count > 1 ? 's proposent' : ' propose'} le paiement en ligne, mais ton compte Stripe n'est pas terminé : les loyers et cautions ne peuvent pas encore être encaissés.`
      : 'Ton compte Stripe est ouvert mais pas terminé : le paiement en ligne et la caution par empreinte ne sont pas encore disponibles.',
    ctaLabel: 'Terminer maintenant',
    ctaHref: '/dashboard/profil#stripe',
    severity: 'warning',
    dedupKey: `stripe_incomplet:${today.slice(0, 7)}`,
    expiresAt: endOfDay(addDaysIso(today, 30)),
  })
  return ok ? 1 : 0
}

// ─── Synchro iCal en échec ────────────────────────────────────────────────
// 3 échecs de suite (URL régénérée côté plateforme, annonce supprimée…).
// Une alerte par flux et par dernière synchro réussie. Colonnes de la
// migration 20260927_107 : si elle manque, la requête échoue et on renvoie 0.
async function ruleSyncFailed(userId: string): Promise<number> {
  const { data: feeds, error } = await svc().from('ical_feeds')
    .select('id, name, last_synced, consecutive_failures, last_sync_error')
    .eq('user_id', userId).gte('consecutive_failures', 3)
  if (error || !feeds) return 0
  let created = 0
  for (const f of feeds as Array<{ id: string; name: string | null; last_synced: string | null; consecutive_failures: number; last_sync_error: string | null }>) {
    if (await createNotification({
      recipientId: userId, category: 'sync', type: 'sync_failed',
      title: `Calendrier plus synchronisé : ${f.name ?? 'flux iCal'}`,
      body: `Les ${f.consecutive_failures} dernières synchronisations ont échoué${f.last_sync_error ? ` (${f.last_sync_error})` : ''}. Les nouvelles réservations n'arrivent plus dans le calendrier ni dans le planning ménage : recopie le lien iCal de la plateforme sur la fiche du logement.`,
      ctaLabel: 'Voir mes logements',
      ctaHref: '/dashboard/logements',
      severity: 'error',
      dedupKey: `sync_failed:${f.id}:${f.last_synced ?? 'jamais'}`,
    })) created++
  }
  return created
}

// ─── Orchestrateur ────────────────────────────────────────────────────────
export interface RulesRunResult {
  arriveeDemain: number
  cautionDepart: number
  contratNonSigne: number
  plafonds: number
  stripeIncomplete: number
  syncFailed: number
  invitation: number
  datesJournal: number
  messages: number
  total: number
  durationMs: number
}

/** Exécute toutes les règles d'un hôte. Ne lève jamais. */
export async function runNotificationRules(userId: string): Promise<RulesRunResult> {
  const t0 = Date.now()
  const today = parisToday()
  const safe = async (fn: () => Promise<number>, name: string): Promise<number> => {
    try { return await fn() } catch (e) { console.error(`[rules:${name}]`, e); return 0 }
  }
  const [arriveeDemain, cautionDepart, contratNonSigne, plafonds, stripeIncomplete, syncFailed, invitation, datesJournal, messages] = await Promise.all([
    safe(() => ruleArriveeDemain(userId, today), 'arrivee_demain'),
    safe(() => ruleCautionDepart(userId, today), 'caution_depart'),
    safe(() => ruleContratNonSigne(userId, today), 'contrat_non_signe'),
    safe(() => rulePlafondsFiscaux(userId, today), 'plafonds'),
    safe(() => ruleStripeIncomplete(userId, today), 'stripe_incomplete'),
    safe(() => ruleSyncFailed(userId), 'sync_failed'),
    safe(() => ruleInvitation(userId, today), 'invitation'),
    safe(async () => await ruleDatesJournal(userId, today) + await ruleDatesJournalPro(userId, today), 'dates_journal'),
    safe(() => ruleMessages(userId, today), 'messages'),
  ])
  return {
    arriveeDemain, cautionDepart, contratNonSigne, plafonds, stripeIncomplete, syncFailed, invitation, datesJournal, messages,
    total: arriveeDemain + cautionDepart + contratNonSigne + plafonds + stripeIncomplete + syncFailed + invitation + datesJournal + messages,
    durationMs: Date.now() - t0,
  }
}

// ─── Ménage de la table ───────────────────────────────────────────────────
/** Supprime les notifications expirées et celles lues depuis plus de 60 jours */
export async function purgeExpiredNotifications(): Promise<number> {
  const db = svc()
  let n = 0
  const expired = await db.from('notifications').delete().lt('expires_at', new Date().toISOString()).select('id')
  if (expired.error) console.error('[purgeExpired]', expired.error)
  else n += expired.data?.length ?? 0
  const oldRead = await db.from('notifications').delete().lt('read_at', new Date(Date.now() - 60 * 86_400_000).toISOString()).select('id')
  if (oldRead.error) console.error('[purgeOldRead]', oldRead.error)
  else n += oldRead.data?.length ?? 0
  return n
}
