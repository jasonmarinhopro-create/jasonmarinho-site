// « À faire » : la même liste pour la cloche, la page Notifications et l'accueil
// (28/12/2026, maquette v2 validée par Jason). Une chose à faire est un état
// calculé : elle disparaît quand elle est faite, pas quand elle est lue.
// Calcul pur, testé dans afaire.test.ts ; lectures dans afaire-load.ts.
import type { ContractTodos } from '@/lib/contracts/todo'

export type TodoKind = 'panne' | 'calendrier' | 'message' | 'menage' | 'contrat' | 'declaration' | 'caution' | 'loyer' | 'stripe'
  | 'demande' | 'devis' | 'planning' | 'demande_hote' | 'question' | 'mails' | 'qg'
/** Ce que fait le serveur (POST /api/notifications/agir) */
export type EnvoiType = 'message' | 'copie' | 'contrat' | 'paiement' | 'caution' | 'devis' | 'demande'

export interface Dest {
  id: string
  nom: string
  detail: string
  /** false : pas d'e-mail connu, le texte se copie */
  mail: boolean
  /** Texte prêt (messages aux voyageurs seulement) */
  texte: string | null
  /** Il manque une info (code, adresse…) : à compléter avant */
  manque?: boolean
}

export interface Todo {
  key: string
  kind: TodoKind
  titre: string
  sous: string
  /** Logement, affiché seulement quand il y en a plusieurs */
  lieu: string | null
  bouton: string
  /** envoi : part au toucher ; groupe : liste à relire ; copie ; argent : confirmation ; ouvrir : une page */
  mode: 'envoi' | 'groupe' | 'copie' | 'argent' | 'ouvrir'
  envoi: EnvoiType | null
  dests: Dest[]
  href: string
  niveau: 'panne' | 'bientot' | 'normal'
  /** Titre de la carte verte : avant, mot en jaune, après */
  hero: [string, string, string]
  phrase: string
  /** Lu avant l'envoi */
  apercu: string | null
  montant: string | null
  /** Colle le message dans… */
  plateforme: string | null
  poids: number
}

