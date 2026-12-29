// Suivi d'un client « Annonces Airbnb » : ce qu'il a fait sur Airbnb, ses demandes,
// les notes de Jason et qui doit agir. Module pur, testé (suivi.test.ts).
import { addDaysIso, parisToday } from '@/lib/stripe/deposit-window'
import { AIRBNB_HOTE, jourDuPoint, limiteLivraison, ouvre } from './regles'

export const ETAPES_CLIENT = { compte: 'Compte Airbnb créé', annonce: 'Annonce créée et calendrier bloqué', cohote: 'Invitation co-hôte envoyée' } as const
export type EtapeClient = keyof typeof ETAPES_CLIENT
export interface Demande { id: string; de: 'client' | 'jason' | 'remarque'; texte: string; at: string; fait_at: string | null; reponse: string | null; repondu_at: string | null }
export interface Suivi { etapes: Partial<Record<EtapeClient, string>>; demandes: Demande[]; notes: string; relance_at: string | null }
export const DEMANDE_MAX = 1500
export const DEMANDES_MAX = 60

const texte = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '')
const date = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null)

/** Une refonte part d'une annonce existante : seule l'invitation reste à faire */
export const etapesClient = (creation: boolean): EtapeClient[] => (creation ? ['compte', 'annonce', 'cohote'] : ['cohote'])

export function lireSuivi(v: unknown): Suivi {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, e = (o.etapes && typeof o.etapes === 'object' ? o.etapes : {}) as Record<string, unknown>
  const etapes: Suivi['etapes'] = {}
  for (const k of Object.keys(ETAPES_CLIENT) as EtapeClient[]) { const d = date(e[k]); if (d) etapes[k] = d }
  const demandes = (Array.isArray(o.demandes) ? o.demandes : []).flatMap((x): Demande[] => {
    const d = (x ?? {}) as Record<string, unknown>, t = texte(d.texte, DEMANDE_MAX), at = date(d.at)
    return t && at && typeof d.id === 'string' ? [{ id: d.id, de: d.de === 'jason' || d.de === 'remarque' ? d.de : 'client', texte: t, at, fait_at: date(d.fait_at), reponse: texte(d.reponse, DEMANDE_MAX) || null, repondu_at: date(d.repondu_at) }] : []
  })
  return { etapes, demandes, notes: texte(o.notes, 5000), relance_at: date(o.relance_at) }
}

export type Changement =
  | { type: 'etape'; cle: EtapeClient; fait: boolean }
  | { type: 'demande'; texte: string }
  | { type: 'traiter'; id: string; fait: boolean }
  | { type: 'repondre'; id: string; texte: string }
  /** Jason écrit le premier : visible sur la page du client, rien à régler */
  | { type: 'remarque'; texte: string }
  | { type: 'notes'; notes: string }

/** Applique un changement, ou dit pourquoi c'est refusé */
export function changerSuivi(s: Suivi, c: Changement, qui: 'client' | 'jason', at: string, id: string): Suivi | { erreur: string } {
  if (c.type === 'etape' && Object.hasOwn(ETAPES_CLIENT, c.cle)) {
    const etapes = { ...s.etapes }
    if (c.fait) etapes[c.cle] ??= at; else delete etapes[c.cle]
    return { ...s, etapes }
  }
  if (c.type === 'demande') {
    const t = texte(c.texte, DEMANDE_MAX)
    if (t.length < 3) return { erreur: 'Écris ta demande.' }
    if (s.demandes.length >= DEMANDES_MAX) return { erreur: 'Il y a déjà beaucoup de demandes. Écris à contact@guidhote.fr.' }
    return { ...s, demandes: [...s.demandes, { id, de: qui, texte: t, at, fait_at: null, reponse: null, repondu_at: null }] }
  }
  if (qui === 'jason' && c.type === 'remarque') {
    const t = texte(c.texte, DEMANDE_MAX)
    if (t.length < 3) return { erreur: 'Écris ta remarque.' }
    if (s.demandes.length >= DEMANDES_MAX) return { erreur: 'Il y a trop de messages sur cette commande. Écris-lui par e-mail.' }
    return { ...s, demandes: [...s.demandes, { id, de: 'remarque', texte: t, at, fait_at: at, reponse: null, repondu_at: null }] }
  }
  if (qui === 'jason' && c.type === 'repondre') {
    const t = texte(c.texte, DEMANDE_MAX), d = s.demandes.find(x => x.id === c.id)
    if (!d || d.de !== 'client') return { erreur: 'Cette demande n’existe plus.' }
    if (t.length < 3) return { erreur: 'Écris ta réponse.' }
    return { ...s, demandes: s.demandes.map(x => (x === d ? { ...x, reponse: t, repondu_at: at, fait_at: at } : x)) }
  }
  if (qui === 'jason' && c.type === 'traiter') return { ...s, demandes: s.demandes.map(d => (d.id === c.id ? { ...d, fait_at: c.fait ? at : null } : d)) }
  if (qui === 'jason' && c.type === 'notes') return { ...s, notes: texte(c.notes, 5000) }
  return { erreur: 'Action inconnue.' }
}

export const enAttente = (s: Suivi) => s.demandes.filter(d => !d.fait_at).length

