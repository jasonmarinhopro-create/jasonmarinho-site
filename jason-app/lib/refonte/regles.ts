// Refonte d'annonce : prix, places, délais, lecture des réponses du client et du
// brouillon préparé par l'IA, notes avant / après. Module pur, testé (regles.test.ts).
import { addDaysIso, parisToday } from '@/lib/stripe/deposit-window'
import { EQUIPEMENTS, noter, type Faits } from './bareme'

export const PRIX = { lancement: 2998, normal: 4998 } as const
export type Tarif = keyof typeof PRIX
export const PLACES = 10
export const PHOTOS_MAX = 40
export const PHOTOS_MIN = 3
export const TITRE_MAX = 50
export const CONSERVATION_JOURS = 90
/** Ici et pas dans Boutons.tsx : une valeur exportée d'un fichier « use client » arrive vide côté serveur */
export const MAIL_COHOTE = 'contact@guidhote.fr'
export type Statut = 'attente_paiement' | 'attend_client' | 'a_preparer' | 'a_relire' | 'livree' | 'remboursee'

export const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`

/** `payees` : commandes de lancement payées et non remboursées */
export function offre(payees: number): { tarif: Tarif; prix: number; restantes: number } {
  const restantes = Math.max(0, PLACES - payees)
  const tarif: Tarif = restantes > 0 ? 'lancement' : 'normal'
  return { tarif, prix: PRIX[tarif], restantes }
}

/** Annonce à créer (29/12/2026) : pas encore de lien, `lien` vaut ceci jusqu'à la mise en ligne */
export const A_CREER = 'creation'

/** Adresse propre de l'annonce, ou null */
export function lireLien(v: unknown): string | null {
  const m = String(v ?? '').trim().match(/^(?:https?:\/\/)?(?:[a-z-]+\.)?airbnb\.[a-z.]{2,6}\/rooms\/(?:plus\/)?(\d{3,25})(?:[/?#].*)?$/i)
  return m ? `https://www.airbnb.fr/rooms/${m[1]}` : null
}

/** Page publique d'Airbnb pour devenir hôte. Jamais le lien de parrainage de Jason : réservé par Airbnb à un usage personnel et non commercial (aide 3857) */
export const AIRBNB_HOTE = 'https://www.airbnb.fr/host/homes'

/** Message que Jason relit puis envoie au client : son compte Airbnb, puis l'invitation comme co-hôte */
export function messageInvitation(x: { prenom: string; creation: boolean; url: string }): string {
  const inviter = `Sur Airbnb, ouvre « Annonces », choisis ton annonce, puis « Co-hôtes » et « Inviter un co-hôte ». Écris mon adresse : ${MAIL_COHOTE}, et choisis « Accès intégral » : c’est le seul qui permet de modifier une annonce. Laisse les versements vides.`
  const fin = 'Cet accès ouvre aussi tes messages, ton calendrier et tes réservations, jamais ton compte bancaire. Je ne touche qu’à l’annonce, et tu retires mon accès dès que c’est fini. Ne me donne jamais ton mot de passe.'
  return (x.creation ? [
    `Bonjour ${x.prenom},`,
    'Pour que je puisse mettre ton annonce en ligne à ta place, il me faut deux choses de ton côté.',
    `1. Crée ton compte et ton annonce ici : ${AIRBNB_HOTE}. Mets l’adresse, le type de logement, un prix, quelques photos et un titre provisoire. Airbnb te demande ton identité et ton numéro d’enregistrement : toi seul peux le faire. Publie, puis bloque tout de suite ton calendrier pour ne recevoir aucune réservation.`,
    `2. Invite-moi comme co-hôte. ${inviter}`,
    `Je remplace ensuite le titre, les textes et les photos par ceux que tu auras validés sur ta page de commande : ${x.url}`,
    fin,
    'Tu bloques quelque part ? Réponds-moi et on regarde ensemble.',
  ] : [
    `Bonjour ${x.prenom},`,
    `Quand ta nouvelle annonce te plaît, valide-la sur ta page de commande : ${x.url}. Ensuite, je la mets en ligne à ta place.`,
    `Pour ça, invite-moi comme co-hôte. ${inviter}`,
    fin,
    'Tu bloques quelque part ? Réponds-moi et on regarde ensemble.',
  ]).join('\n\n')
}