const pl = (n: number) => (n > 1 ? 's' : '')
export const eur = (n: number) => `${Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, ' ')} €`
/** « de Paul », « d'Inès » */
export const de = (nom: string) => (/^[aeiouyàâäéèêëîïôöùûüh]/i.test(nom) ? `d’${nom}` : `de ${nom}`)
const heure = (v: string | null | undefined) => { const m = v?.match(/^(\d{1,2})[:hH](\d{2})/); return m ? `${Number(m[1])} h${m[2] === '00' ? '' : ` ${m[2]}`}` : null }
const ecart = (a: string, b: string) => Math.round((Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86_400_000)

/** « aujourd'hui », « demain », « hier », « dimanche 3 janvier » */
export function quand(iso: string, today: string): string {
  const d = ecart(iso, today)
  if (d === 0) return 'aujourd’hui'
  if (d === 1) return 'demain'
  if (d === -1) return 'hier'
  return `${d > 0 && d < 7 ? '' : 'le '}${new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { ...(d > 0 && d < 7 ? { weekday: 'long' } : {}), day: 'numeric', month: 'long', timeZone: 'UTC' })}`.replace(/\b1 (?=[a-zé])/, '1er ')
}

const vide: Pick<Todo, 'envoi' | 'dests' | 'apercu' | 'montant' | 'plateforme'> = { envoi: null, dests: [], apercu: null, montant: null, plateforme: null }
const trier = (l: Todo[]) => [...l].sort((a, b) => a.poids - b.poids)

// ─── Hôte ────────────────────────────────────────────────────────────

export interface MessagePret {
  /** `${clé du séjour}|${moment}` */
  id: string
  moment: string
  titreMoment: string
  prenom: string | null
  lieu: string
  arrivee: string
  depart: string
  heureArrivee: string | null
  cote: 'arrivee' | 'depart'
  mail: boolean
  plateforme: string | null
  texte: string
  trous: string[]
  /** Arrivée dans 2 ou 3 jours : jour d'envoi conseillé, le message est à relire, pas à envoyer d'ici */
  prevu?: string
}

export interface ContratAFaire {
  id: string
  statut: string
  date_arrivee: string | null
  date_depart: string | null
  locataire_prenom: string | null
  locataire_nom: string | null
  locataire_email: string | null
  logement_nom: string | null
  montant_caution: number | null
  montant_loyer: number | null
  created_at: string | null
}

export interface DonneesHote {
  today: string
  messages: MessagePret[]
  contrats: ContractTodos<ContratAFaire>
  /** Relances faites depuis la cloche : « contrat:<id> » → date AAAA-MM-JJ */
  relances: Map<string, string>
  declarations: Array<{ id: string; voyageur_nom: string; logement_nom: string | null; deadline_at: string }>
  calendriers: Array<{ id: string; nom: string; logement: string | null; logementId: string | null; depuis: string | null }>
  menages: Array<{ id: string; date: string; heure: string; logement: string; sansPersonne: boolean; fait: boolean }>
  stripeAFinir: number
}

const MESSAGES: Record<string, { un: string; des: string }> = {
  'avant-arrivee': { un: 'Petit mot avant l’arrivée', des: 'petits mots avant l’arrivée' },
  'veille-arrivee': { un: 'Message d’arrivée', des: 'messages d’arrivée' },
  arrivee: { un: 'Message « Tout va bien ? »', des: 'messages « Tout va bien ? »' },
  'veille-depart': { un: 'Consignes de départ', des: 'consignes de départ' },
  avis: { un: 'Remerciement', des: 'remerciements' },
}

const moment = (m: MessagePret, today: string) => {
  const h = m.cote === 'arrivee' ? heure(m.heureArrivee) : null
  const d = m.cote === 'arrivee' ? m.arrivee : m.depart
  return `${m.cote === 'arrivee' ? 'Arrivée' : 'Départ'} ${quand(d, today)}${h && d >= today ? ` à ${h}` : ''}`
}

function todoPrevu(m: MessagePret, today: string): Todo {
  const nom = m.prenom ?? 'ton voyageur'
  return {
    ...vide, key: `message-prevu:${m.id}`, kind: 'message', titre: `Message d’arrivée pour ${nom}`, sous: `Pas encore envoyé, arrivée ${quand(m.arrivee, today)}`,
    lieu: m.lieu, bouton: 'Voir', mode: 'ouvrir', href: '/dashboard/gabarits', niveau: 'bientot', poids: 18, hero: [`${m.prenom ?? 'Ton voyageur'} arrive `, quand(m.arrivee, today), ''],
    phrase: `Son message d’arrivée n’est pas encore envoyé. Il part d’habitude la veille, ${quand(m.prevu!, today)} : relis-le si tu l’envoies plus tôt.`,
  }
}

function todosMessages(tous: MessagePret[], today: string): Todo[] {
  const messages = tous.filter(m => !m.prevu)
  const parMoment = new Map<string, MessagePret[]>()
  for (const m of messages) parMoment.set(m.moment, [...(parMoment.get(m.moment) ?? []), m])
  return [...tous.filter(m => m.prevu).map(m => todoPrevu(m, today)), ...[...parMoment.values()].map((l): Todo => {
    const m = l[0]
    const mots = MESSAGES[m.moment] ?? { un: m.titreMoment, des: `messages « ${m.titreMoment} »` }
    const proche = l.some(x => (x.cote === 'arrivee' ? x.arrivee : x.depart) <= addDay(today))
    const poids = l.some(x => x.cote === 'arrivee' && x.arrivee <= addDay(today)) ? 10 : 45
    const dest = (x: MessagePret): Dest => ({ id: x.id, nom: x.prenom ?? 'Ton voyageur', detail: x.lieu, mail: x.mail, texte: x.trous.length ? null : x.texte, manque: x.trous.length > 0 })
    const base = { ...vide, kind: 'message' as const, key: `message:${l.map(x => x.id).join(',')}`, href: '/dashboard/gabarits', niveau: proche ? 'bientot' as const : 'normal' as const, poids }
    if (l.length === 1) {
      const nom = m.prenom ?? 'ton voyageur'
      const d = m.cote === 'arrivee' ? m.arrivee : m.depart
      const hero: Todo['hero'] = m.cote === 'arrivee'
        ? [`${m.prenom ?? 'Ton voyageur'} arrive `, quand(d, today), '']
        : [`Un mot pour `, nom, '']
      const commun = { ...base, titre: `${mots.un} pour ${nom}`, sous: moment(m, today), lieu: m.lieu, hero, dests: [dest(m)] }
      if (m.trous.length) {
        const manque = m.trous.slice(0, 2).map(t => t.slice(1, -1).toLowerCase()).join(', ')
        return { ...commun, bouton: 'Compléter', mode: 'ouvrir', phrase: `Le message est presque prêt. Il manque : ${manque}.`, sous: `${moment(m, today)}, il manque une info` }
      }
      return {
        ...commun, bouton: m.mail ? 'Envoyer' : 'Copier', mode: m.mail ? 'envoi' : 'copie', envoi: m.mail ? 'message' : 'copie',
        apercu: m.texte, plateforme: m.plateforme,
        phrase: `${mots.un} : c’est prêt, déjà rempli avec les infos du logement.${m.mail ? '' : ` Copie-le et colle-le dans ${m.plateforme ?? 'ta messagerie'}.`}`,
      }
    }
    const lieux = new Set(l.map(x => x.lieu)).size
    const jours = new Set(l.map(x => (x.cote === 'arrivee' ? x.arrivee : x.depart)))
    return {
      ...base, titre: `${l.length} ${mots.des}`,
      sous: jours.size === 1 ? `${m.cote === 'arrivee' ? 'Arrivées' : 'Départs'} ${quand([...jours][0], today)}` : l.map(x => x.prenom ?? x.lieu).slice(0, 3).join(', '),
      lieu: lieux > 1 ? `${lieux} logements` : m.lieu,
      bouton: l.some(x => x.mail && !x.trous.length) ? 'Envoyer' : 'Voir', mode: 'groupe', envoi: 'message', dests: l.map(dest),
      hero: [`${l.length} messages à `, 'envoyer', ''], phrase: `${mots.des.charAt(0).toUpperCase()}${mots.des.slice(1)} : tout est prêt, il reste à relire et envoyer.`,
    }
  })]
}

const addDay = (iso: string, n = 1) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }

/** Relancé il y a peu : on laisse au voyageur le temps de répondre (1 jour si l'arrivée est proche, 3 sinon) */
function relanceRecente(relances: Map<string, string>, cle: string, arrivee: string | null, today: string): boolean {
  const le = relances.get(cle)
  if (!le) return false
  const delai = arrivee && ecart(arrivee, today) <= 3 ? 1 : 3
  return ecart(today, le) < delai
}

const limite = (iso: string, today: string) => (iso < today ? 'Date limite dépassée' : iso === today ? 'Dernier jour' : ecart(iso, today) === 1 ? 'Demain au plus tard' : `Avant ${quand(iso, today)}`)

export function todosHote(d: DonneesHote): Todo[] {
  const { today, contrats: c } = d
  const out: Todo[] = []
  const nom = (x: ContratAFaire) => x.locataire_prenom?.trim() || x.locataire_nom?.trim() || 'ton voyageur'
  const Nom = (x: ContratAFaire) => { const n = nom(x); return n.charAt(0).toUpperCase() + n.slice(1) }
  const lieux = (l: Array<{ logement_nom: string | null }>) => { const n = new Set(l.map(x => x.logement_nom ?? '')).size; return n > 1 ? `${n} logements` : l[0]?.logement_nom ?? null }

  for (const f of d.calendriers) {
    const ou = f.logement ?? f.nom
    out.push({
      ...vide, key: `calendrier:${f.id}`, kind: 'calendrier', titre: 'Un calendrier ne se met plus à jour',
      sous: f.depuis ? `${f.nom}, plus rien reçu depuis ${quand(f.depuis, today)}` : f.nom,
      lieu: f.logement, bouton: 'Réparer', mode: 'ouvrir', href: f.logementId ? `/dashboard/logements/${f.logementId}` : '/dashboard/logements',
      niveau: 'panne', hero: ['Un calendrier est ', 'en panne', ''], poids: 0,
      phrase: `${ou} ne reçoit plus les réservations de ${f.nom}. Risque de double réservation : recopie le lien du calendrier sur la fiche du logement.`,
    })
  }

  out.push(...todosMessages(d.messages, today))

  // Contrats : arrivée proche, et pas un contrat envoyé le jour même
  const signer = c.aSigner.filter(x => {
    const j = x.date_arrivee ? ecart(x.date_arrivee, today) : null
    if (j !== null && j > 14) return false
    if ((x.created_at ?? '').slice(0, 10) >= today && !(j !== null && j <= 2)) return false
    return !relanceRecente(d.relances, `contrat:${x.id}`, x.date_arrivee, today)
  })
  const payer = [...c.loyerEnAttente, ...c.cautionExpiree.filter(x => !c.loyerEnAttente.some(y => y.id === x.id))]
    .filter(x => !relanceRecente(d.relances, `paiement:${x.id}`, x.date_arrivee, today))
  const relances = (l: ContratAFaire[], quoi: 'contrat' | 'loyer') => {
    if (!l.length) return
    const type = quoi === 'contrat' ? 'contrat' as const : 'paiement' as const
    const bientot = l.some(x => x.date_arrivee && ecart(x.date_arrivee, today) <= 7)
    const base = { ...vide, kind: quoi, key: `${quoi}:${l.map(x => x.id).join(',')}`, href: '/dashboard/contrats', lieu: lieux(l), niveau: bientot && quoi === 'contrat' ? 'bientot' as const : 'normal' as const, poids: quoi === 'contrat' ? (bientot ? 20 : 48) : 50 }
    const dests = l.map((x): Dest => ({ id: x.id, nom: Nom(x), detail: x.logement_nom ?? '', mail: !!x.locataire_email, texte: null }))
    if (l.length === 1) {
      const x = l[0], expiree = c.cautionExpiree.includes(x)
      const arrive = x.date_arrivee ? `Arrivée ${quand(x.date_arrivee, today)}` : 'Contrat envoyé'
      const mail = !!x.locataire_email
      out.push({
        ...base, dests, envoi: mail ? type : null, mode: mail ? 'envoi' : 'ouvrir', bouton: mail ? 'Relancer' : 'Ouvrir', sous: arrive,
        titre: quoi === 'contrat' ? `${Nom(x)} n’a pas signé son contrat` : expiree ? `Caution ${de(nom(x))} à refaire` : `Loyer ${de(nom(x))} en attente`,
        hero: quoi === 'contrat' ? [`${Nom(x)} n’a pas `, 'signé', ''] : expiree ? ['Une caution à ', 'refaire', ''] : ['Un loyer ', 'en attente', ''],
        phrase: quoi === 'contrat' ? `${arrive}. ${mail ? 'La relance contient son lien de signature.' : 'Son e-mail n’est pas connu : copie le lien depuis le contrat.'}`
          : expiree ? 'Le blocage sur sa carte est tombé. Renvoie-lui le lien de caution.'
          : `${arrive}${x.montant_loyer ? `, ${eur(Number(x.montant_loyer))}` : ''}. ${mail ? 'La relance contient son lien de paiement.' : 'Son e-mail n’est pas connu : copie le lien depuis le contrat.'}`,
        apercu: !mail ? null : quoi === 'contrat'
          ? 'L’e-mail habituel de Guidhôte, à ton nom, avec les dates, le logement et le bouton pour lire et signer le contrat.'
          : 'L’e-mail habituel de Guidhôte, à ton nom, avec le logement, le montant et le bouton pour payer.',
      })
      return
    }
    out.push({
      ...base, dests, envoi: type, mode: 'groupe', bouton: 'Relancer',
      titre: quoi === 'contrat' ? `${l.length} contrats pas signés` : `${l.length} paiements en attente`, sous: l.map(Nom).slice(0, 3).join(', ') + (l.length > 3 ? ` et ${l.length - 3} autre${pl(l.length - 3)}` : ''),
      hero: [`${l.length} ${quoi === 'contrat' ? 'contrats' : 'paiements'} à `, 'relancer', ''],
      phrase: quoi === 'contrat' ? 'Chaque relance contient le lien de signature.' : 'Chaque relance contient le lien de paiement.',
    })
  }
  relances(signer, 'contrat')
  relances(payer, 'loyer')

  for (const x of c.cautionALiberer) {
    const montant = x.montant_caution ? eur(Number(x.montant_caution)) : null
    const parti = !!x.date_depart && x.date_depart <= today
    out.push({
      ...vide, key: `caution:${x.id}`, kind: 'caution', titre: `Caution ${de(nom(x))} à libérer`,
      sous: [montant, x.date_depart ? `départ ${quand(x.date_depart, today)}` : null].filter(Boolean).join(', '), lieu: x.logement_nom,
      bouton: 'Libérer', mode: 'argent', envoi: 'caution', montant, href: '/dashboard/contrats', niveau: 'normal', poids: 40,
      dests: [{ id: x.id, nom: Nom(x), detail: x.logement_nom ?? '', mail: !!x.locataire_email, texte: null }],
      hero: [`Caution ${de(nom(x))} à `, 'libérer', ''],
      phrase: parti ? `Départ ${quand(x.date_depart!, today)}. ${montant ?? 'La somme'}${montant ? ' sont encore bloqués' : ' est encore bloquée'} sur sa carte.`
        : 'La carte ne reste bloquée qu’environ 7 jours : décide avant qu’elle se débloque toute seule.',
    })
  }

  if (d.declarations.length) {
    const l = d.declarations
    out.push({
      ...vide, key: 'declarations', kind: 'declaration', titre: l.length > 1 ? `${l.length} déclarations voyageur à faire` : `Déclaration ${de(l[0].voyageur_nom)} à faire`,
      sous: limite(l[0].deadline_at.slice(0, 10), today), lieu: lieux(l), bouton: 'Remplir', mode: 'ouvrir',
      href: '/dashboard/voyageurs/declarations', niveau: 'bientot', poids: 30, hero: ['Une déclaration à ', 'remplir', ''],
      phrase: 'La fiche est déjà préparée avec les infos du voyageur.',
    })
  }

  // Ménages : sans personne d'abord (demain), puis ceux du jour à confirmer
  const seuls = d.menages.filter(m => m.sansPersonne && !m.fait)
  if (seuls.length) {
    const m = seuls[0]
    out.push({
      ...vide, key: `menage-seul:${seuls.map(x => x.id).join(',')}`, kind: 'menage', titre: seuls.length > 1 ? `${seuls.length} ménages sans personne demain` : 'Ménage sans personne demain',
      sous: seuls.length > 1 ? seuls.map(x => x.logement).slice(0, 2).join(', ') : `À ${heure(m.heure) ?? m.heure}`, lieu: seuls.length > 1 ? `${seuls.length} logements` : m.logement,
      bouton: 'Confier', mode: 'ouvrir', href: '/dashboard/calendrier/menage', niveau: 'bientot', poids: 15, hero: ['Un ménage sans ', 'personne', ''],
      phrase: `${m.logement} : départ demain, et aucune équipe n’est prévue.`,
    })
  }
  const jour = d.menages.filter(m => m.date === today && !m.fait)
  if (jour.length) {
    const m = jour[0]
    out.push({
      ...vide, key: `menage:${jour.map(x => x.id).join(',')}`, kind: 'menage', titre: jour.length > 1 ? `${jour.length} ménages aujourd’hui` : 'Un ménage aujourd’hui',
      sous: jour.length > 1 ? jour.map(x => x.logement).slice(0, 2).join(', ') : `À ${heure(m.heure) ?? m.heure}`, lieu: jour.length > 1 ? `${jour.length} logements` : m.logement,
      bouton: 'Voir', mode: 'ouvrir', href: '/dashboard/calendrier/menage', niveau: 'normal', poids: 35, hero: [`${jour.length > 1 ? `${jour.length} ménages` : 'Un ménage'} `, 'aujourd’hui', ''],
      phrase: 'Note-le comme fait quand c’est terminé.',
    })
  }

  if (d.stripeAFinir > 0) {
    out.push({
      ...vide, key: 'stripe', kind: 'stripe', titre: 'Paiement en ligne à terminer', sous: `${d.stripeAFinir} contrat${pl(d.stripeAFinir)} l’attend${d.stripeAFinir > 1 ? 'ent' : ''}`, lieu: null,
      bouton: 'Terminer', mode: 'ouvrir', href: '/dashboard/profil#stripe', niveau: 'normal', poids: 60, hero: ['Ton compte Stripe est ', 'presque prêt', ''],
      phrase: 'Tant qu’il n’est pas terminé, les loyers et les cautions ne peuvent pas être encaissés en ligne.',
    })
  }
  return trier(out)
}