export interface Etat { creation: boolean; statut: string; paye_at: string; recu_at: string | null; livre_at: string | null; feu_vert_at: string | null; en_ligne_at: string | null; retractation_at: string | null; invitation_at: string | null; point_at: string | null }
export type Cle = 'finie' | 'point' | 'remboursee' | 'rembourser' | 'demande' | 'message' | 'photos' | 'preparer' | 'relire' | 'valider' | EtapeClient | 'ligne'
const CHEZ_LUI: Cle[] = ['photos', 'valider', 'compte', 'annonce', 'cohote']

/** La seule chose qui compte maintenant, et chez qui */
export function prochaineAction(r: Etat, s: Suivi, jour: string): { qui: 'toi' | 'client' | null; cle: Cle } {
  const manque = etapesClient(r.creation).find(k => !s.etapes[k])
  const cle: Cle = r.statut === 'remboursee' ? 'remboursee' : r.retractation_at ? 'rembourser' : enAttente(s) ? 'demande'
    : r.livre_at && !r.point_at && jour >= jourDuPoint(r.livre_at) ? 'point' : r.en_ligne_at || r.point_at ? 'finie' : r.creation && !r.invitation_at && manque ? 'message'
      : r.statut === 'attend_client' ? 'photos' : r.statut === 'a_preparer' ? 'preparer' : r.statut === 'a_relire' ? 'relire'
        : !r.feu_vert_at ? 'valider' : manque ?? 'ligne'
  return { qui: cle === 'finie' || cle === 'remboursee' ? null : CHEZ_LUI.includes(cle) ? 'client' : 'toi', cle }
}

const jours = (de: string, a: string) => Math.round((Date.parse(a) - Date.parse(de)) / 86400_000)
const jourDe = (iso: string) => parisToday(new Date(iso))
/** Jours sans nouvelles à partir desquels un client est signalé */
export const PATIENCE = 3
/** Retard de Jason (délai promis dépassé) ou client sans réponse. null : tout va bien */
export function retard(r: Etat, s: Suivi, jour: string): { qui: 'toi' | 'client'; jours: number } | null {
  const a = prochaineAction(r, s, jour)
  if (!a.qui || a.cle === 'rembourser') return null
  if (r.recu_at && !r.livre_at) { const n = jours(limiteLivraison(r.recu_at), jour); if (n > 0) return { qui: 'toi', jours: n } }
  if (a.cle === 'ligne') {
    // 3 jours ouvrés promis après l'invitation
    let j = jourDe([r.feu_vert_at!, s.etapes.cohote ?? r.feu_vert_at!].sort().pop()!)
    for (let n = 0; n < 3;) { j = addDaysIso(j, 1); if (ouvre(j)) n++ }
    const n = jours(j, jour)
    return n > 0 ? { qui: 'toi', jours: n } : null
  }
  if (a.qui !== 'client') return null
  const dates = a.cle === 'photos' ? [r.paye_at] : a.cle === 'valider' ? [r.livre_at] : [r.feu_vert_at, r.invitation_at, ...Object.values(s.etapes)]
  const depuis = dates.filter((x): x is string => !!x).sort().pop()
  const n = depuis ? jours(jourDe(depuis), jour) : 0
  return n >= PATIENCE ? { qui: 'client', jours: n } : null
}
/** Une relance par jour au plus */
export const peutRelancer = (r: Etat, s: Suivi, jour: string) => prochaineAction(r, s, jour).qui === 'client' && (!s.relance_at || jourDe(s.relance_at) < jour)

/** Numéro donné par le client, facultatif : null si vide, undefined s'il est faux */
export function lireTelephone(v: unknown): string | null | undefined {
  const t = typeof v === 'string' ? v.replace(/[^\d+().\s-]/g, '').trim() : ''
  if (!t) return typeof v === 'string' && v.trim() ? undefined : null
  const n = t.replace(/\D/g, '').length
  return n >= 9 && n <= 15 && t.length <= 25 ? t : undefined
}

// ─── Lien de parrainage de Jason (privé : admin et messages, jamais sur le site) ───

/** Adresse Airbnb en https, sinon null */
export function lireParrainage(v: unknown): string | null {
  try {
    const u = new URL(String(v ?? '').trim())
    return u.protocol === 'https:' && !u.username && !u.port && /^(www\.)?(airbnb\.(fr|com|pt|es|it|de|be|ch|co\.uk)|abnb\.me)$/.test(u.hostname) && u.href.length <= 400 ? u.href : null
  } catch { return null }
}
/** Mention demandée par Airbnb à celui qui parraine */
export const MENTION_PARRAINAGE = 'C’est mon lien de parrainage : Airbnb peut me verser une prime si tu deviens hôte.'
/** Met ou retire le lien de parrainage sans toucher au reste du message, même modifié */
export function avecParrainage(message: string, lien: string, oui: boolean): string {
  const sans = message.replace(`\n\n${MENTION_PARRAINAGE}`, '').split(lien).join(AIRBNB_HOTE)
  if (!oui || !sans.includes(AIRBNB_HOTE)) return sans
  return sans.split('\n\n').flatMap(p => (p.includes(AIRBNB_HOTE) ? [p.split(AIRBNB_HOTE).join(lien), MENTION_PARRAINAGE] : [p])).join('\n\n')
}
