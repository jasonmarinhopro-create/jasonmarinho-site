// Demande inversée (12/10/2026) : règles pures, testées (rules.test.ts).
// L'hôte décrit son besoin, la demande part aux pros les plus proches de
// l'annuaire capables d'y répondre (3 au plus par vague). Relais par pro
// (06/12/2026, Jason) : chaque pro qui n'a pas touché à la demande 48 h après
// l'avoir reçue est remplacé par un autre, tant qu'aucun pro ne l'a prise en
// main ; sans pro dans la zone, elle part aux pros qui s'inscrivent dans les 30
// jours. Offre des pros (06/12/2026) : un pro gratuit reçoit sa première
// demande en entier (demande offerte), puis seulement un aperçu sans les
// coordonnées (3 aperçus au plus par demande). Le besoin peut être présenté ailleurs SANS les coordonnées de l'hôte
// (`anonymizedNeed`, décision de Jason).

import { citySlugOf } from '@/lib/visibility/city-page'
import { readEtablissement, CLIENTELES, type Clientele } from '@/lib/pros/clienteles'
import { SPECIALITES_DEPANNAGE } from '@/lib/pros/metiers'

export type DemandeMetier = 'photographe' | 'menage' | 'depannage'

export const PROS_PAR_VAGUE = 3
/** Une demande peut viser plusieurs villes (29/10/2026, conciergerie multi-secteurs) : 5 au plus en tout */
export const VILLES_MAX = 5
export const VAGUES_MAX = 3
export const RELANCE_APRES_H = 48
/** Pros qui reçoivent une même demande en entier, relais compris */
export const PROS_MAX_PAR_DEMANDE = PROS_PAR_VAGUE * VAGUES_MAX
/** Aperçus verrouillés envoyés au plus par demande (pros gratuits qui ont utilisé leur demande offerte) */
export const APERCUS_MAX = 3
/** Un aperçu se débloque au paiement tant que la demande a moins de 30 jours et n'est pas fermée */
export const DEBLOCAGE_JOURS = 30
export const NOUVEAUX_PROS_JOURS = 30
export const CONSERVATION_MOIS = 12

export const LOGEMENTS = ['Studio ou T1', 'T2 ou T3', 'T4 et plus', 'Maison', 'Plusieurs logements'] as const
/** Taille d'un hôtel ou d'une conciergerie (24/10/2026), rangée dans `logement` */
export const TAILLES_HOTEL = ['Moins de 15 chambres', '15 à 50 chambres', 'Plus de 50 chambres'] as const
export const TAILLES_CONCIERGERIE = ['2 à 5 logements', '6 à 20 logements', 'Plus de 20 logements'] as const
/** Tailles proposées selon le type d'hébergement (gîte et logement Airbnb : les tailles d'un logement) */
export function taillesPour(etablissement: string | null | undefined): readonly string[] {
  return etablissement === 'hotel' ? TAILLES_HOTEL : etablissement === 'conciergerie' ? TAILLES_CONCIERGERIE : LOGEMENTS
}
export const QUAND = ['Au plus vite', 'Dans le mois', 'Dans 1 à 3 mois', 'Je me renseigne'] as const
export const FREQUENCES = ['Des ménages réguliers entre deux voyageurs', 'Un ménage ponctuel (remise en état, fin de saison)'] as const
/** Besoin d'un hôte qui cherche un photographe (17/10/2026 : vidéastes dans l'annuaire), rangé dans `frequence` */
export const PRESTATIONS_PHOTO = ['Des photos', 'Une vidéo', 'Des photos et une vidéo', 'Des photos avec vues au drone', 'Une vidéo avec vues au drone'] as const
/** Dépannage (31/10/2026) : la spécialité demandée, rangée dans `frequence` (libellés du registre) */
export const BESOINS_DEPANNAGE = SPECIALITES_DEPANNAGE.map(s => s.label)
/** Dépannage : délai, rangé dans `quand` (l'urgence compte plus que le mois) */
export const QUAND_DEPANNAGE = ['En urgence', 'Dans la semaine', 'Dans le mois', 'Je me renseigne'] as const

