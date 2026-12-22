// Vue d'ensemble d'Admin → Prospection (22/12/2026, refonte demandée par Jason :
// « je m'y perds », « un vrai aperçu »). Règles pures, testées : chemin de chaque
// métier, état général, raison du plafond écrite en clair et conseils calculés
// sur les chiffres. Affichage : app/dashboard/admin/prospection/OverviewTab.tsx.

import type { Audience, Stage } from './engine'
import type { WarmupDecision } from './warmup'

/** Métiers prospectés. Les hôtes sont retirés de l'interface (22/12/2026), leurs données restent. */
export type Metier = 'photographe' | 'menage' | 'depannage'
export const METIERS: Metier[] = ['photographe', 'menage', 'depannage']
export const METIER_LABEL: Record<Metier, { court: string; pluriel: string; de: string }> = {
  photographe: { court: 'Photographes', pluriel: 'photographes', de: 'des photographes' },
  menage: { court: 'Ménage', pluriel: 'équipes de ménage', de: 'du ménage' },
  depannage: { court: 'Dépannage', pluriel: 'dépanneurs', de: 'du dépannage' },
}

/** Boîte Hostinger gratuite : 100 e-mails par jour, messages de Jason compris. */
export const BOITE_PAR_JOUR = 100
/** Sous ce nombre de contacts « À contacter », le workflow Réserve importe (prospection-reserve.yml). */
export const RESERVE_BASSE = 40

export interface ContactLite { audience: Audience; stage: Stage; last_contacted_at: string | null; replied_at: string | null }

export interface Chemin {
  aTrouver: number
  aContacter: number
  /** Ont reçu au moins un e-mail (ou sont plus loin dans le chemin) */
  contactes: number
  /** Ont vraiment répondu (ni « stop », ni « non merci ») : A répondu, Intéressé, Inscrit, Client */
  repondu: number
  /** Ont répondu « non merci » (Pas intéressé avec une réponse) */
  nonMerci: number
  /** Fiche créée (Inscrit) ou client */
  gagnes: number
  clients: number
  desinscrits: number
  /** Ont répondu ou sont intéressés, sans fiche : à relancer soi-même */
  sansSuite: number
}

const APRES_CONTACT: Stage[] = ['contacte', 'a_repondu', 'interesse', 'inscrit', 'client', 'pas_interesse', 'desinscrit']
const A_REPONDU: Stage[] = ['a_repondu', 'interesse', 'inscrit', 'client']

export function chemin(contacts: ContactLite[], metier: Metier): Chemin {
  const c: Chemin = { aTrouver: 0, aContacter: 0, contactes: 0, repondu: 0, nonMerci: 0, gagnes: 0, clients: 0, desinscrits: 0, sansSuite: 0 }
  for (const x of contacts) {
    if (x.audience !== metier) continue
    if (x.stage === 'a_trouver') c.aTrouver++
    if (x.stage === 'a_contacter') c.aContacter++
    if (x.last_contacted_at || APRES_CONTACT.includes(x.stage)) c.contactes++
    // Un « stop » ou un « non merci » écrit aussi replied_at : ce n'est pas une réponse (revue du 22/12/2026)
    if (A_REPONDU.includes(x.stage)) c.repondu++
    if (x.stage === 'pas_interesse' && x.replied_at) c.nonMerci++
    if (x.stage === 'inscrit' || x.stage === 'client') c.gagnes++
    if (x.stage === 'client') c.clients++
    if (x.stage === 'desinscrit') c.desinscrits++
    if (x.stage === 'a_repondu' || x.stage === 'interesse') c.sansSuite++
  }
  return c
}

/** Pourcentage arrondi, null si le dénominateur est nul. */
export function pct(n: number, d: number): number | null {
  return d > 0 ? Math.round((n / d) * 100) : null
}

export type Niveau = 'ok' | 'warn' | 'error'

export interface EtatInput {
  configured: boolean
  paused: boolean
  cap: number
  ceiling: number
  sentToday: number
  errors7: number
  preview: WarmupDecision | null
}

