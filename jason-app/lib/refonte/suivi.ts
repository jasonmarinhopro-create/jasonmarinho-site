// Suivi d'un client « Annonces Airbnb » : ce qu'il a fait sur Airbnb, ses demandes,
// les notes de Jason et qui doit agir. Module pur, testé (suivi.test.ts).
import { AIRBNB_HOTE } from './regles'

export const ETAPES_CLIENT = { compte: 'Compte Airbnb créé', annonce: 'Annonce créée et calendrier bloqué', cohote: 'Invitation co-hôte envoyée' } as const
export type EtapeClient = keyof typeof ETAPES_CLIENT
export interface Demande { id: string; de: 'client' | 'jason'; texte: string; at: string; fait_at: string | null }
export interface Suivi { etapes: Partial<Record<EtapeClient, string>>; demandes: Demande[]; notes: string }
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
    return t && at && typeof d.id === 'string' ? [{ id: d.id, de: d.de === 'jason' ? 'jason' : 'client', texte: t, at, fait_at: date(d.fait_at) }] : []
  })
  return { etapes, demandes, notes: texte(o.notes, 5000) }
}

export type Changement =
  | { type: 'etape'; cle: EtapeClient; fait: boolean }
  | { type: 'demande'; texte: string }
  | { type: 'traiter'; id: string; fait: boolean }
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
    return { ...s, demandes: [...s.demandes, { id, de: qui, texte: t, at, fait_at: null }] }
  }
  if (qui === 'jason' && c.type === 'traiter') return { ...s, demandes: s.demandes.map(d => (d.id === c.id ? { ...d, fait_at: c.fait ? at : null } : d)) }
  if (qui === 'jason' && c.type === 'notes') return { ...s, notes: texte(c.notes, 5000) }
  return { erreur: 'Action inconnue.' }
}

export const enAttente = (s: Suivi) => s.demandes.filter(d => !d.fait_at).length

interface Etat { creation: boolean; statut: string; feu_vert_at: string | null; en_ligne_at: string | null; retractation_at: string | null; invitation_at: string | null; recu_at: string | null }
/** Ce qui bloque la commande maintenant, et chez qui */
export function prochaineAction(r: Etat, s: Suivi): { qui: 'toi' | 'client' | null; texte: string } {
  const n = enAttente(s), manque = etapesClient(r.creation).find(k => !s.etapes[k])
  if (r.statut === 'remboursee') return { qui: null, texte: 'Commande remboursée, rien à faire.' }
  if (r.retractation_at) return { qui: 'toi', texte: 'Le client a changé d’avis : rembourse-le.' }
  if (n) return { qui: 'toi', texte: n > 1 ? `Réponds à ses ${n} demandes.` : 'Réponds à sa demande.' }
  if (r.creation && !r.invitation_at && manque && !r.en_ligne_at) return { qui: 'toi', texte: 'Envoie-lui le message pour créer son compte et t’inviter.' }
  if (r.statut === 'attend_client') return { qui: 'client', texte: 'Il doit envoyer ses réponses et ses photos.' }
  if (r.statut === 'a_preparer') return { qui: 'toi', texte: 'Prépare son annonce avec Claude.' }
  if (r.statut === 'a_relire') return { qui: 'toi', texte: 'Relis, écris ton mot, puis envoie-lui.' }
  if (r.en_ligne_at) return { qui: null, texte: 'Son annonce est en ligne.' }
  if (!r.feu_vert_at) return { qui: 'client', texte: 'Il doit regarder son rapport et le valider.' }
  if (manque) return { qui: 'client', texte: { compte: 'Il doit créer son compte Airbnb.', annonce: 'Il doit créer son annonce sur Airbnb.', cohote: 'Il doit t’inviter comme co-hôte.' }[manque] }
  return { qui: 'toi', texte: 'Accepte son invitation et mets son annonce en ligne.' }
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