// ─── Pro ─────────────────────────────────────────────────────────────

export interface DonneesPro {
  today: string
  now: Date
  /** /dashboard/ma-fiche-… */
  espace: string
  demandes: Array<{ id: string; nom: string | null; created_at: string; verrouillee: boolean }>
  devis: Array<{ id: string; ref: string; titre: string | null; client: string | null; mail: boolean; total: number; envoye: string }>
  menages: Array<{ date: string; start: string; done: boolean }>
}

export const DEVIS_JOURS = 5

function ilYA(iso: string, now: Date): string {
  const min = Math.max(1, Math.round((now.getTime() - Date.parse(iso)) / 60_000))
  if (min < 60) return `il y a ${min} min`
  if (min < 1440) return `il y a ${Math.floor(min / 60)} h`
  const j = Math.floor(min / 1440)
  return `il y a ${j} jour${pl(j)}`
}

export function todosPro(d: DonneesPro): Todo[] {
  const out: Todo[] = []
  for (const x of d.demandes) {
    out.push({
      ...vide, key: `demande:${x.id}`, kind: 'demande', titre: x.verrouillee || !x.nom ? 'Un hôte cherche un pro' : `${x.nom} attend ta réponse`, sous: `Demande reçue ${ilYA(x.created_at, d.now)}`, lieu: null,
      bouton: x.verrouillee ? 'Voir' : 'Répondre', mode: 'ouvrir', href: `${d.espace}/demandes`, niveau: 'bientot', poids: 10, hero: ['Un hôte ', 't’attend', ''],
      phrase: `Reçu ${ilYA(x.created_at, d.now)}. ${x.verrouillee ? 'Regarde ce qu’il cherche.' : 'Réponds en deux lignes, le devis peut attendre.'}`,
    })
  }
  const demain = addDay(d.today)
  const m = d.menages.filter(x => x.date === demain && !x.done).sort((a, b) => a.start.localeCompare(b.start))
  if (m.length) {
    const hs = [...new Set(m.map(x => heure(x.start)).filter(Boolean))].slice(0, 3).join(' et ')
    out.push({
      ...vide, key: `planning:${demain}`, kind: 'planning', titre: `${m.length} ménage${pl(m.length)} demain`, sous: hs || 'Dans ton planning', lieu: null, bouton: 'Voir', mode: 'ouvrir', href: `${d.espace}/planning`,
      niveau: 'normal', poids: 30, hero: [`${m.length} ménage${pl(m.length)} `, 'demain', ''], phrase: hs ? `À ${hs}.` : 'Regarde ton planning.',
    })
  }
  for (const x of d.devis) {
    if (ecart(d.today, x.envoye) < DEVIS_JOURS) continue
    const j = ecart(d.today, x.envoye), qui = x.client || 'ton client'
    out.push({
      ...vide, key: `devis:${x.id}`, kind: 'devis', titre: `Devis sans réponse depuis ${j} jours`, sous: [x.client, eur(x.total)].filter(Boolean).join(', '), lieu: null,
      bouton: x.mail ? 'Relancer' : 'Ouvrir', mode: x.mail ? 'envoi' : 'ouvrir', envoi: x.mail ? 'devis' : null, href: `${d.espace}/devis/${x.id}`, niveau: 'normal', poids: 20,
      dests: [{ id: x.ref, nom: qui, detail: x.titre ?? '', mail: x.mail, texte: null }], hero: ['Un devis sans ', 'réponse', ''],
      phrase: `${x.titre ? `${x.titre}, ` : ''}${eur(x.total)}, envoyé il y a ${j} jours.`,
      apercu: x.mail ? 'L’e-mail de relance habituel, à ton nom, avec le lien du devis.' : null,
    })
  }
  return trier(out)
}