/** Où en est la commande, dans l'ordre */
export function etapes(r: { recu_at: string | null; livre_at: string | null; feu_vert_at: string | null; en_ligne_at: string | null; statut: string }): Array<{ nom: string; fait: boolean }> {
  return [['Payée', true], ['Réponses et photos', !!r.recu_at], ['Préparée', r.statut === 'a_relire' || !!r.livre_at], ['Envoyée', !!r.livre_at], ['Validée par le client', !!r.feu_vert_at], ['En ligne', !!r.en_ligne_at]]
    .map(([nom, fait]) => ({ nom: nom as string, fait: fait as boolean }))
}

// ─── Délais ───────────────────────────────────────────────────────────

/** Jours fériés de métropole ('YYYY-MM-DD') */
export function feries(annee: number): Set<string> {
  const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100, d = Math.floor(b / 4), e = b % 4
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1
  const paques = `${annee}-${String(mois).padStart(2, '0')}-${String(jour).padStart(2, '0')}`
  return new Set([...['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'].map(j => `${annee}-${j}`),
    ...[1, 39, 50].map(n => addDaysIso(paques, n))])
}
/** Lundi à vendredi, hors fériés */
export function ouvre(jour: string): boolean {
  const s = new Date(`${jour}T00:00:00Z`).getUTCDay()
  return s !== 0 && s !== 6 && !feries(Number(jour.slice(0, 4))).has(jour)
}
/** Dernier jour pour livrer : 5 jours ouvrés après les réponses et les photos */
export function limiteLivraison(recuAt: string): string {
  let j = parisToday(new Date(recuAt))
  for (let n = 0; n < 5;) { j = addDaysIso(j, 1); if (ouvre(j)) n++ }
  return j
}
/** Dernier jour pour renoncer : 14 jours, repoussé au premier jour ouvrable suivant (samedi, dimanche, férié) */
export function limiteRetractation(payeAt: string): string {
  let j = addDaysIso(parisToday(new Date(payeAt)), 14)
  while (!ouvre(j)) j = addDaysIso(j, 1)
  return j
}
export const peutRenoncer = (r: { paye_at: string | null; retractation_at: string | null; statut: string }, now = new Date()) =>
  !!r.paye_at && !r.retractation_at && r.statut !== 'remboursee' && parisToday(now) <= limiteRetractation(r.paye_at)
export const jourDuPoint = (livreAt: string) => addDaysIso(parisToday(new Date(livreAt)), 30)
export const jourLong = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })

// ─── Réponses du client ───────────────────────────────────────────────

export type EtatEquipement = 'affiche' | 'oublie' | 'non'
export interface Reponses {
  /** Annonce créée de zéro : ni titre, ni description, ni avis, ni légendes avant */
  creation: boolean
  titre: string; description: string; lieu: string; couchages: string; arrivee: string; voyageurs: string
  /** Règles de la maison et consignes de départ, telles qu'affichées aujourd'hui (facultatif) */
  regles: string
  equipements: Record<string, EtatEquipement>
  legendes: 'toutes' | 'quelques' | 'aucune'
  parPiece: boolean
  note: number | null; avis: number | null
}
export interface Photo { chemin: string; l: number; h: number }

const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '')
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {})
const nombre = (v: unknown, max: number) => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(String(v).replace(',', '.'))
  return Number.isFinite(n) && n >= 0 && n <= max ? n : null
}

