// Pages Hôtes, Pros et Investisseurs de l'admin (27/12/2026, maquette validée
// par Jason) : qui voir en premier, pourquoi, et le message déjà préparé. Et,
// pour les hôtes, où chacun s'est arrêté. Pur et testé (a-voir.test.ts).
// Ne lit que des dates, des nombres et des statuts : jamais une demande ni un
// carnet clients. Rien ne part d'ici : Jason relit et envoie.
import { parisDayOf } from '@/lib/time/paris-day'

const JOUR = 86_400_000
/** « C'est réglé » : la personne quitte la liste pendant ce nombre de jours */
export const REGLE_JOURS = 14

export type Raison = 'bloque' | 'depart' | 'nouveau'
export interface AVoir {
  /** Identifiant de suivi : hote:<id>, inv:<id>, pro:<métier>:<id> */
  ref: string
  id: string
  raison: Raison
  etiquette: string
  texte: string
  objet: string
  message: string
}

const ORDRE: Raison[] = ['bloque', 'depart', 'nouveau']
const depuis = (iso: string | null | undefined, now: Date) => (iso && !Number.isNaN(Date.parse(iso)) ? Math.floor((now.getTime() - Date.parse(iso)) / JOUR) : null)
const ilya = (n: number) => (n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : `il y a ${n} jours`)
export const dateCourte = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).replace(/^1 /, '1er ')