export interface DemandeInput {
  metier: DemandeMetier
  /** Type d'hébergement (lib/pros/clienteles.ts) ; null = logement d'un hôte (demandes d'avant le 24/10/2026) */
  etablissement?: Clientele | null
  ville: string
  logement: string | null
  quand: string | null
  frequence: string | null
  budget: string | null
  message: string | null
  nom: string
  email: string
  telephone: string | null
  source: string | null
  /** Villes en plus de `ville`, même demande (une demande par ville à l'envoi) */
  autresVilles?: string[]
}

const txt = (v: unknown, max: number) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, max)
const oneOf = (v: unknown, list: readonly string[]) => (typeof v === 'string' && list.includes(v) ? v : null)
const villeKey = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

/** Villes en plus de la ville principale : sans doublon (accents et casse ignorés), 2 à 80 caractères, VILLES_MAX - 1 au plus */
export function cleanAutresVilles(raw: unknown, ville: string): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set([villeKey(ville)])
  const out: string[] = []
  for (const v of raw) {
    const c = txt(v, 80)
    const k = villeKey(c)
    if (c.length < 2 || !k || seen.has(k)) continue
    seen.add(k)
    out.push(c)
    if (out.length >= VILLES_MAX - 1) break
  }
  return out
}

/** Valide le formulaire. Erreur en clair pour l'hôte, sinon la demande propre. */
export function cleanDemande(body: Record<string, unknown>): { value: DemandeInput } | { error: string } {
  const metier = body.metier === 'menage' || body.metier === 'photographe' || body.metier === 'depannage' ? body.metier : null
  if (!metier) return { error: 'Choisis ce que tu cherches : un photographe, une équipe de ménage ou un pro du dépannage.' }
  const ville = txt(body.ville, 80)
  if (ville.length < 2) return { error: 'Indique la ville de ton logement.' }
  const nom = txt(body.nom, 80)
  if (nom.length < 2) return { error: 'Indique ton prénom et ton nom.' }
  const email = txt(body.email, 160).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'Ton adresse e-mail semble incorrecte.' }
  if (body.consent !== true) return { error: 'Coche la case pour que ta demande puisse être transmise aux pros.' }
  const message = txt(body.message, 1500) || null
  const tel = txt(body.telephone, 30).replace(/[^\d+ .()-]/g, '')
  const etablissement = readEtablissement(body.etablissement)
  return {
    value: {
      metier,
      etablissement,
      ville,
      logement: oneOf(body.logement, taillesPour(etablissement)),
      quand: oneOf(body.quand, metier === 'depannage' ? QUAND_DEPANNAGE : QUAND),
      frequence: oneOf(body.frequence, metier === 'menage' ? FREQUENCES : metier === 'depannage' ? BESOINS_DEPANNAGE : PRESTATIONS_PHOTO),
      budget: txt(body.budget, 60) || null,
      message,
      nom,
      email,
      telephone: tel.replace(/\D/g, '').length >= 9 ? tel : null,
      source: txt(body.source, 200) || null,
      autresVilles: cleanAutresVilles(body.villes, ville),
    },
  }
}

// ── Même demande envoyée deux fois ───────────────────────────────────

/** Une demande identique renvoyée dans ce délai rejoint la première (30/12/2026) */
export const DOUBLON_JOURS = 7
const pareil = (a: string | null | undefined, b: string | null | undefined) => villeKey(a ?? '') === villeKey(b ?? '')

export type DemandeComparable = Pick<DemandeInput, 'metier' | 'etablissement' | 'ville' | 'logement' | 'quand' | 'frequence' | 'budget' | 'message' | 'email'>

/**
 * Un hôte qui visite deux fiches et décrit deux fois le même besoin : tout doit
 * être identique, message compris. Au moindre écart (autre logement, autre
 * délai), c'est une autre demande, jamais fusionnée.
 */
export function memeDemande(a: DemandeComparable, b: DemandeComparable): boolean {
  return a.metier === b.metier && a.email.trim().toLowerCase() === b.email.trim().toLowerCase()
    && (a.etablissement ?? 'lcd') === (b.etablissement ?? 'lcd')
    && pareil(a.ville, b.ville) && pareil(a.logement, b.logement) && pareil(a.quand, b.quand)
    && pareil(a.frequence, b.frequence) && pareil(a.budget, b.budget) && pareil(a.message, b.message)
}