export function lireReponses(brut: unknown, creation = false): { ok: true; r: Reponses } | { ok: false; erreur: string } {
  const b = obj(brut), eq = obj(b.equipements)
  const r: Reponses = {
    creation,
    titre: txt(b.titre, 120), description: txt(b.description, 6000), lieu: txt(b.lieu, 2000), couchages: txt(b.couchages, 2000),
    arrivee: txt(b.arrivee, 1500), voyageurs: txt(b.voyageurs, 2000), regles: txt(b.regles, 3000), equipements: {},
    legendes: b.legendes === 'toutes' || b.legendes === 'quelques' ? b.legendes : 'aucune',
    parPiece: b.parPiece === true, note: nombre(b.note, 5), avis: nombre(b.avis, 100_000),
  }
  if (creation) Object.assign(r, { titre: '', description: '', legendes: 'aucune', parPiece: false, note: null, avis: null })
  if (!creation && !r.titre) return { ok: false, erreur: 'Copie le titre actuel de ton annonce.' }
  if (r.lieu.length < 10) return { ok: false, erreur: 'Dis où est le logement et ce qu’il y a à pied autour.' }
  if (r.couchages.length < 5) return { ok: false, erreur: 'Décris les pièces et les lits.' }
  if (r.arrivee.length < 5) return { ok: false, erreur: 'Dis comment tes voyageurs entrent.' }
  if (r.voyageurs.length < 5) return { ok: false, erreur: creation ? 'Dis qui tu aimerais accueillir.' : 'Dis qui vient chez toi et ce qu’ils aiment.' }
  for (const { id, label } of EQUIPEMENTS) {
    const v = eq[id]
    if (v !== 'affiche' && v !== 'oublie' && v !== 'non') return { ok: false, erreur: `Réponds pour l’équipement « ${label} ».` }
    r.equipements[id] = creation && v === 'affiche' ? 'oublie' : v
  }
  return { ok: true, r }
}

export function lirePhotos(brut: unknown): Photo[] {
  return (Array.isArray(brut) ? brut : []).map(obj).filter(p => typeof p.chemin === 'string')
    .map(p => ({ chemin: p.chemin as string, l: Number(p.l) || 0, h: Number(p.h) || 0 })).slice(0, PHOTOS_MAX)
}

// ─── Brouillon préparé par l'IA ───────────────────────────────────────

export interface PhotoBrouillon { n: number; legende: string; piece: string }
export interface Brouillon {
  /** 5 titres, le premier est celui conseillé */
  titres: string[]
  description: string
  /** Pourquoi ce choix : une ou deux phrases chacune */
  pourquoi: { titre: string; description: string; couverture: string }
  /** Règles à corriger pour la politique Airbnb du 20/11/2026 ; vide si rien à changer */
  regles: Array<{ avant: string; apres: string }>
  /** Nouvel ordre ; `n` = place actuelle dans l'annonce (à partir de 1), chaque photo une seule fois */
  photos: PhotoBrouillon[]
  aRefaire: string[]
  essentiel: Array<{ titre: string; texte: string }>
  /** Doutes à lever par Jason, jamais montrés au client */
  aVerifier: string[]
}
const liste = (v: unknown, n: number, max: number) => (Array.isArray(v) ? v : []).map(x => txt(x, max)).filter(Boolean).slice(0, n)

