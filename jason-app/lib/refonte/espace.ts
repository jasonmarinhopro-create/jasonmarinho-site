// Espace du client : où il en est, journal daté, changements expliqués et sourcés.
// Tout vient de dates réelles de la commande, rien n'est inventé. Module pur, testé (espace.test.ts).
import { addDaysIso, parisToday } from '@/lib/stripe/deposit-window'
import { CONSERVATION_JOURS, equipementsOublies, jourDuPoint, jourLong, limiteLivraison, type Brouillon, type Photo, type Reponses } from './regles'
import { etapesClient, type EtapeClient, type Suivi } from './suivi'

export const PARTIES = { titre: 'le titre', description: 'la description', photos: 'les photos et leurs légendes', regles: 'les règles de la maison', conseils: 'mes conseils' } as const
export type Partie = keyof typeof PARTIES
export interface Correction { at: string; quoi: Partie[] }

/** Ce qui change entre deux versions déjà vues par le client */
export function corriges(a: { b: Brouillon; mot: string }, z: { b: Brouillon; mot: string }): Partie[] {
  const dif = (f: (x: Brouillon) => unknown) => JSON.stringify(f(a.b)) !== JSON.stringify(f(z.b))
  return ([['titre', dif(b => [b.titres, b.pourquoi.titre])], ['description', dif(b => [b.description, b.pourquoi.description])], ['photos', dif(b => [b.photos, b.pourquoi.couverture])],
    ['regles', dif(b => b.regles)], ['conseils', dif(b => [b.essentiel, b.aRefaire]) || a.mot.trim() !== z.mot.trim()]] as Array<[Partie, boolean]>).filter(x => x[1]).map(x => x[0])
}
export function lireCorrections(v: unknown): Correction[] {
  return (Array.isArray(v) ? v : []).flatMap(x => {
    const quoi = (Array.isArray(x?.quoi) ? x.quoi : []).filter((q: unknown): q is Partie => typeof q === 'string' && Object.hasOwn(PARTIES, q))
    return typeof x?.at === 'string' && !Number.isNaN(Date.parse(x.at)) && quoi.length ? [{ at: x.at, quoi }] : []
  })
}
/** Plusieurs enregistrements dans l'heure ne font qu'une ligne du journal */
export function noterCorrection(liste: Correction[], quoi: Partie[], at: string): Correction[] {
  if (!quoi.length) return liste
  const d = liste.at(-1)
  if (d && Date.parse(at) - Date.parse(d.at) < 3600_000) return [...liste.slice(0, -1), { at, quoi: (Object.keys(PARTIES) as Partie[]).filter(p => d.quoi.includes(p) || quoi.includes(p)) }]
  return [...liste, { at, quoi }].slice(-50)
}

export interface Dates {
  creation: boolean; statut: string; numero: number; nbPhotos: number; paye_at: string; recu_at: string | null; prepare_at: string | null; livre_at: string | null; feu_vert_at: string | null
  en_ligne_at: string | null; point_at: string | null; invitation_at: string | null; corrections: Correction[]
}
export type Icone = 'paiement' | 'photos' | 'preparer' | 'envoi' | 'accord' | 'ligne' | 'message' | 'reponse' | 'airbnb' | 'correction' | 'conseil'
export interface Evenement { at: string; qui: 'toi' | 'moi'; icone: Icone; texte: string }

const ET = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0] ?? '')
const FAIT: Record<EtapeClient, string> = { compte: 'Tu as créé ton compte Airbnb', annonce: 'Tu as créé ton annonce provisoire', cohote: 'Tu m’as invité comme co-hôte' }

