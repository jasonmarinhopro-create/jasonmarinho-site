import 'server-only'
// Lectures de la liste « À faire » (calcul : afaire.ts). Une partie qui échoue
// est journalisée et n'empêche pas les autres.
import { cookies } from 'next/headers'
import type { createClient } from '@/lib/supabase/server'
import { getServiceClient } from '@/lib/supabase/service'
import { ADMIN_MODE_COOKIE } from '@/lib/admin-mode'
import { contractTodos, type ContractTodoInput } from '@/lib/contracts/todo'
import { inScope, type LogementScope } from '@/lib/logements/scope'
import { loadMessagesData, type MessagesData } from '@/lib/messages/load'
import { messagesPrets, messagesPrevus } from '@/lib/messages/prets'
import { loadHostMenageSlots, menageKey } from '@/lib/menage/host-slots'
import { loadProWeek } from '@/lib/menage/pro-week'
import { KINDS, METIERS } from '@/lib/pros/metiers'
import { chargerDemandesRecues } from '@/lib/pros/demandes-recues'
import { addDaysIso, parisToday } from '@/lib/stripe/deposit-window'
import { resumeConnu } from '@/lib/mail/resume-etat'
import { unansweredQuestions, REMIND_MAX_DAYS, type QuestionRow } from '@/lib/chez-nous/unanswered'
import { prosAProposer, proximiteLabel } from '@/lib/demandes/admin'
import { loadDemandesQG } from '@/app/dashboard/admin/qg/demandes-load'
import { lireReglages, REGLAGES_DEFAUT } from './reglages'
import { quand, todosAdmin, todosHote, todosPro, type ContratAFaire, type Todo } from './afaire'

type Supa = Awaited<ReturnType<typeof createClient>>

export const heureParis = () => Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Paris' }))

async function sur<T>(nom: string, p: PromiseLike<T>, repli: T): Promise<T> {
  try { return await p } catch (e) { console.error(`[afaire:${nom}]`, e instanceof Error ? e.message : e); return repli }
}

