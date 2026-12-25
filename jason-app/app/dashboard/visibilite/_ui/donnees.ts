// Tout ce que lisent « Cette semaine » et « Groupes » (25/12/2026) : nuits
// libres par logement, groupes qui conviennent, anciens voyageurs venus en
// direct, et ce que l'hôte a déjà fait.
import { createClient } from '@/lib/supabase/server'
import { allRows } from '@/lib/supabase/all-rows'
import { parisToday } from '@/lib/stripe/deposit-window'
import { getCachedCommunityGroups } from '@/lib/queries/cache'
import { groupsFor } from '@/lib/pros/groupes-clients'
import { feedsInScope, normNom } from '@/lib/logements/scope'
import { shiftDay } from '@/lib/calendar/stays'
import { nuitsPrises } from '@/lib/voyageurs-direct/nuits'
import { villeDeLAdresse, type LogementMessage, type Statut } from '@/lib/voyageurs-direct/message'
import { groupesPour, lieuxDe, nomPropre } from '@/lib/voyageurs-direct/groupes'
import { anciensAInviter, provenance, type ActionFaite, type Ancien, type VoyageurLu } from '@/lib/voyageurs-direct/plan'
import { cleanReglages, type Reglages } from '@/lib/voyageurs-direct/google'

export interface LogementTv extends LogementMessage {
  id: string
  prises: string[]
  /** Un calendrier relié ou des réservations saisies : les nuits libres sont fiables */
  connu: boolean
  lieux: string[]
  /** Groupes qui conviennent, dans l'ordre */
  proposes: string[]
  mp: boolean
}
export interface GroupeTv { id: string; nom: string; membres: number; prive: boolean }
export interface DonneesTv {
  today: string
  logements: LogementTv[]
  /** Logement choisi dans le menu */
  choisi: string | null
  groupes: Record<string, GroupeTv>
  rejoints: string[]
  actions: ActionFaite[]
  anciens: Array<Ancien & { email: string | null; telephone: string | null }>
  prenoms: Record<string, string>
  /** Voyageurs qui ont réservé après le message de l'hôte */
  revenus: string[]
  provenance: ReturnType<typeof provenance>
  statut: Statut | null
  posts: Array<{ id: string; logementId: string | null; texte: string }>
}

type Client = Awaited<ReturnType<typeof createClient>>
/** Réglages de l'hôte ; {} tant que la migration 246 manque */
export async function lireReglages(supabase: Client, userId: string): Promise<Reglages> {
  const { data } = await supabase.from('visibilite_reglages').select('reglages').eq('user_id', userId).maybeSingle()
  return cleanReglages(data?.reglages)
}
/** Page de réservation en direct : Driing d'abord (l'ancien champ « site » pouvait contenir Driing) */
export const lienDirect = (l: { lien_driing: string | null; lien_site_direct: string | null }) => l.lien_driing?.trim() || l.lien_site_direct?.trim() || null

const COLS = 'id, nom, adresse, type_logement, capacite_max, nb_chambres, equipements, prix_direct_nuit, lien_driing, lien_site_direct, numero_enregistrement, numero_al, pays, animaux_acceptes, ical_airbnb, ical_booking, ical_vrbo, ical_autre'
const jour = (ts: string) => new Date(ts).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })

export async function lireDonnees(userId: string, choisi: string | null): Promise<DonneesTv> {
  const supabase = await createClient()
  const today = parisToday(), lundi = shiftDay(today, -7)
  const [log, groupes, mems, sejours, voyageurs, contrats, feeds, events, acts, reglages, trouves, posts] = await Promise.all([
    supabase.from('logements').select(COLS).eq('user_id', userId).order('created_at'),
    getCachedCommunityGroups().then(g => groupsFor(g, 'hote').filter(x => x.platform === 'facebook')),
    supabase.from('user_community_memberships').select('group_id, status').eq('user_id', userId),
    allRows(async (a, b) => await supabase.from('sejours').select('id, voyageur_id, logement, date_arrivee, date_depart, contrat_plateforme, created_at').eq('user_id', userId).is('annule_at', null).not('date_arrivee', 'is', null).order('id').range(a, b)),
    allRows(async (a, b) => await supabase.from('voyageurs').select('id, prenom, nom, source, bloque, email, telephone, suivi').eq('user_id', userId).order('id').range(a, b)),
    supabase.from('contracts').select('logement_id, logement_nom, date_arrivee, date_depart').eq('user_id', userId).neq('statut', 'annule').gt('date_depart', lundi).limit(500),
    supabase.from('ical_feeds').select('id, url').eq('user_id', userId),
    supabase.from('ical_events').select('feed_id, start_date, end_date').eq('user_id', userId).gte('end_date', lundi).lte('start_date', shiftDay(today, 40)).order('start_date').limit(1000),
    supabase.from('visibilite_actions').select('type, group_id, voyageur_id, logement_id, du, au, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(200),
    lireReglages(supabase, userId),
    supabase.from('sejours').select('id, trouve_par').eq('user_id', userId).not('trouve_par', 'is', null).limit(1000),
    supabase.from('user_facebook_posts').select('id, logement_id, content').eq('user_id', userId).order('updated_at', { ascending: false }),
  ])
  // Lecture ratée : la page d'erreur, jamais une nuit louée montrée comme libre
  const rate = log.error ?? sejours.error ?? contrats.error ?? feeds.error ?? events.error
  if (rate) throw new Error(`trouver des voyageurs : ${rate.message}`)

  type Log = { id: string; nom: string | null; adresse: string | null; type_logement: string | null; capacite_max: number | null; nb_chambres: number | null; equipements: string[] | null; prix_direct_nuit: number | null; lien_driing: string | null; lien_site_direct: string | null; numero_enregistrement: string | null; numero_al: string | null; pays: string | null; animaux_acceptes?: boolean | null; ical_airbnb: string | null; ical_booking: string | null; ical_vrbo: string | null; ical_autre: string | null }
  const logs = (log.data ?? []) as unknown as Log[]
  const lesSejours = sejours.rows as Array<{ id: string; voyageur_id: string | null; logement: string | null; date_arrivee: string; date_depart: string | null; contrat_plateforme: string | null; created_at: string }>
  const seul = logs.length === 1
  const evts = (events.data ?? []) as Array<{ feed_id: string; start_date: string; end_date: string | null }>

  const logements: LogementTv[] = logs.map(l => {
    const nom = l.nom ?? ''
    const ici = (n: string | null) => normNom(n) === normNom(nom) || (seul && !n)
    const flux = seul ? feeds.data ?? [] : feedsInScope({ id: l.id, nom }, logs, feeds.data ?? [])
    const ids = new Set(flux.map(f => f.id))
    const mesSejours = lesSejours.filter(s => ici(s.logement))
    const stays = [
      ...mesSejours.map(s => ({ arrivee: s.date_arrivee, depart: s.date_depart })),
      ...(contrats.data ?? []).filter(c => c.logement_id === l.id || (!c.logement_id && ici(c.logement_nom))).map(c => ({ arrivee: c.date_arrivee as string, depart: c.date_depart as string })),
      // Réservations et dates fermées sur les plateformes : aucune des deux n'est à remplir (end_date = dernière nuit)
      ...evts.filter(e => ids.has(e.feed_id)).map(e => ({ arrivee: e.start_date, depart: shiftDay(e.end_date ?? e.start_date, 1) })),
    ].filter(s => s.arrivee)
    const equipements = l.equipements ?? [], lieux = lieuxDe(l.adresse)
    const animaux = l.animaux_acceptes === true || equipements.some(e => /anima|chien/i.test(e))
    return {
      id: l.id, nom, type: l.type_logement, ville: villeDeLAdresse(l.adresse), capacite: l.capacite_max, chambres: l.nb_chambres, equipements,
      prixDirect: l.prix_direct_nuit, lien: lienDirect(l), numero: ((l.pays ?? 'FR') === 'PT' ? l.numero_al : l.numero_enregistrement)?.trim() || null,
      prises: nuitsPrises(stays, today), connu: ids.size > 0 || mesSejours.some(s => (s.date_depart ?? s.date_arrivee) > today),
      lieux, proposes: groupesPour(groupes, { lieux, type: l.type_logement, animaux }).map(g => g.id), mp: (reglages.mp ?? []).includes(l.id),
    }
  })

  const statuts = new Map((mems.data ?? []).map(m => [m.group_id as string, m.status as string]))
  const rejoints = groupes.filter(g => statuts.get(g.id) === 'joined').map(g => g.id)
  // Groupes écartés par l'hôte : gardés, mais en fin de liste
  const ranger = (ids: string[]) => [...ids.filter(i => statuts.get(i) !== 'dismissed'), ...ids.filter(i => statuts.get(i) === 'dismissed')]
  for (const l of logements) l.proposes = ranger(l.proposes)
  if (!logements.length) logements.push({ id: '', nom: '', type: null, ville: null, capacite: null, chambres: null, equipements: [], prixDirect: null, lien: null, numero: null, prises: [], connu: false, lieux: [], proposes: ranger(groupesPour(groupes, { lieux: [], type: null, animaux: false }).map(g => g.id)), mp: false })

  const actions: ActionFaite[] = ((acts.data ?? []) as Array<{ type: 'groupe' | 'voyageur'; group_id: string | null; voyageur_id: string | null; logement_id: string | null; du: string | null; au: string | null; created_at: string }>)
    .map(a => ({ type: a.type, groupId: a.group_id, voyageurId: a.voyageur_id, logementId: a.logement_id, du: a.du, au: a.au, jour: jour(a.created_at) }))

  const lesVoyageurs = voyageurs.rows as Array<Omit<VoyageurLu, 'sejours'>>
  const parVoyageur = new Map<string, typeof lesSejours>()
  for (const s of lesSejours) if (s.voyageur_id) parVoyageur.set(s.voyageur_id, [...(parVoyageur.get(s.voyageur_id) ?? []), s])
  const contact = new Map(lesVoyageurs.map(v => [v.id, v]))
  const anciens = anciensAInviter(lesVoyageurs.map(v => ({ ...v, sejours: parVoyageur.get(v.id) ?? [] })), today).slice(0, 12)
    .map(a => ({ ...a, email: contact.get(a.id)?.email ?? null, telephone: contact.get(a.id)?.telephone ?? null }))
  const trouve = new Map((trouves.data ?? []).map(t => [t.id as string, t.trouve_par as string]))
  const ecrits = actions.filter(a => a.voyageurId)

  const utiles = new Set([...rejoints, ...logements.flatMap(l => l.proposes), ...actions.flatMap(a => a.groupId ?? [])])
  return {
    today, logements, choisi, rejoints, actions, anciens,
    groupes: Object.fromEntries(groupes.filter(g => utiles.has(g.id)).map(g => [g.id, { id: g.id, nom: nomPropre(g.name), membres: g.members_count, prive: /groupe priv[ée]/i.test(g.description ?? '') }])),
    prenoms: Object.fromEntries(ecrits.map(a => [a.voyageurId!, contact.get(a.voyageurId!)?.prenom ?? 'un voyageur'])),
    revenus: ecrits.filter(a => (parVoyageur.get(a.voyageurId!) ?? []).some(s => jour(s.created_at) > a.jour && s.date_arrivee > a.jour)).map(a => a.voyageurId!),
    provenance: provenance(lesSejours.flatMap(s => { const v = s.voyageur_id ? contact.get(s.voyageur_id) : null; return v ? [{ id: s.id, prenom: v.prenom?.trim() ?? '', source: v.source, plateforme: s.contrat_plateforme, trouve: trouve.get(s.id) ?? null, cree: jour(s.created_at) }] : [] }), today),
    statut: reglages.statut ?? null,
    posts: ((posts.data ?? []) as Array<{ id: string; logement_id: string | null; content: string }>).map(p => ({ id: p.id, logementId: p.logement_id, texte: p.content })),
  }
}