/** Remet le brouillon en forme et liste ce qui bloque l'envoi. null : pas encore de brouillon. */
export function lireBrouillon(brut: unknown, nbPhotos: number): { b: Brouillon; erreurs: string[] } | null {
  if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return null
  const x = obj(brut), pq = obj(x.pourquoi)
  const b: Brouillon = {
    titres: liste(x.titres, 5, 120), description: txt(x.description, 3000),
    pourquoi: { titre: txt(pq.titre, 300), description: txt(pq.description, 300), couverture: txt(pq.couverture, 300) },
    regles: (Array.isArray(x.regles) ? x.regles : []).map(obj).map(e => ({ avant: txt(e.avant, 300), apres: txt(e.apres, 300) })).filter(e => e.avant && e.apres).slice(0, 10),
    photos: (Array.isArray(x.photos) ? x.photos : []).map(obj).map(p => ({ n: Number(p.n), legende: txt(p.legende, 200), piece: txt(p.piece, 60) })),
    aRefaire: liste(x.aRefaire, 12, 300),
    essentiel: (Array.isArray(x.essentiel) ? x.essentiel : []).map(obj).map(e => ({ titre: txt(e.titre, 60), texte: txt(e.texte, 200) })).filter(e => e.titre && e.texte).slice(0, 3),
    aVerifier: liste(x.aVerifier, 20, 300),
  }
  const erreurs: string[] = []
  if (b.titres.length < 5) erreurs.push(`Il faut 5 titres, il y en a ${b.titres.length}.`)
  for (const t of b.titres) if ([...t].length > TITRE_MAX) erreurs.push(`Titre trop long (${[...t].length} sur ${TITRE_MAX}) : « ${t} »`)
  if (b.description.length < 400) erreurs.push('La description fait moins de 400 caractères.')
  if (!b.pourquoi.titre || !b.pourquoi.description || !b.pourquoi.couverture) erreurs.push('Il manque la raison du titre, de la description ou de la couverture.')
  const vus = new Set(b.photos.map(p => p.n))
  if (b.photos.length !== nbPhotos || vus.size !== nbPhotos || b.photos.some(p => !Number.isInteger(p.n) || p.n < 1 || p.n > nbPhotos)) erreurs.push('Chaque photo doit apparaître une seule fois dans le nouvel ordre.')
  if (b.photos.some(p => !p.legende || !p.piece)) erreurs.push('Il manque une légende ou une pièce à une photo.')
  if (b.essentiel.length < 3) erreurs.push('Il faut les 3 changements qui comptent le plus.')
  if (/—/.test(JSON.stringify({ ...b, aVerifier: [] }))) erreurs.push('Un texte contient un tiret long.')
  return { b, erreurs }
}

// ─── Notes ────────────────────────────────────────────────────────────

export const CHANGEMENTS = ['titre', 'description', 'photos', 'legendes', 'equipements', 'regles'] as const
export type Changement = typeof CHANGEMENTS[number]

const libelles = (r: Reponses, etats: EtatEquipement[]) => EQUIPEMENTS.filter(e => etats.includes(r.equipements[e.id])).map(e => e.label)
export const equipementsOublies = (r: Reponses) => libelles(r, ['oublie'])

export function faitsAvant(r: Reponses, photos: Photo[]): Faits {
  const total = photos.length
  return {
    complet: true, titre: r.titre, description: r.description,
    photos: { total, paysage: photos.filter(p => p.l > p.h).length, legendes: r.legendes === 'toutes' ? total : r.legendes === 'quelques' ? 1 : 0, pieces: r.parPiece ? ['1', '2', '3', '4'] : [] },
    equipements: { presents: libelles(r, ['affiche']), absents: [] },
    note: r.avis ? r.note : null, avis: r.avis,
  }
}
/** Notes avant et après, et points de chaque changement (posés l'un après l'autre) */
export function notes(r: Reponses, photos: Photo[], b: Brouillon) {
  const f = faitsAvant(r, photos), avant = noter(f), points = {} as Record<Changement, number>
  let note = avant.score
  for (const c of CHANGEMENTS) {
    if (c === 'titre') f.titre = b.titres[0] ?? f.titre
    if (c === 'description') f.description = b.description
    if (c === 'photos') f.photos = { ...f.photos, pieces: [...new Set(b.photos.map(p => p.piece.toLowerCase()))] }
    if (c === 'legendes') f.photos = { ...f.photos, legendes: b.photos.filter(p => p.legende).length }
    if (c === 'equipements') f.equipements = { presents: libelles(r, ['affiche', 'oublie']), absents: [] }
    const n = noter(f).score
    points[c] = n - note
    note = n
  }
  return { avant, apres: noter(f), points }
}

/** Ce qui empêche encore l'envoi au client */
export function blocages(erreurs: string[], coches: Record<string, unknown>, mot: string | null): string[] {
  const reste = CHANGEMENTS.filter(c => coches[c] !== true).length
  return [...erreurs, ...(reste ? [`${reste} changement${reste > 1 ? 's' : ''} à relire et cocher`] : []), ...((mot ?? '').trim().length < 30 ? ['Ton mot au client'] : [])]
}