export async function chargerAFaireHote(db: Supa, userId: string, opts: { scope?: LogementScope | null; messages?: Promise<MessagesData | null> } = {}): Promise<Todo[]> {
  const today = parisToday(), demain = addDaysIso(today, 1), scope = opts.scope ?? null
  const [{ data: logements }, { data: contrats }, { data: relances }, { data: declarations }, { data: feeds }, { data: profil }, mess, slots, { data: faits }, { data: faitsCal }, reglages] = await Promise.all([
    db.from('logements').select('id, nom, contact_menage_nom, contact_menage_tel, ical_airbnb, ical_booking, ical_vrbo, ical_autre').eq('user_id', userId),
    db.from('contracts')
      .select('id, statut, logement_id, logement_nom, date_arrivee, date_depart, stripe_payment_enabled, stripe_payment_status, stripe_deposit_status, locataire_prenom, locataire_nom, locataire_email, montant_caution, montant_loyer, created_at')
      .eq('user_id', userId).neq('statut', 'annule').gte('date_depart', addDaysIso(today, -30)).order('date_arrivee').limit(500),
    db.from('notification_relances').select('cle, fait_at').eq('user_id', userId).gte('fait_at', `${addDaysIso(today, -7)}T00:00:00Z`).limit(500),
    db.from('guest_declarations').select('id, voyageur_nom, logement_nom, deadline_at').eq('user_id', userId).eq('statut', 'a_faire').order('deadline_at').limit(50),
    db.from('ical_feeds').select('id, url, name, last_synced, consecutive_failures').eq('user_id', userId).gte('consecutive_failures', 3),
    db.from('profiles').select('full_name, stripe_onboarding_complete').eq('id', userId).maybeSingle(),
    sur('messages', opts.messages ?? loadMessagesData(db, userId, today, scope), null),
    sur('ménage', loadHostMenageSlots(db, userId, today, demain), []),
    db.from('menage_completions').select('logement_nom, date').eq('host_user_id', userId).gte('date', today).lte('date', demain),
    db.from('calendar_events').select('title, date').eq('user_id', userId).eq('category', 'menage').gte('date', today).lte('date', demain).ilike('description', '%[FAIT]%'),
    sur('réglages', lireReglages(db, userId), REGLAGES_DEFAUT),
  ])
  if (!logements?.length && !contrats?.length && !mess?.stays.length) return []
  const logs = logements ?? []
  const dansScope = (id: string | null, nom: string | null) => inScope(scope, { logement_id: id, nom })
  const prets = mess ? await sur('textes', messagesPrets(db, userId, mess, (profil?.full_name as string | null) ?? null, today, heureParis()), []) : []
  // « Sans personne » seulement chez un hôte qui confie ses ménages : sinon c'est lui qui les fait
  const contact = (l: { contact_menage_nom: string | null; contact_menage_tel: string | null } | undefined) => !!(l?.contact_menage_nom?.trim() || l?.contact_menage_tel?.trim())
  const confie = logs.some(contact)
  const faitsCles = new Set((faits ?? []).map(f => menageKey(f.date, f.logement_nom)))
  const dus = contractTodos((contrats ?? []).filter(c => dansScope(c.logement_id, c.logement_nom)) as unknown as Array<ContratAFaire & ContractTodoInput>, today)
  const payants = (contrats ?? []).filter(c => c.stripe_payment_enabled && (c.date_depart ?? '') >= today).length
  return todosHote({
    today,
    // Ni l'adresse e-mail ni le téléphone ne partent au navigateur
    messages: [...prets.map(({ email: _e, date: _d, ...m }) => m), ...(mess ? messagesPrevus(mess, today, reglages.auto_arrivee) : [])],
    contrats: dus,
    relances: new Map((relances ?? []).map(r => [r.cle as string, String(r.fait_at).slice(0, 10)])),
    declarations: (declarations ?? []).filter(d => dansScope(null, d.logement_nom)),
    calendriers: (feeds ?? []).flatMap(f => {
      const l = logs.find(x => [x.ical_airbnb, x.ical_booking, x.ical_vrbo, x.ical_autre].includes(f.url))
      return dansScope(l?.id ?? null, l?.nom ?? null) ? [{ id: f.id as string, nom: (f.name as string | null) ?? 'ce calendrier', logement: l?.nom ?? null, logementId: l?.id ?? null, depuis: f.last_synced ? String(f.last_synced).slice(0, 10) : null }] : []
    }),
    menages: slots.filter(s => dansScope(s.logementId ?? null, s.logementName)).map(s => ({
      id: s.id, date: s.date, heure: s.startTime, logement: s.logementName,
      sansPersonne: confie && s.date === demain && !contact(logs.find(l => l.id === s.logementId || l.nom === s.logementName)),
      fait: faitsCles.has(menageKey(s.date, s.logementName)) || (faitsCal ?? []).some(e => e.date === s.date && String(e.title).toLowerCase().includes(s.logementName.toLowerCase())),
    })),
    stripeAFinir: profil?.stripe_onboarding_complete ? 0 : payants,
  })
}

async function chargerAFairePros(db: Supa, userId: string): Promise<Todo[]> {
  const today = parisToday()
  const fiches = await Promise.all(KINDS.map(k => db.from(METIERS[k].table).select('id').eq('user_id', userId).limit(1).maybeSingle()))
  const l = await Promise.all(KINDS.map(async (kind, i) => {
    const proId = (fiches[i].data as { id: string } | null)?.id
    if (!proId) return []
    const [dem, docs, week] = await Promise.all([
      sur('demandes', chargerDemandesRecues(db, kind, proId), { contacts: [], gratuit: false }),
      db.from('pro_documents').select('id, title, client_name, client_email, total_ttc, sent_at, issue_date, valid_until')
        .eq('owner_kind', kind).eq('owner_id', proId).eq('kind', 'devis').eq('status', 'envoye').order('created_at', { ascending: false }).limit(50),
      kind === 'cleaner' ? sur('planning', loadProWeek(today, addDaysIso(today, 1)), null) : null,
    ])
    return todosPro({
      today, now: new Date(), espace: METIERS[kind].espace,
      demandes: dem.contacts.filter(c => c.status === 'nouvelle' && (!c.verrouillee || (c as { deblocable?: boolean }).deblocable)).slice(0, 5)
        .map(c => ({ id: c.id, nom: c.verrouillee ? null : c.contact_name || null, created_at: c.created_at, verrouillee: !!c.verrouillee })),
      devis: (docs.data ?? []).filter(d => !d.valid_until || d.valid_until >= today).map(d => ({
        id: d.id, ref: `${kind}:${d.id}`, titre: d.title, client: d.client_name, mail: !!d.client_email, total: Number(d.total_ttc) || 0, envoye: String(d.sent_at ?? d.issue_date ?? today).slice(0, 10),
      })),
      menages: (week?.slots ?? []).map(s => ({ date: s.date, start: s.start, done: s.done })),
    })
  }))
  return l.flat()
}