/** Le plus récent en premier. Les notes de Jason et ce qu'il note pour lui n'y sont jamais. */
export function journal(d: Dates, s: Suivi): Evenement[] {
  const e: Evenement[] = [], add = (at: string | null | undefined, qui: Evenement['qui'], icone: Icone, texte: string) => { if (at) e.push({ at, qui, icone, texte }) }
  add(d.paye_at, 'toi', 'paiement', `Tu as passé la commande n° ${d.numero}`)
  add(d.invitation_at, 'moi', 'message', 'Je t’ai écrit comment m’inviter sur Airbnb')
  add(d.recu_at, 'toi', 'photos', 'Tu m’as envoyé tes réponses et tes photos')
  add(d.prepare_at, 'moi', 'preparer', 'Ton annonce est préparée, je commence la relecture')
  add(d.livre_at, 'moi', 'envoi', `Je t’ai envoyé ton annonce ${d.creation ? 'prête' : 'refaite'}`)
  for (const c of d.corrections) add(c.at, 'moi', 'correction', `J’ai corrigé ${ET(c.quoi.map(q => PARTIES[q]))}`)
  add(d.feu_vert_at, 'toi', 'accord', 'Tu as validé ton annonce')
  for (const k of etapesClient(d.creation)) add(s.etapes[k], 'toi', 'airbnb', FAIT[k])
  for (const x of s.demandes) if (x.de === 'client') { add(x.at, 'toi', 'message', 'Tu m’as écrit'); add(x.repondu_at ?? x.fait_at, 'moi', 'reponse', x.repondu_at ? 'Je t’ai répondu' : 'Ta demande est réglée') } else if (x.de === 'remarque') add(x.at, 'moi', 'message', 'Je t’ai laissé une remarque')
  add(d.en_ligne_at, 'moi', 'ligne', 'J’ai mis ton annonce en ligne')
  add(d.point_at, 'moi', 'conseil', 'J’ai relu ton annonce en ligne et je t’ai écrit')
  return e.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}

/** « 12 janvier 2027 à 14 h 20 », heure de Paris */
export const quand = (iso: string) => `${jourLong(parisToday(new Date(iso)))} à ${new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).replace(/^0/, '').replace(':', ' h ')}`

/** Titre (début, puis fin en jaune) et phrase de la carte verte */
export function situation(d: Dates, s: Suivi, jour: string): { titre: [string, string]; phrase: string } {
  if (d.point_at) return { titre: ['Un mois après,', 'mes conseils'], phrase: 'J’ai relu ton annonce en ligne. Ce que j’ajusterais est en haut de ton rapport.' }
  if (d.en_ligne_at) return { titre: ['Ton annonce', 'est en ligne'], phrase: `Je la relis le ${jourLong(jourDuPoint(d.livre_at!))}, puis je t’écris ce que j’ajusterais. C’est compris.` }
  if (d.feu_vert_at) return etapesClient(d.creation).every(k => s.etapes[k])
    ? { titre: ['Je mets tout', 'en ligne'], phrase: 'Sous 3 jours ouvrés après ton invitation. Tu reçois un e-mail dès que c’est fait.' }
    : { titre: ['Il me manque', d.creation ? 'ton annonce Airbnb' : 'ton invitation'], phrase: 'Le guide en images te montre chaque geste. Je prends la suite.' }
  if (d.livre_at) return { titre: ['Ton annonce', 'est prête'], phrase: 'Lis, regarde, puis dis-moi. Si elle te plaît, je la mets en ligne à ta place.' }
  if (d.recu_at) {
    const fin = limiteLivraison(d.recu_at)
    if (jour > fin) return { titre: ['J’ai pris', 'du retard'], phrase: `Je t’avais promis ton annonce pour le ${jourLong(fin)}. Tu peux m’attendre encore un peu, ou être remboursé en entier, plus bas.` }
    return { titre: d.statut === 'a_relire' ? ['Je relis', 'chaque ligne'] : ['Je prépare', 'ton annonce'], phrase: `Tu la reçois par e-mail au plus tard le ${jourLong(fin)}. Tu n’as rien à faire d’ici là.` }
  }
  return { titre: ['À toi', 'de me raconter'], phrase: 'Une question à la fois, puis tes photos. Réponds à ce que tu sais, passe le reste.' }
}