/** Phrase courte de la raison du plafond (ex. « désinscriptions à 2,5 % »), sans la conclusion. */
function raisons(preview: WarmupDecision): string[] {
  return preview.reasons.filter(r => !/^plafond /.test(r) && !/^le plafond n/.test(r) && !/^prudence/.test(r))
}

/** Pourquoi le plafond est à ce niveau, en clair. */
export function raisonPlafond(i: Pick<EtatInput, 'cap' | 'ceiling' | 'preview'>): { titre: string; detail: string } {
  const max = i.cap >= i.ceiling
  const boite = `la boîte s'arrête à ${BOITE_PAR_JOUR} par jour, tes messages compris`
  const p = i.preview
  if (!p) return { titre: max ? 'Maximum atteint' : `${i.cap} par jour`, detail: max ? `Maximum réglé à ${i.ceiling} (${boite}).` : 'Montée en charge automatique pas encore lue.' }
  const why = raisons(p).join(', ')
  if (p.level === 'rouge') return { titre: p.action === 'baisser' ? 'Plafond en baisse' : 'Plafond au minimum', detail: `${why}. ${p.action === 'baisser' ? `Il passe à ${p.cap} au prochain passage, puis 7 jours de prudence.` : ''}`.trim() }
  if (p.level === 'orange') return { titre: max ? 'Maximum atteint' : 'Hausse bloquée', detail: `${max ? `Maximum réglé à ${i.ceiling} (${boite}). ` : ''}Hausse bloquée : ${why}.` }
  if (p.level === 'attente') return { titre: `${i.cap} par jour`, detail: `${p.reasons[0] ?? 'Pas encore assez d’envois pour juger'}.` }
  if (max) return { titre: 'Maximum atteint', detail: `Maximum réglé à ${i.ceiling} (${boite}). Signaux bons : ${why}.` }
  if (p.action === 'monter') return { titre: 'En hausse', detail: `Signaux bons, le plafond passe à ${p.cap} au prochain jour d'envoi.` }
  return { titre: `${i.cap} par jour`, detail: `Signaux bons. ${p.reasons[1] ? p.reasons[1].charAt(0).toUpperCase() + p.reasons[1].slice(1) + '.' : ''}`.trim() }
}

/** Voyant en haut de la page : une phrase et un détail. */
export function etatGeneral(i: EtatInput): { niveau: Niveau; titre: string; detail: string } {
  const partis = `${i.sentToday} e-mail${i.sentToday > 1 ? 's' : ''} parti${i.sentToday > 1 ? 's' : ''} aujourd'hui`
  const erreurs = i.errors7 ? `${i.errors7} erreur${i.errors7 > 1 ? 's' : ''} d'envoi sur 7 jours` : 'aucune erreur sur 7 jours'
  if (!i.configured) return { niveau: 'error', titre: 'Boîte d’envoi pas branchée', detail: 'Aucun e-mail ne peut partir. Voir Réglages, Envois et boîte.' }
  if (i.paused) return { niveau: 'warn', titre: 'Envois en pause', detail: `Rien ne part tant que la pause est active (Réglages). ${partis}.` }
  const p = i.preview
  const why = p ? raisons(p).join(', ') : ''
  if (p?.level === 'rouge') return { niveau: 'error', titre: 'Signaux mauvais, plafond réduit', detail: `${partis}. ${why.charAt(0).toUpperCase() + why.slice(1)}.` }
  if (p?.level === 'orange') return { niveau: 'warn', titre: `Envois normaux, plafond bloqué à ${i.cap}`, detail: `${partis}, ${erreurs}. ${why.charAt(0).toUpperCase() + why.slice(1)} : la hausse automatique attend que ça s'améliore.` }
  if (i.errors7 > 0) return { niveau: 'warn', titre: 'Envois normaux, quelques erreurs', detail: `${partis}, ${erreurs}. Le détail est dans Envois.` }
  return { niveau: 'ok', titre: 'Tout fonctionne', detail: `${partis}, ${erreurs}.` }
}