// ─── Admin ───────────────────────────────────────────────────────────

export interface DonneesAdmin {
  /** Hôtes dont un calendrier échoue */
  hotesEnPanne: number
  demandes: Array<{ id: string; metier: string; ville: string; recue: string; texte: string; pros: Array<{ id: string; nom: string; detail: string }> }>
  questions: Array<{ id: string; title: string }>
  mails: number
  aValider: number
}

export function todosAdmin(d: DonneesAdmin): Todo[] {
  const out: Todo[] = []
  if (d.hotesEnPanne >= 3) out.push({
    ...vide, key: 'panne', kind: 'panne', titre: `Calendriers en panne chez ${d.hotesEnPanne} hôtes`, sous: 'Sans doute la même cause', lieu: null, bouton: 'Voir', mode: 'ouvrir', href: '/dashboard/admin/sante',
    niveau: 'panne', poids: 0, hero: ['Une vraie ', 'panne', ''], phrase: `Les calendriers de ${d.hotesEnPanne} hôtes ne se mettent plus à jour.`,
  })
  for (const x of d.demandes) {
    const metier = x.metier === 'menage' ? 'Équipe de ménage' : x.metier === 'depannage' ? 'Dépannage' : 'Photographe'
    out.push({
      ...vide, key: `demande_hote:${x.id}:${x.pros.map(p => p.id).join(',')}`, kind: 'demande_hote', titre: `Demande d’hôte à ${x.ville}`, sous: `${metier}, ${x.recue.toLowerCase()}`, lieu: null,
      bouton: x.pros.length ? 'Envoyer' : 'Voir', mode: x.pros.length ? 'groupe' : 'ouvrir', envoi: x.pros.length ? 'demande' : null, href: `/dashboard/admin/qg?demande=${x.id}`, niveau: 'bientot', poids: 10,
      dests: x.pros.map(p => ({ id: `${x.id}:${p.id}`, nom: p.nom, detail: p.detail, mail: true, texte: null })),
      hero: ['Un hôte attend ', `à ${x.ville}`, ''], phrase: `${x.texte}${x.pros.length ? ` ${x.pros.length} pro${pl(x.pros.length)} proche${pl(x.pros.length)} n’${x.pros.length > 1 ? 'ont' : 'a'} pas encore reçu la demande.` : ''}`,
    })
  }
  for (const q of d.questions) out.push({
    ...vide, key: `question:${q.id}`, kind: 'question', titre: 'Question sans réponse', sous: `« ${q.title} »`, lieu: null, bouton: 'Répondre', mode: 'ouvrir', href: `/dashboard/chez-nous/${q.id}`, niveau: 'normal', poids: 30,
    hero: ['Une question sans ', 'réponse', ''], phrase: `« ${q.title} » attend depuis plus de 24 heures.`,
  })
  if (d.mails > 0) out.push({
    ...vide, key: 'mails', kind: 'mails', titre: `${d.mails} e-mail${pl(d.mails)} à qui répondre`, sous: 'Dans tes boîtes', lieu: null, bouton: 'Ouvrir', mode: 'ouvrir', href: '/dashboard/admin/mails', niveau: 'normal', poids: 20,
    hero: [`${d.mails} e-mail${pl(d.mails)} `, d.mails > 1 ? 't’attendent' : 't’attend', ''], phrase: 'Des personnes t’ont écrit et attendent ta réponse.',
  })
  if (d.aValider > 0) out.push({
    ...vide, key: 'qg', kind: 'qg', titre: `${d.aValider} chose${pl(d.aValider)} à valider dans le QG`, sous: 'Signalements, accès Driing, idées', lieu: null, bouton: 'Voir', mode: 'ouvrir', href: '/dashboard/admin/qg', niveau: 'normal', poids: 40,
    hero: ['Le QG ', 't’attend', ''], phrase: 'Des signalements, des accès ou des idées à relire.',
  })
  return trier(out)
}

/** Alertes remplacées par la liste « À faire » : elles sonnent sur le téléphone mais ne s'affichent plus dans « Ce qui s'est passé » */
export const TYPES_A_FAIRE = new Set(['message_a_envoyer', 'caution_a_liberer', 'contrat_non_signe', 'sync_failed', 'stripe_incomplet', 'demande_recue', 'admin_mail', 'admin_mail_resume'])
