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
export type Statut = 'attente_paiement' | 'attend_client' | 'a_preparer' | 'a_relire' | 'livree' | 'remboursee'

export const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`

/** `payees` : commandes de lancement payées et non remboursées */
export function offre(payees: number): { tarif: Tarif; prix: number; restantes: number } {
  const restantes = Math.max(0, PLACES - payees)
  const tarif: Tarif = restantes > 0 ? 'lancement' : 'normal'
  return { tarif, prix: PRIX[tarif], restantes }
}

/** Adresse propre de l'annonce, ou null */
export function lireLien(v: unknown): string | null {
  const m = String(v ?? '').trim().match(/^(?:https?:\/\/)?(?:[a-z-]+\.)?airbnb\.[a-z.]{2,6}\/rooms\/(?:plus\/)?(\d{3,25})(?:[/?#].*)?$/i)
  return m ? `https://www.airbnb.fr/rooms/${m[1]}` : null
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
  titre: string; description: string; lieu: string; couchages: string; arrivee: string; voyageurs: string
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

export function lireReponses(brut: unknown): { ok: true; r: Reponses } | { ok: false; erreur: string } {
  const b = obj(brut), eq = obj(b.equipements)
  const r: Reponses = {
    titre: txt(b.titre, 120), description: txt(b.description, 6000), lieu: txt(b.lieu, 2000), couchages: txt(b.couchages, 2000),
    arrivee: txt(b.arrivee, 1500), voyageurs: txt(b.voyageurs, 2000), equipements: {},
    legendes: b.legendes === 'toutes' || b.legendes === 'quelques' ? b.legendes : 'aucune',
    parPiece: b.parPiece === true, note: nombre(b.note, 5), avis: nombre(b.avis, 100_000),
  }
  if (!r.titre) return { ok: false, erreur: 'Copie le titre actuel de ton annonce.' }
  if (r.lieu.length < 10) return { ok: false, erreur: 'Dis où est le logement et ce qu’il y a à pied autour.' }
  if (r.couchages.length < 5) return { ok: false, erreur: 'Décris les pièces et les lits.' }
  if (r.arrivee.length < 5) return { ok: false, erreur: 'Dis comment tes voyageurs entrent.' }
  if (r.voyageurs.length < 5) return { ok: false, erreur: 'Dis qui vient chez toi et ce qu’ils aiment.' }
  for (const { id, label } of EQUIPEMENTS) {
    const v = eq[id]
    if (v !== 'affiche' && v !== 'oublie' && v !== 'non') return { ok: false, erreur: `Réponds pour l’équipement « ${label} ».` }
    r.equipements[id] = v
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
  anglais: { titre: string; texte: string }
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
  const x = obj(brut), en = obj(x.anglais)
  const b: Brouillon = {
    titres: liste(x.titres, 5, 120), description: txt(x.description, 3000),
    anglais: { titre: txt(en.titre, 120), texte: txt(en.texte, 3000) },
    photos: (Array.isArray(x.photos) ? x.photos : []).map(obj).map(p => ({ n: Number(p.n), legende: txt(p.legende, 200), piece: txt(p.piece, 60) })),
    aRefaire: liste(x.aRefaire, 12, 300),
    essentiel: (Array.isArray(x.essentiel) ? x.essentiel : []).map(obj).map(e => ({ titre: txt(e.titre, 60), texte: txt(e.texte, 200) })).filter(e => e.titre && e.texte).slice(0, 3),
    aVerifier: liste(x.aVerifier, 20, 300),
  }
  const erreurs: string[] = []
  if (b.titres.length < 5) erreurs.push(`Il faut 5 titres, il y en a ${b.titres.length}.`)
  for (const t of [...b.titres, b.anglais.titre]) if ([...t].length > TITRE_MAX) erreurs.push(`Titre trop long (${[...t].length} sur ${TITRE_MAX}) : « ${t} »`)
  if (b.description.length < 400) erreurs.push('La description fait moins de 400 caractères.')
  if (!b.anglais.titre || !b.anglais.texte) erreurs.push('La version anglaise est incomplète.')
  const vus = new Set(b.photos.map(p => p.n))
  if (b.photos.length !== nbPhotos || vus.size !== nbPhotos || b.photos.some(p => !Number.isInteger(p.n) || p.n < 1 || p.n > nbPhotos)) erreurs.push('Chaque photo doit apparaître une seule fois dans le nouvel ordre.')
  if (b.photos.some(p => !p.legende || !p.piece)) erreurs.push('Il manque une légende ou une pièce à une photo.')
  if (b.essentiel.length < 3) erreurs.push('Il faut les 3 changements qui comptent le plus.')
  if (/—/.test(JSON.stringify({ ...b, aVerifier: [] }))) erreurs.push('Un texte contient un tiret long.')
  return { b, erreurs }
}

// ─── Notes ────────────────────────────────────────────────────────────

export const CHANGEMENTS = ['titre', 'description', 'photos', 'legendes', 'equipements', 'anglais'] as const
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