/** Admin seulement (rôle vérifié par l'appelant) */
export async function chargerAFaireAdmin(): Promise<Todo[]> {
  const db = getServiceClient()
  const head = { count: 'exact' as const, head: true }
  const depuis = new Date(Date.now() - REMIND_MAX_DAYS * 86_400_000).toISOString()
  const [qg, feeds, posts, admins, driing, signalements, idees] = await Promise.all([
    sur('qg', loadDemandesQG(), null),
    db.from('ical_feeds').select('user_id').gte('consecutive_failures', 3).limit(500),
    db.from('chez_nous_posts').select('id, author_id, title, category, reply_count, created_at').eq('reply_count', 0).gte('created_at', depuis).limit(200),
    db.from('profiles').select('id').eq('role', 'admin'),
    db.from('profiles').select('id', head).eq('driing_status', 'pending'),
    db.from('reported_guests').select('id', head).eq('is_validated', false),
    db.from('suggestions').select('id', head).is('treated_at', null),
  ])
  return todosAdmin({
    hotesEnPanne: new Set((feeds.data ?? []).map(f => f.user_id)).size,
    demandes: (qg?.demandes ?? []).filter(d => d.suite.zone === 'toi').map(d => ({
      id: d.id, metier: d.metier, ville: d.ville, recue: d.recue, texte: d.suite.texte,
      pros: prosAProposer(qg!.pros[d.metier], d).filter(p => p.score > 0).slice(0, 3).map(p => ({ id: p.id, nom: p.nom, detail: proximiteLabel(p.score) })),
    })),
    questions: unansweredQuestions((posts.data ?? []) as QuestionRow[], new Set((admins.data ?? []).map(a => a.id as string))).slice(0, 3).map(q => ({ id: q.id, title: q.title })),
    mails: resumeConnu()?.aRepondre ?? 0,
    aValider: (driing.count ?? 0) + (signalements.count ?? 0) + (idees.count ?? 0),
  })
}

export const enModeAdmin = (role: string | null | undefined) => role === 'admin' && cookies().get(ADMIN_MODE_COOKIE)?.value === '1'

/** Toute la liste de la personne connectée : en mode admin, l'admin ; sinon ses logements et ses fiches de pro */
export async function chargerAFaire(db: Supa, userId: string, role: string | null | undefined): Promise<Todo[]> {
  if (enModeAdmin(role)) return chargerAFaireAdmin()
  const [hote, pros] = await Promise.all([sur('hôte', chargerAFaireHote(db, userId), []), sur('pros', chargerAFairePros(db, userId), [])])
  return [...hote, ...pros].sort((a, b) => a.poids - b.poids)
}

/** « Rien à faire, profite » : la prochaine arrivée, quand il y en a une */
export async function phraseCalme(db: Supa, userId: string, role: string | null | undefined): Promise<string> {
  const defaut = 'Je te préviens dès qu’il y a quelque chose.'
  if (enModeAdmin(role)) return 'Aucune demande ne t’attend.'
  const today = parisToday()
  const data = await sur('prochaine arrivée', loadMessagesData(db, userId, today), null)
  const s = data?.stays.filter(x => x.dateArrivee > today).sort((a, b) => a.dateArrivee.localeCompare(b.dateArrivee))[0]
  return s ? `Prochaine arrivée : ${s.prenom ? `${s.prenom}, ` : ''}${quand(s.dateArrivee, today)}.` : defaut
}
