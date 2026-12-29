// Questionnaire du client, un écran par question (29/12/2026, Jason : « vraiment simple, comme Décris ton besoin »).
// Des réponses à toucher, un texte facultatif : `composer` en fait les phrases rangées dans la commande.
// Module pur, testé (questionnaire.test.ts).
import { PHOTOS_MIN, type EtatEquipement } from './regles'

export const GENRES = ['Appartement', 'Maison', 'Chambre chez moi', 'Autre'] as const
export const ENTREES = ['Boîte à clés', 'Serrure connectée', 'Je les accueille', 'Quelqu’un les accueille'] as const
export const HEURES = ['14 h', '15 h', '16 h', '17 h', '18 h'] as const
export const NUMEROS = [['oui', 'Je l’ai'], ['demande', 'Je l’ai demandé'], ['inconnu', 'Je ne sais pas']] as const

/** Pastilles à toucher, par question */
export const PUCES = {
  autour: ['Centre-ville', 'Gare', 'Métro ou tram', 'Commerces', 'Restaurants', 'Plage', 'Pistes de ski', 'Nature'],
  pieces: ['Lit de 160', 'Lit de 140', 'Lits simples', 'Canapé-lit', 'Lit bébé', 'Balcon', 'Terrasse', 'Jardin', 'Piscine', 'Ascenseur'],
  public: ['Couples', 'Familles', 'Groupes d’amis', 'Salariés en déplacement', 'Télétravail', 'Sportifs'],
  regles: ['Non-fumeur', 'Pas de fête', 'Calme après 22 h', 'Animaux acceptés', 'Pas d’animaux'],
} as const
export type GroupePuces = keyof typeof PUCES

export interface Saisie {
  titre: string; description: string; note: string; avis: string
  genre: string; voyageurs: number; chambres: number; lits: number; sdb: number
  ville: string; autour: string[]; lieu: string
  pieces: string[]; couchages: string
  equipements: string[]; affiches: string[]
  entree: string; heure: string; arrivee: string
  public: string[]; atouts: string
  regles: string[]; reglesTexte: string
  nom: string; prix: string; nuits: string
  numero: '' | 'oui' | 'demande' | 'inconnu'; numeroValeur: string
  legendes: 'toutes' | 'quelques' | 'aucune' | ''; parPiece: 'oui' | 'non' | ''
}
export const VIDE: Saisie = {
  titre: '', description: '', note: '', avis: '', genre: '', voyageurs: 2, chambres: 1, lits: 1, sdb: 1, ville: '', autour: [], lieu: '', pieces: [], couchages: '',
  equipements: [], affiches: [], entree: '', heure: '', arrivee: '', public: [], atouts: '', regles: [], reglesTexte: '', nom: '', prix: '', nuits: '', numero: '', numeroValeur: '', legendes: '', parPiece: '',
}

export type Etape = 'annonce' | 'genre' | 'taille' | 'lieu' | 'pieces' | 'equipements' | 'affiches' | 'arrivee' | 'public' | 'regles' | 'nom' | 'numero' | 'photos' | 'envoi'
export const etapesDe = (creation: boolean): Etape[] => creation
  ? ['genre', 'taille', 'lieu', 'pieces', 'equipements', 'arrivee', 'public', 'regles', 'nom', 'numero', 'photos', 'envoi']
  : ['annonce', 'lieu', 'pieces', 'equipements', 'affiches', 'arrivee', 'public', 'regles', 'photos', 'envoi']
/** Étapes que le client peut passer sans rien écrire */
export const FACULTATIVES: Etape[] = ['equipements', 'affiches', 'regles', 'nom']

/** Ce qui manque pour quitter une étape, ou null */
export function manque(e: Etape, x: Saisie, photos: number): string | null {
  switch (e) {
    case 'annonce': return x.titre.trim() ? null : 'Copie le titre actuel de ton annonce.'
    case 'genre': return x.genre ? null : 'Touche une réponse.'
    case 'lieu': return x.ville.trim().length < 2 ? 'Écris la ville ou le quartier.' : x.autour.length || x.lieu.trim().length > 4 ? null : 'Touche au moins une chose à pied, ou écris-la.'
    case 'pieces': return x.pieces.length || x.couchages.trim().length > 4 ? null : 'Touche au moins un lit, ou décris-le.'
    case 'arrivee': return !x.entree ? 'Dis comment ils entrent.' : !x.heure ? 'Choisis une heure.' : null
    case 'public': return x.public.length || x.atouts.trim().length > 4 ? null : 'Touche au moins une réponse.'
    case 'numero': return !x.numero ? 'Touche une réponse.' : x.numero === 'oui' && x.numeroValeur.trim().length < 5 ? 'Recopie ton numéro.' : null
    case 'photos': return photos >= PHOTOS_MIN ? null : `Ajoute au moins ${PHOTOS_MIN} photos.`
    default: return null
  }
}

const phrase = (puces: string[], texte: string) => [puces.join(', '), texte.trim()].filter(Boolean).join('\n')
export const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`

/** Les réponses telles que `lireReponses` les attend */
export function composer(x: Saisie, creation: boolean, ids: string[]) {
  const etat = (id: string): EtatEquipement => !x.equipements.includes(id) ? 'non' : !creation && x.affiches.includes(id) ? 'affiche' : 'oublie'
  return {
    titre: x.titre, description: x.description, note: x.note, avis: x.avis, legendes: x.legendes || 'aucune', parPiece: x.parPiece === 'oui',
    lieu: [x.ville.trim(), x.autour.length ? `À pied : ${x.autour.join(', ')}` : '', x.lieu.trim()].filter(Boolean).join('\n'),
    couchages: phrase(x.pieces, x.couchages),
    arrivee: phrase([x.entree, x.heure ? `à partir de ${x.heure}` : ''].filter(Boolean), x.arrivee),
    voyageurs: phrase(x.public, x.atouts), regles: phrase(x.regles, x.reglesTexte),
    equipements: Object.fromEntries(ids.map(id => [id, etat(id)])),
    logement: creation ? { nom: x.nom, genre: x.genre, voyageurs: x.voyageurs, chambres: x.chambres, lits: x.lits, sdb: x.sdb, prix: x.prix, nuits: x.nuits, numero: x.numero, numeroValeur: x.numeroValeur } : null,
  }
}

/** Saisie gardée dans le navigateur : on ne reprend que les champs connus et de la bonne forme */
export function reprendre(brut: unknown): Saisie {
  const b = (brut && typeof brut === 'object' && !Array.isArray(brut) ? brut : {}) as Record<string, unknown>, r = { ...VIDE } as Record<string, unknown>
  for (const [k, v] of Object.entries(VIDE)) {
    const w = b[k]
    if (Array.isArray(v) ? Array.isArray(w) && w.every(y => typeof y === 'string') : typeof w === typeof v) r[k] = w
  }
  return r as unknown as Saisie
}