// ── Rapprochement avec les pros ─────────────────────────────────────

export interface ProCandidat {
  id: string
  ville: string | null
  zone_couverte: string | null
  villes_couvertes?: string[] | null
  contacts_count?: number | null
  created_at?: string | null
  /** Photographes : photo, video ou photo_video, et options (drone…) */
  metier?: string | null
  options?: string[] | null
  /** Clientèles cochées sur la fiche (hôtels, conciergeries…) */
  clienteles?: string[] | null
  /** Dépannage : spécialités cochées sur la fiche */
  specialites?: string[] | null
}

/** Dépannage : identifiant de la spécialité demandée (« Plomberie » → plomberie), null sinon */
export function specialiteDuBesoin(besoin: string | null | undefined): string | null {
  return SPECIALITES_DEPANNAGE.find(s => s.label === besoin)?.id ?? null
}
const specLabel = (id: string) => SPECIALITES_DEPANNAGE.find(s => s.id === id)?.label.toLowerCase() ?? id

/** 1 si le pro indique travailler pour ce type d'hébergement (hôtel, conciergerie, gîte) ; le logement Airbnb n'ordonne rien */
export function clienteleDuPro(pro: ProCandidat, etablissement: string | null | undefined): 0 | 1 {
  return etablissement && etablissement !== 'lcd' && (pro.clienteles ?? []).includes(etablissement) ? 1 : 0
}

/** Ce que demande l'hôte (photo, vidéo, drone), lu dans `frequence` ; null = rien de précis */
export function besoinPhoto(besoin: string | null | undefined): { photo: boolean; video: boolean; drone: boolean } | null {
  switch (besoin) {
    case 'Des photos': return { photo: true, video: false, drone: false }
    case 'Une vidéo': return { photo: false, video: true, drone: false }
    case 'Des photos et une vidéo': return { photo: true, video: true, drone: false }
    case 'Des photos avec vues au drone': return { photo: true, video: false, drone: true }
    case 'Une vidéo avec vues au drone': return { photo: false, video: true, drone: true }
    default: return null
  }
}

function faitPar(pro: ProCandidat) {
  const m = pro.metier ?? 'photo'
  return { photo: m !== 'video', video: m !== 'photo', drone: (pro.options ?? []).includes('drone') }
}

/** 2 = fait tout ce que l'hôte demande, 1 = en partie, 0 = ne fait pas ce qui est demandé */
export type Adequation = 0 | 1 | 2

/**
 * Le pro fait-il ce que l'hôte demande, d'après le métier et les options de sa fiche ?
 * - 0 : aucun des supports demandés (photographe seul pour « Une vidéo », vidéaste seul pour « Des photos ») :
 *   jamais envoyé automatiquement, Jason peut le transmettre à la main depuis le QG
 * - 1 : en partie (photos et vidéo demandées, il n'en fait qu'une ; drone demandé, pas indiqué sur sa fiche)
 * - 2 : tout ce qui est demandé ; sans besoin précis, 2 pour qui fait de la photo, 1 pour un vidéaste seul
 */
export function convientAuBesoin(pro: ProCandidat, besoin: string | null | undefined): Adequation {
  // Dépannage : la spécialité demandée, ou en partie un multiservice
  const spec = specialiteDuBesoin(besoin)
  if (spec) {
    const s = pro.specialites ?? []
    return s.includes(spec) ? 2 : s.includes('multiservice') ? 1 : 0
  }
  const b = besoinPhoto(besoin)
  const f = faitPar(pro)
  if (!b) return f.photo ? 2 : 1
  const voulus = [b.photo && 'photo', b.video && 'video'].filter(Boolean) as Array<'photo' | 'video'>
  const faits = voulus.filter(k => f[k])
  if (!faits.length) return 0
  if (faits.length < voulus.length) return 1
  if (b.drone && !f.drone) return 1
  return 2
}