/** Bonjour + prénom, seulement si le nom ressemble à un prénom suivi d'un nom */
export function bonjour(nom: string | null | undefined): string {
  const mots = (nom ?? '').trim().split(/\s+/)
  return mots.length > 1 && /^\p{L}[\p{L}'’-]+$/u.test(mots[0]) ? `Bonjour ${mots[0][0].toUpperCase()}${mots[0].slice(1)},` : 'Bonjour,'
}
const lettre = (nom: string | null | undefined, corps: string) => `${bonjour(nom)}\n\n${corps}\n\nBonne journée,`

export function estRegle(ref: string, regles: Record<string, string>, now: Date): boolean {
  const j = depuis(regles[ref], now)
  return j !== null && j < REGLE_JOURS
}
export function trierAVoir(list: Array<AVoir | null>, regles: Record<string, string>, now: Date): AVoir[] {
  return list.filter((x): x is AVoir => !!x && !estRegle(x.ref, regles, now))
    .sort((a, b) => ORDRE.indexOf(a.raison) - ORDRE.indexOf(b.raison))
}

// ── Hôtes ─────────────────────────────────────────────────────────────────

export type GroupeHote = 'utilise' | 'une_fois' | 'revenu' | 'arrete' | 'jamais'
export const GROUPES_HOTE: Array<{ key: GroupeHote; label: string }> = [
  { key: 'utilise', label: 'Utilisent l’app' },
  { key: 'une_fois', label: 'Venus un seul jour' },
  { key: 'revenu', label: 'Revenus, sans logement' },
  { key: 'arrete', label: 'Arrêtés ensuite' },
  { key: 'jamais', label: 'Jamais connectés' },
]

export interface HoteFaits {
  id: string
  nom: string | null
  creeLe: string
  vuLe: string | null
  /** undefined : lecture des logements en erreur, on ne tranche pas */
  logement: boolean | undefined
  standard: boolean
  statutStripe: string | null
  finLe: string | null
  blocage: { step: string; message: string } | null
}

/** Objet des relances aux hôtes, aux pros et aux investisseurs : « Guidhôte - Relier ton calendrier » (Jason, 28/12/2026), pour qu'ils voient tout de suite qui écrit. */
export const OBJET_GUIDHOTE = 'Guidhôte - '
export const objetGuidhote = (sujet: string) => `${OBJET_GUIDHOTE}${sujet}`

/** Où l'hôte s'est arrêté. null quand ses logements n'ont pas pu être lus. */
export function groupeHote(h: Pick<HoteFaits, 'creeLe' | 'vuLe' | 'logement'>, now: Date): GroupeHote | null {
  if (h.logement === undefined) return null
  const vu = depuis(h.vuLe, now)
  if (h.logement) return vu !== null && vu <= 30 ? 'utilise' : 'arrete'
  if (vu === null || !h.vuLe) return 'jamais'
  return parisDayOf(new Date(h.vuLe)) <= parisDayOf(new Date(h.creeLe)) ? 'une_fois' : 'revenu'
}

const IMPAYE = ['past_due', 'unpaid']

export function aVoirHote(h: HoteFaits, now: Date): AVoir | null {
  const base = { ref: `hote:${h.id}`, id: h.id }
  const cree = depuis(h.creeLe, now) ?? 0
  const vu = depuis(h.vuLe, now)
  if (IMPAYE.includes(h.statutStripe ?? '')) return {
    ...base, raison: 'bloque', etiquette: 'Bloqué', texte: 'Son dernier paiement n’est pas passé',
    objet: objetGuidhote('Ton paiement n’est pas passé'),
    message: lettre(h.nom, 'Ton dernier paiement Guidhôte n’est pas passé. Tu peux changer de carte depuis Mon compte, dans l’app.\n\nSi quelque chose coince, réponds-moi ici et je regarde avec toi.'),
  }
  if (h.finLe) return {
    ...base, raison: 'depart', etiquette: 'Va partir', texte: `Son abonnement s’arrête le ${dateCourte(h.finLe)}`,
    objet: objetGuidhote('Ton abonnement'),
    message: lettre(h.nom, `J’ai vu que ton abonnement s’arrête le ${dateCourte(h.finLe)}. Qu’est-ce qui t’a manqué ? Une réponse en une ligne m’aide à améliorer l’app.`),
  }
  if (h.blocage && h.blocage.step === 'calendrier' && /échoue/.test(h.blocage.message)) return {
    ...base, raison: 'bloque', etiquette: 'Bloqué', texte: 'Un de ses calendriers ne se met plus à jour',
    objet: objetGuidhote('Ton calendrier ne se met plus à jour'),
    message: lettre(h.nom, 'Un de tes calendriers ne se met plus à jour dans Guidhôte. Le plus souvent, le lien a changé sur la plateforme : il suffit de le copier de nouveau et de le remplacer dans l’app.\n\nSi tu veux, réponds-moi ici et on le fait ensemble.'),
  }
  if (h.standard && (vu === null || vu > 21)) return {
    ...base, raison: 'depart', etiquette: 'Peut partir', texte: vu === null ? 'Paie un abonnement, jamais venu dans l’app' : `Paie un abonnement, plus vu depuis ${vu} jours`,
    objet: objetGuidhote('Est-ce que tout va bien ?'),
    message: lettre(h.nom, 'Tu as un abonnement Guidhôte et je n’ai pas vu de visite de ta part depuis un moment. Est-ce qu’il te manque quelque chose, ou est-ce que je peux t’aider à mettre en place un point précis ?'),
  }
  if (h.logement === false && cree >= 2 && cree <= 30) return {
    ...base, raison: 'nouveau', etiquette: 'Nouveau', texte: `Inscription ${ilya(cree)}, pas encore de logement`,
    objet: objetGuidhote('Tes premiers pas'),
    message: lettre(h.nom, 'Merci d’avoir créé ton compte Guidhôte. Pour que l’app te serve vraiment, la première étape est d’ajouter ton logement, dans Mes logements.\n\nEst-ce que quelque chose t’a arrêté ? Réponds-moi ici, je lis tout.'),
  }
  if (h.logement && h.blocage?.step === 'calendrier' && vu !== null && vu <= 30) return {
    ...base, raison: 'bloque', etiquette: 'Bloqué', texte: 'Un logement, mais aucun calendrier relié',
    objet: objetGuidhote('Relier ton calendrier'),
    message: lettre(h.nom, 'Ton logement est bien dans Guidhôte. Il reste à relier ton calendrier Airbnb ou Booking pour que tes réservations arrivent toutes seules.\n\nSi tu ne trouves pas le lien à copier, réponds-moi ici et je t’explique.'),
  }
  return null
}

/** Message proposé pour tout un groupe, une personne à la fois */
export function messageGroupe(g: GroupeHote, nom: string | null): { phrase: string; objet: string; message: string } | null {
  const question = 'Qu’est-ce qui t’a arrêté ? Une réponse en une ligne me suffit, et elle m’aide à améliorer l’app.'
  if (g === 'une_fois') return { phrase: 'Venus le jour de l’inscription, sans ajouter de logement. Le mieux est de leur demander pourquoi.', objet: objetGuidhote('Une petite question'), message: lettre(nom, `Tu as créé ton compte Guidhôte et tu n’as pas encore ajouté de logement. ${question}`) }
  if (g === 'revenu') return { phrase: 'Ils sont revenus, mais n’ont pas ajouté de logement. L’envie est là, quelque chose coince.', objet: objetGuidhote('Une petite question'), message: lettre(nom, `Je vois plusieurs visites de ta part sur Guidhôte, mais pas encore de logement. ${question}`) }
  if (g === 'arrete') return { phrase: 'Ils avaient ajouté un logement, puis plus de visite depuis 30 jours.', objet: objetGuidhote('Ton logement'), message: lettre(nom, `Ton logement est toujours dans Guidhôte, mais je n’ai pas vu de visite de ta part depuis un moment. ${question}`) }
  if (g === 'jamais') return { phrase: 'Compte créé, jamais ouvert. Souvent un e-mail de confirmation passé en indésirable.', objet: objetGuidhote('Ton compte t’attend'), message: lettre(nom, 'Ton compte Guidhôte est créé, mais il n’a jamais été ouvert. As-tu eu un souci pour te connecter ? Réponds-moi ici et je regarde.') }
  return null
}

// ── Pros ──────────────────────────────────────────────────────────────────

export interface ProFaits {
  id: string
  kind: string
  nom: string
  prenomNom: string | null
  etat: string
  creeLe: string
  vuLe: string | null
  paye: boolean
  statutStripe: string | null
  finLe: string | null
  manques: string[]
  /** Dates des demandes pas encore ouvertes */
  attente: string[]
  demandes: number | null
}

const ESPACE: Record<string, string> = { photographer: 'photographe', cleaner: 'menage', depannage: 'depannage' }

export function aVoirPro(p: ProFaits, now: Date): AVoir | null {
  const base = { ref: `pro:${p.kind}:${p.id}`, id: p.id }
  const cree = depuis(p.creeLe, now) ?? 0
  // Seulement les demandes sans réponse, de 2 à 30 jours : au-delà, l'hôte a
  // trouvé ailleurs et relancer le pro l'enverrait chercher pour rien (28/12/2026)
  const attente = p.attente.map(d => ({ d, age: depuis(d, now) })).filter((x): x is { d: string; age: number } => x.age !== null && x.age <= 30).sort((a, b) => a.age - b.age)
  const nb = attente.length
  if (p.etat === 'pending_payment' || p.etat === 'cancelled' || p.etat === 'hidden') return null
  if (IMPAYE.includes(p.statutStripe ?? '')) return {
    ...base, raison: 'bloque', etiquette: 'Bloqué', texte: 'Son dernier paiement n’est pas passé',
    objet: objetGuidhote('Ton paiement n’est pas passé'),
    message: lettre(p.prenomNom, 'Le dernier paiement de ta fiche Guidhôte n’est pas passé. Tu peux changer de carte depuis ton espace, pour que ta fiche reste en ligne.\n\nSi quelque chose coince, réponds-moi ici.'),
  }
  if (nb > 0 && attente[nb - 1].age >= 2) return {
    ...base, raison: 'bloque', etiquette: 'Bloqué',
    texte: `${nb} demande${nb > 1 ? 's' : ''} pas encore ouverte${nb > 1 ? 's' : ''}, la plus ancienne ${ilya(attente[nb - 1].age)}`,
    objet: objetGuidhote(nb > 1 ? 'Des hôtes attendent ta réponse' : 'Un hôte attend ta réponse'),
    message: lettre(p.prenomNom, `${nb > 1 ? `${nb} demandes d’hôtes t’attendent` : `Une demande d’hôte du ${dateCourte(attente[0].d)} t’attend`} dans ton espace Guidhôte. Tu peux ${nb > 1 ? 'les' : 'la'} lire ici :\nhttps://app.guidhote.fr/dashboard/ma-fiche-${ESPACE[p.kind] ?? 'menage'}/demandes\n\nUne réponse rapide fait souvent la différence.\n\nSi tu n’arrives pas à y accéder, réponds-moi ici.`),
  }
  if (p.etat === 'incomplete') return {
    ...base, raison: 'bloque', etiquette: 'Incomplète', texte: p.manques.length > 2 ? `Pas encore dans l’annuaire, il manque ${p.manques.length} éléments` : p.manques.length ? `Pas encore dans l’annuaire, il manque ${p.manques.join(' et ').replace(/\bton\b/g, 'son').replace(/\bta\b/g, 'sa')}` : 'Fiche pas encore dans l’annuaire',
    objet: objetGuidhote('Ta fiche est presque prête'),
    message: lettre(p.prenomNom, `Ta fiche n’est pas encore dans l’annuaire${p.manques.length ? ` : il manque ${p.manques.join(', ')}` : ''}. Tu peux compléter ça depuis ton espace, rubrique Ma fiche.\n\nSi tu veux un coup de main, réponds-moi ici.`),
  }
  if (p.finLe) return {
    ...base, raison: 'depart', etiquette: 'Va partir', texte: `Son abonnement s’arrête le ${dateCourte(p.finLe)}`,
    objet: objetGuidhote('Ta fiche'),
    message: lettre(p.prenomNom, `J’ai vu que ton abonnement s’arrête le ${dateCourte(p.finLe)}. Qu’est-ce qui t’a manqué ? Une réponse en une ligne m’aide à améliorer l’annuaire.`),
  }
  if (p.paye && p.demandes === 0 && cree >= 45) return {
    ...base, raison: 'depart', etiquette: 'Peut partir', texte: `Paie depuis ${Math.round(cree / 30)} mois, aucune demande reçue`,
    objet: objetGuidhote('Ta fiche'),
    message: lettre(p.prenomNom, 'Ta fiche est en ligne, mais elle n’a pas encore reçu de demande. J’aimerais regarder avec toi ce qu’on peut améliorer : tes photos, ta présentation ou les villes que tu couvres.\n\nQuand es-tu disponible pour en parler ?'),
  }
  return null
}

// ── Investisseurs ─────────────────────────────────────────────────────────

export function aVoirInvestisseur(r: { id: string; nom: string | null; creeLe: string; vuLe: string | null; projets: number; dernierProjet: string | null }, now: Date): AVoir | null {
  const base = { ref: `inv:${r.id}`, id: r.id }
  const cree = depuis(r.creeLe, now) ?? 0
  const vu = depuis(r.vuLe, now)
  if (r.projets > 0 && vu !== null && vu >= 14) return {
    ...base, raison: 'depart', etiquette: 'Projet en pause', texte: `${r.dernierProjet ?? 'Un bien'} estimé, plus vu depuis ${vu} jours`,
    objet: objetGuidhote('Ton projet d’achat'),
    message: lettre(r.nom, 'Tu as estimé un bien sur Guidhôte. Où en es-tu de ton projet ? Si une question te bloque, réponds-moi ici et je regarde avec toi.'),
  }
  if (r.projets === 0 && cree >= 2 && cree <= 30) return {
    ...base, raison: 'nouveau', etiquette: 'Nouveau', texte: `Inscription ${ilya(cree)}, aucun bien estimé`,
    objet: objetGuidhote('Tes premiers pas'),
    message: lettre(r.nom, 'Merci d’avoir créé ton compte Guidhôte. Pour commencer, tu peux estimer un bien dans Mon achat : son prix, ses charges et ce qu’il peut rapporter.\n\nSi tu cherches quelque chose de précis, réponds-moi ici.'),
  }
  return null
}