/** Dernier jour où les photos et les échanges sont gardés */
export const gardeJusquau = (livreAt: string) => addDaysIso(parisToday(new Date(livreAt)), CONSERVATION_JOURS)

// ─── Chaque changement : avant, après, pourquoi, source ───────────────

// Pages lues le 29/12/2026 : Airbnb conseille, sauf les règles de la maison qui sont une obligation
const AIDE = 'https://www.airbnb.com/resources/hosting-homes/a/'
const SOURCES = {
  annonce: { nom: 'Conseil d’Airbnb, 20 octobre 2026', url: `${AIDE}help-your-listing-stand-out-658` },
  description: { nom: 'Conseil d’Airbnb', url: `${AIDE}refresh-your-listing-661` },
  photos: { nom: 'Conseil d’Airbnb', url: `${AIDE}how-to-take-great-photos-for-your-listing-687` },
  regles: { nom: 'Règle d’Airbnb, 3 novembre 2026', url: `${AIDE}important-changes-to-house-rules-21` },
}
export interface Ligne { nom: string; avant: string | null; apres: string; pourquoi: string; source: { nom: string; url: string } | null }
const pl = (n: number, un: string, x = `${un}s`) => `${n} ${n > 1 ? x : un}`

/** Le début d'un texte, coupé entre deux mots */
const debut = (t: string, max = 110) => { const x = t.replace(/\s+/g, ' ').trim(); return x.length <= max ? x : `${x.slice(0, max).replace(/\s+\S*$/, '')}…` }

export function changements(r: Reponses, photos: Photo[], b: Brouillon): Ligne[] {
  const c = b.photos[0], oublies = equipementsOublies(r), a = (t: string) => (r.creation ? null : t), bouge = b.photos.filter((p, i) => p.n !== i + 1).length
  const lignes: Array<Ligne | false> = [
    { nom: 'Titre', avant: a(r.titre), apres: b.titres[0] ?? '', pourquoi: b.pourquoi.titre, source: SOURCES.annonce },
    { nom: 'Description', avant: a(r.description ? debut(r.description) : 'Vide'), apres: debut(b.description), pourquoi: b.pourquoi.description, source: SOURCES.description },
    !!c && { nom: 'Photo de couverture', avant: a('Ta photo 1'), apres: `Ta photo ${c.n} : ${c.legende}`, pourquoi: b.pourquoi.couverture, source: null },
    !!bouge && !r.creation && { nom: 'Ordre des photos', avant: 'Ton ordre actuel', apres: `${pl(bouge, 'photo déplacée', 'photos déplacées')} sur ${photos.length}`, pourquoi: 'On visite le logement pièce par pièce, comme en vrai.', source: null },
    { nom: 'Légendes', avant: a(r.legendes === 'toutes' ? 'Sur toutes les photos' : r.legendes === 'quelques' ? 'Sur quelques photos' : 'Aucune'), apres: `Sur tes ${photos.length} photos`, pourquoi: 'Chaque légende dit ce que la photo ne montre pas.', source: SOURCES.photos },
    !!oublies.length && { nom: 'Équipements', avant: a(`${pl(oublies.length, 'oublié')}`), apres: ET(oublies), pourquoi: 'Les voyageurs filtrent par équipement : une case vide te fait sortir de leur recherche.', source: SOURCES.description },
    !!b.regles.length && { nom: 'Règles de la maison', avant: a(pl(b.regles.length, 'phrase à revoir', 'phrases à revoir')), apres: pl(b.regles.length, 'phrase réécrite', 'phrases réécrites'), pourquoi: 'Airbnb contrôle les règles jusqu’en mars 2027. Une règle refusée est à corriger.', source: SOURCES.regles },
  ]
  return lignes.filter((x): x is Ligne => !!x)
}