const QUOI = { photo: 'la photo', video: 'la vidéo', drone: 'les vues au drone' } as const
const liste = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} et ${xs[xs.length - 1]}`)

/** Ce que l'hôte demande et que le pro ne propose pas d'après sa fiche (vide si tout correspond) */
export function manquesDuPro(pro: ProCandidat, besoin: string | null | undefined): string[] {
  const spec = specialiteDuBesoin(besoin)
  if (spec) return (pro.specialites ?? []).includes(spec) ? [] : [specLabel(spec)]
  const b = besoinPhoto(besoin)
  if (!b) return []
  const f = faitPar(pro)
  return (['photo', 'video', 'drone'] as const).filter(k => b[k] && !f[k]).map(k => QUOI[k])
}

/** Phrase pour l'e-mail du pro : pourquoi il reçoit la demande, ou ce qui manque à sa fiche */
export function pourquoiCePro(pro: ProCandidat, besoin: string | null | undefined): string | null {
  const spec = specialiteDuBesoin(besoin)
  if (spec) return (pro.specialites ?? []).includes(spec)
    ? `L’hôte cherche quelqu’un pour : ${specLabel(spec)}, et ta fiche l’indique dans tes spécialités.`
    : `L’hôte cherche quelqu’un pour : ${specLabel(spec)}. Ta fiche ne l’indique pas : dis-lui ce que tu peux faire.`
  const b = besoinPhoto(besoin)
  if (!b) return null
  const demande = liste((['photo', 'video', 'drone'] as const).filter(k => b[k]).map(k => QUOI[k]))
  const manque = manquesDuPro(pro, besoin)
  return manque.length
    ? `L’hôte demande ${demande}. Ta fiche n’indique pas ${liste(manque)} : dis-lui ce que tu peux faire.`
    : `L’hôte demande ${demande}, et ta fiche indique que tu le proposes.`
}

/** Libellé court pour le QG */
export function adequationLabel(a: Adequation): string {
  return a === 2 ? 'Fait ce qui est demandé' : a === 1 ? 'En partie' : 'Ne fait pas ce qui est demandé'
}

export const normCity = (s: string | null | undefined) =>
  (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\bst\b/g, 'saint').replace(/[^a-z0-9]+/g, ' ').trim()

/** Proximité d'un pro avec la ville de l'hôte : 0 = hors zone */
export function proximite(pro: ProCandidat, ville: string): number {
  const v = normCity(ville)
  if (!v) return 0
  const pv = normCity(pro.ville)
  if (pv === v) return 100
  if (pv.startsWith(`${v} `)) return 90
  if ((pro.villes_couvertes ?? []).some(c => normCity(c) === v)) return 80
  const slugHote = citySlugOf(ville)
  if (slugHote && slugHote === citySlugOf(pro.ville, pro.zone_couverte)) return 60
  if ((pro.villes_couvertes ?? []).some(c => slugHote && citySlugOf(c) === slugHote)) return 55
  const zone = ` ${normCity(pro.zone_couverte)} `
  if (zone.includes(` ${v} `)) return 50
  return 0
}

/**
 * Les pros à qui envoyer la demande : d'abord ceux qui font tout ce que l'hôte demande, puis ceux qui le font
 * en partie, jamais ceux qui ne le font pas (0) ; à adéquation égale les plus proches, puis les moins sollicités.
 */
export function choisirPros<T extends ProCandidat>(pros: T[], ville: string, exclude: Set<string>, n = PROS_PAR_VAGUE, besoin?: string | null, etablissement?: string | null): T[] {
  // À adéquation égale, d'abord les pros qui travaillent pour ce type d'hébergement (hôtels, conciergeries, gîtes)
  return pros
    .filter(p => !exclude.has(p.id))
    .map(p => ({ p, s: proximite(p, ville), f: convientAuBesoin(p, besoin), c: clienteleDuPro(p, etablissement) }))
    .filter(x => x.s > 0 && x.f > 0)
    .sort((a, b) => b.f - a.f || b.c - a.c || b.s - a.s || (a.p.contacts_count ?? 0) - (b.p.contacts_count ?? 0) || String(a.p.created_at ?? '').localeCompare(String(b.p.created_at ?? '')))
    .slice(0, n)
    .map(x => x.p)
}

// ── Offre des pros : qui reçoit quoi ─────────────────────────────────

export interface AbonnementPro {
  tier?: string | null
  /** Pro gratuit : date à laquelle sa demande offerte a été utilisée */
  demande_offerte_at?: string | null
  /** Calculé par la base (migration 205) ; absent = colonne pas encore là, fiche considérée complète */
  fiche_complete?: boolean | null
}

/**
 * - « complet » : payant (Fondateur ou Standard), reçoit les demandes en entier
 * - « offerte » : gratuit qui n'a pas encore utilisé sa demande offerte, la reçoit en entier
 * - « apercu » : gratuit qui l'a utilisée, reçoit un aperçu sans les coordonnées
 * - « aucun » : fiche incomplète, ne reçoit rien
 */
export type DroitDemande = 'complet' | 'offerte' | 'apercu' | 'aucun'
export function droitDuPro(p: AbonnementPro): DroitDemande {
  if (p.fiche_complete === false) return 'aucun'
  if (p.tier === 'gratuit') return p.demande_offerte_at ? 'apercu' : 'offerte'
  return 'complet'
}
/** Peut recevoir la demande en entier (payant, ou gratuit avec sa demande offerte) */
export const peutRepondre = (p: AbonnementPro) => { const d = droitDuPro(p); return d === 'complet' || d === 'offerte' }

/** Aperçu montré au pro gratuit : jamais le nom, l'e-mail, le téléphone, le message ni le budget */
export interface ApercuDemande { ville: string; besoin: string; type: string | null; logement: string | null; quand: string | null; date: string }
export function apercuDemande(d: Pick<DemandeInput, 'metier' | 'ville' | 'logement' | 'quand' | 'frequence' | 'etablissement'>, date: string): ApercuDemande {
  return {
    ville: d.ville,
    besoin: d.frequence ?? cap(LIBELLE[d.metier]),
    type: d.etablissement && d.etablissement !== 'lcd' ? typeHebergement(d.etablissement) || null : null,
    logement: d.logement ?? null,
    quand: d.quand ?? null,
    date,
  }
}

/** Le pro gratuit peut-il encore débloquer cet aperçu en payant ? (moins de 30 jours, demande pas fermée) */
export function deblocable(recuLe: string, demande: { status?: string | null; host_closed_at?: string | null } | null, now: Date): boolean {
  if ((now.getTime() - new Date(recuLe).getTime()) / 86_400_000 >= DEBLOCAGE_JOURS) return false
  return !demande || (demande.status !== 'close' && !demande.host_closed_at)
}

// ── Textes ──────────────────────────────────────────────────────────

const LIBELLE: Record<DemandeMetier, string> = { photographe: 'un photographe', menage: 'une équipe de ménage', depannage: 'un pro du dépannage' }
/** Qui fait la demande, selon le type d'hébergement */
export function demandeur(etablissement: string | null | undefined): string {
  return etablissement === 'hotel' ? 'un hôtel ou une résidence' : etablissement === 'conciergerie' ? 'une conciergerie' : etablissement === 'gite' ? 'un gîte ou une chambre d’hôtes' : 'un hôte'
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** Libellé du type d'hébergement pour les fiches et e-mails (vide pour un logement Airbnb ou une demande d'avant) */
export function typeHebergement(etablissement: string | null | undefined): string {
  return CLIENTELES.find(c => c.key === etablissement)?.demande ?? ''
}

/** Message rangé dans « Demandes reçues » du pro (avec les détails, sans redire le contact) */
export function messagePourPro(d: DemandeInput): string {
  return [
    `Demande envoyée depuis guidhote.fr : ${d.etablissement && d.etablissement !== 'lcd' ? demandeur(d.etablissement) : 'cet hôte'} cherche ${LIBELLE[d.metier]} à ${d.ville}, et tu fais partie des pros les plus proches.`,
    d.etablissement && `Type : ${typeHebergement(d.etablissement)}`,
    d.logement && `${d.etablissement === 'hotel' || d.etablissement === 'conciergerie' ? 'Taille' : 'Logement'} : ${d.logement}`,
    d.frequence && `Besoin : ${d.frequence}`,
    d.quand && `Quand : ${d.quand}`,
    d.budget && `Budget indiqué : ${d.budget}`,
    d.telephone && `Téléphone : ${d.telephone}`,
    d.message && `\n${d.message}`,
  ].filter(Boolean).join('\n')
}

/** Besoin présentable ailleurs (prospection, réseaux) : jamais le nom, l'e-mail, le téléphone ni le message libre */
export function anonymizedNeed(d: Pick<DemandeInput, 'metier' | 'ville' | 'logement' | 'quand' | 'frequence' | 'budget' | 'etablissement'>): string {
  const bits = [d.logement, d.frequence ? d.frequence.charAt(0).toLowerCase() + d.frequence.slice(1) : null, d.quand?.toLowerCase(), d.budget ? `budget ${d.budget}` : null].filter(Boolean)
  return `${cap(demandeur(d.etablissement))} cherche ${LIBELLE[d.metier]} à ${d.ville}${bits.length ? ` : ${bits.join(', ')}` : ''}.`
}

// ── Relances ────────────────────────────────────────────────────────

/** Un envoi de la demande à un pro (colonne `sent_to`) */
export interface EnvoiPro {
  id: string
  contact_id?: string | null
  round: number
  /** Reçue le (anciennes entrées sans date : la dernière vague) */
  at?: string
  /** Transmise à la main par Jason depuis le QG : jamais relayée automatiquement */
  manual?: boolean
  /** Déjà remplacée par un autre pro (relais de 48 h) */
  relaye_at?: string
  /** Ce pro l'avait prise, mais n'ira pas au bout (il l'a dit, ou l'hôte cherche encore) : ne compte plus comme prise en main */
  ecarte_at?: string
}

export interface DemandeEtat {
  status: 'envoyee' | 'elargie' | 'sans_pro' | 'close'
  created_at: string
  last_round_at: string | null
  sent_to: EnvoiPro[]
}

const recueLe = (s: EnvoiPro, d: Pick<DemandeEtat, 'created_at' | 'last_round_at'>) => s.at ?? d.last_round_at ?? d.created_at

/** Un des pros a changé le statut de la demande (« Je m'en occupe », répondue…) : plus aucun relais */
export function priseEnMain(d: Pick<DemandeEtat, 'sent_to'>, statuts: Map<string, string>): boolean {
  return d.sent_to.some(s => !s.ecarte_at && !!s.contact_id && (statuts.get(s.contact_id) ?? 'nouvelle') !== 'nouvelle')
}

/** Pros silencieux 48 h après avoir reçu la demande, à remplacer chacun par un autre (relais par pro) */
export function prosARelayer(d: DemandeEtat, statuts: Map<string, string>, now: Date): EnvoiPro[] {
  if (d.status !== 'envoyee' && d.status !== 'elargie') return []
  if (priseEnMain(d, statuts)) return []
  return d.sent_to.filter(s => !s.relaye_at && !s.manual && s.round < VAGUES_MAX
    && (now.getTime() - new Date(recueLe(s, d)).getTime()) / 3_600_000 >= RELANCE_APRES_H)
}

/** Date du prochain relais possible (suivi de l'hôte), null si aucun */
export function prochainRelais(d: DemandeEtat, statuts: Map<string, string>): string | null {
  if (d.status !== 'envoyee' && d.status !== 'elargie') return null
  if (priseEnMain(d, statuts)) return null
  const dates = d.sent_to.filter(s => !s.relaye_at && !s.manual && s.round < VAGUES_MAX)
    .map(s => new Date(recueLe(s, d)).getTime() + RELANCE_APRES_H * 3_600_000)
  return dates.length ? new Date(Math.min(...dates)).toISOString() : null
}

/**
 * Que faire d'une demande au passage du cron ?
 * - « elargir » : au moins un pro n'a pas touché à la demande 48 h après l'avoir reçue, et personne ne l'a prise en main
 * - « nouveaux_pros » : demande sans pro de moins de 30 jours, à proposer aux pros arrivés depuis
 * - « rien » sinon
 */
export function prochaineAction(d: DemandeEtat, statutsContacts: Map<string, string>, now: Date): 'elargir' | 'nouveaux_pros' | 'rien' {
  const ageJours = (now.getTime() - new Date(d.created_at).getTime()) / 86_400_000
  if (d.status === 'sans_pro') return ageJours <= NOUVEAUX_PROS_JOURS ? 'nouveaux_pros' : 'rien'
  return prosARelayer(d, statutsContacts, now).length ? 'elargir' : 'rien'
}