export type Cible = 'reponses' | 'liens' | 'sources' | 'sequences' | 'fiches' | 'envoi'
export interface Conseil {
  id: string
  niveau: 'premier' | 'ensuite' | 'decision' | 'info'
  titre: string
  texte: string
  action?: { label: string; cible: Cible; metier?: Metier }
}

export interface ConseilsInput {
  chemins: Record<Metier, Chemin>
  cap: number
  ceiling: number
  configured: boolean
  paused: boolean
  /** null : migration des fiches absente */
  fiches: { visibles: number; revendiquees: number; sequencesActives: boolean } | null
  /** Sites pour les liens (onglet Liens), null : migration 221 absente */
  liens?: { aContacter: number; contactes: number; obtenus: number; repondus?: number } | null
}

const nb = (n: number) => n.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')
const plur = (n: number, s: string, p = `${s}s`) => `${nb(n)} ${n > 1 ? p : s}`

/** Conseils concrets, du plus urgent au simple rappel. */
export function conseils(i: ConseilsInput): Conseil[] {
  const out: Conseil[] = []
  const ms = METIERS.map(m => ({ m, c: i.chemins[m], taux: i.chemins[m].contactes >= 20 ? i.chemins[m].repondu / i.chemins[m].contactes : null }))

  if (!i.configured) out.push({ id: 'boite', niveau: 'premier', titre: 'Branche la boîte d’envoi', texte: 'Sans elle, aucun e-mail ne part : contacts et séquences attendent.', action: { label: 'Envois et boîte', cible: 'envoi' } })
  else if (i.paused) out.push({ id: 'pause', niveau: 'premier', titre: 'Les envois sont en pause', texte: 'Plus aucune relance ne part. Lève la pause quand tu veux reprendre.', action: { label: 'Envois et boîte', cible: 'envoi' } })

  // 1. Des gens ont répondu sans aller plus loin : c'est là que se gagnent les clients (un conseil par métier)
  const suites = [...ms].filter(x => x.c.sansSuite >= 3).sort((a, b) => b.c.sansSuite - a.c.sansSuite)
  suites.forEach((x, k) => {
    const lab = METIER_LABEL[x.m]
    out.push({
      id: `suite-${x.m}`, niveau: k === 0 ? 'premier' : 'ensuite',
      titre: `Réponds aux ${x.c.sansSuite} ${lab.pluriel} qui t'ont répondu`,
      texte: `${plur(x.c.repondu, 'réponse')}, ${plur(x.c.gagnes, 'fiche ou client', 'fiches ou clients')} : le blocage n'est pas l'envoi, c'est la suite. Pour chacun, je te montre ce qu'il a reçu, sa réponse et une relance prête à envoyer.`,
      action: { label: 'Voir les réponses', cible: 'reponses', metier: x.m },
    })
  })

  // 2. Réserve basse : d'abord le métier qui répond le mieux
  const meilleur = Math.max(0, ...ms.map(x => x.taux ?? 0))
  for (const x of [...ms].sort((a, b) => (b.taux ?? 0) - (a.taux ?? 0))) {
    if (x.c.aContacter >= RESERVE_BASSE || x.c.contactes === 0) continue
    const top = x.taux !== null && x.taux >= 0.05 && x.taux >= meilleur
    out.push({
      id: `reserve-${x.m}`, niveau: top ? 'premier' : 'ensuite',
      titre: `Remplis la réserve ${METIER_LABEL[x.m].de}`,
      texte: `${top ? `C'est le métier qui répond le mieux (${Math.round(x.taux! * 100)} %${x.c.desinscrits ? '' : ', aucun désinscrit'}), mais` : 'Il'} ${x.c.aContacter > 1 ? `ne reste que ${x.c.aContacter} contacts` : x.c.aContacter === 1 ? 'ne reste qu’un contact' : 'ne reste aucun contact'} à écrire. Sans import, il n'aura bientôt plus personne à qui écrire.`,
      action: { label: 'Trouver des contacts', cible: 'sources', metier: x.m },
    })
  }

  // 3. Plus de désinscrits que de réponses : le premier e-mail ne passe pas
  for (const x of ms) {
    if (x.c.contactes < 50 || x.c.desinscrits <= x.c.repondu) continue
    out.push({
      id: `message-${x.m}`, niveau: 'ensuite',
      titre: `Revois le premier e-mail ${METIER_LABEL[x.m].de}`,
      texte: `${plur(x.c.desinscrits, 'désinscrit')} pour ${plur(x.c.repondu, 'réponse')} : ce message fait monter le taux de désinscription, qui bloque le plafond. Le réécrire libère de la place pour les métiers qui répondent.`,
      action: { label: 'Ouvrir les séquences', cible: 'sequences', metier: x.m },
    })
  }

  // 4. Fiches à revendiquer : décision de Jason, jamais activées ici
  if (i.fiches && i.fiches.visibles > 0) {
    out.push(i.fiches.sequencesActives
      ? { id: 'fiches', niveau: 'info', titre: `${plur(i.fiches.visibles, 'fiche visible', 'fiches visibles')}, e-mails actifs`, texte: `${plur(i.fiches.revendiquees, 'fiche revendiquée', 'fiches revendiquées')} pour l'instant. Elles passent en priorité dans le plafond du jour.`, action: { label: 'Voir les fiches', cible: 'fiches' } }
      : { id: 'fiches', niveau: 'decision', titre: `${plur(i.fiches.visibles, 'fiche prête', 'fiches prêtes')}, e-mails en pause`, texte: `${plur(i.fiches.revendiquees, 'fiche revendiquée', 'fiches revendiquées')} sans aucun e-mail. Ce sont des pros déjà visibles sur le site : le message est plus simple à accepter qu'une prospection classique. Rien ne part sans ton accord.`, action: { label: 'Relire les e-mails', cible: 'sequences' } })
  }

  // 5. Liens vers guidhote.fr : quelques e-mails par semaine, écrits par Jason
  if (i.liens && (i.liens.repondus ?? 0) > 0) {
    out.push({ id: 'liens', niveau: 'premier', titre: `${plur(i.liens.repondus ?? 0, 'site a répondu', 'sites ont répondu')} pour un lien`, texte: `Les e-mails partent tout seuls, mais une réponse mérite la tienne : un site qui accepte de citer guidhote.fr aide Google à te faire confiance.`, action: { label: 'Voir les réponses', cible: 'liens' } })
  } else if (i.liens && i.liens.aContacter + i.liens.contactes > 0) {
    out.push({ id: 'liens', niveau: 'info', titre: 'Liens vers guidhote.fr : en automatique', texte: `${plur(i.liens.contactes, 'site contacté', 'sites contactés')}, ${plur(i.liens.aContacter, 'en file', 'en file')}, ${plur(i.liens.obtenus, 'lien obtenu', 'liens obtenus')}. Deux sites par jour d'envoi, une relance à 7 jours, rien à faire de ton côté.`, action: { label: 'Ouvrir les liens', cible: 'liens' } })
  }

  // 6. Rappels
  if (i.configured && i.cap >= i.ceiling) {
    out.push({ id: 'plafond', niveau: 'info', titre: `Ne monte pas au-dessus de ${i.ceiling}`, texte: `La boîte Hostinger compte tes propres messages dans ses ${BOITE_PAR_JOUR} par jour. Pour envoyer plus, il faudrait un 2e domaine avec 2 ou 3 boîtes (payant, à décider).` })
  }
  const stock = ms.reduce((n, x) => n + x.c.aContacter, 0)
  if (stock > 0 && i.cap > 0) {
    const jours = Math.ceil(stock / i.cap)
    out.push({ id: 'stock', niveau: 'info', titre: `La réserve tient au moins ${plur(jours, 'jour')} d'envoi`, texte: `${plur(stock, 'pro')} à contacter. À ${i.cap} par jour, il faut au moins ${plur(jours, 'jour')} d'envoi pour tous les écrire, plus en pratique car les relances prennent des places.` })
  }

  const ordre = { premier: 0, ensuite: 1, decision: 2, info: 3 }
  return out.sort((a, b) => ordre[a.niveau] - ordre[b.niveau])
}
