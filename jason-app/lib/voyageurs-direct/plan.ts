// Trouver des voyageurs : la semaine de l'hôte, trois petites choses au plus
// (25/12/2026). Pur, testé dans plan.test.ts.
import { canalDuSejour, estDirect, type Suivi } from '@/lib/voyageurs/fiche'
import { diffDays, shiftDay } from '@/lib/calendar/stays'
import { lundiDe } from './nuits'
import { peutPublier } from './groupes'

export interface ActionFaite { type: 'groupe' | 'voyageur'; groupId: string | null; voyageurId: string | null; logementId: string | null; du: string | null; au: string | null; jour: string }
export interface Ancien { id: string; prenom: string; nom: string; contact: boolean; sejours: number; logement: string | null; arrivee: string; depart: string }

export interface VoyageurLu {
  id: string; prenom: string | null; nom: string | null; source: string | null; bloque?: boolean | null
  email: string | null; telephone: string | null; suivi: Suivi | null
  sejours: Array<{ id: string; logement: string | null; date_arrivee: string | null; date_depart: string | null; contrat_plateforme: string | null; annule_at?: string | null }>
}

/** Pas deux messages à la même personne en moins de trois mois */
const PAUSE_ANCIEN = 90
/** Venus en direct, déjà repartis, et à qui l'hôte peut encore écrire. Jamais ceux d'une plateforme ni d'origine inconnue. */
export function anciensAInviter(voyageurs: VoyageurLu[], today: string): Ancien[] {
  const out: Ancien[] = []
  for (const v of voyageurs) {
    if (v.bloque || v.suivi?.jamais || !v.prenom?.trim()) continue
    if (Object.values(v.suivi?.bilans ?? {}).some(b => b.avis === 'non')) continue
    if (v.suivi?.invite_le && diffDays(v.suivi.invite_le, today) < PAUSE_ANCIEN) continue
    const s = v.sejours.filter(x => !x.annule_at && x.date_arrivee && x.date_depart)
    if (s.some(x => x.date_depart! >= shiftDay(today, -13))) continue
    const directs = s.filter(x => estDirect(canalDuSejour(x.contrat_plateforme, v.source))).sort((a, b) => b.date_depart!.localeCompare(a.date_depart!))
    if (!directs.length) continue
    out.push({ id: v.id, prenom: v.prenom.trim(), nom: (v.nom ?? '').trim(), contact: !!(v.email || v.telephone), sejours: directs.length, logement: directs[0].logement, arrivee: directs[0].date_arrivee!, depart: directs[0].date_depart! })
  }
  return out.sort((a, b) => Number(b.contact) - Number(a.contact) || b.sejours - a.sejours || b.depart.localeCompare(a.depart))
}

export type Etape = { cle: string; type: 'voyageur' | 'groupe'; id: string; fait: boolean; rejoint?: boolean }

/** Deux groupes Facebook d'abord, puis au plus un ancien voyageur, chaque semaine (Jason, 30/12/2026 : « c'est les groupes qu'il faut mettre en avant ») */
export function planSemaine(o: { actions: ActionFaite[]; anciens: Array<{ id: string }>; rejoints: string[]; proposes: string[]; today: string; premierPas: boolean }): Etape[] {
  const lundi = lundiDe(o.today)
  const semaine = o.actions.filter(a => a.jour >= lundi)
  const faits = [...new Map(semaine.map(a => { const id = (a.type === 'groupe' ? a.groupId : a.voyageurId) ?? ''; return [`${a.type}:${id}`, { cle: `${a.type}:${id}`, type: a.type, id, fait: true } as Etape] })).values()].filter(e => e.id)
  const vus = new Set(faits.map(f => f.cle))
  const dernier = new Map<string, string>()
  for (const a of o.actions) if (a.type === 'groupe' && a.groupId && (dernier.get(a.groupId) ?? '') < a.jour) dernier.set(a.groupId, a.jour)

  const out = [...faits]
  const place = () => out.length < (o.premierPas ? 1 : 3)
  // Ses groupes d'abord, puis un groupe à découvrir
  const pris = new Set(o.rejoints)
  const file = [...o.rejoints.map(id => ({ id, rejoint: true })), ...o.proposes.filter(id => !pris.has(id)).map(id => ({ id, rejoint: false }))].filter(g => peutPublier(dernier.get(g.id), o.today) && !vus.has(`groupe:${g.id}`))
  let nG = faits.filter(f => f.type === 'groupe').length
  for (const g of file) { if (nG >= 2 || !place()) break; out.push({ cle: `groupe:${g.id}`, type: 'groupe', id: g.id, fait: false, rejoint: g.rejoint }); nG++ }
  if (!o.premierPas && !faits.some(f => f.type === 'voyageur') && o.anciens[0] && place()) out.push({ cle: `voyageur:${o.anciens[0].id}`, type: 'voyageur', id: o.anciens[0].id, fait: false })
  return out
}

/** Dernière publication de chaque groupe */
export function dernieres(actions: ActionFaite[]): Record<string, string> {
  const o: Record<string, string> = {}
  for (const a of actions) if (a.type === 'groupe' && a.groupId && (o[a.groupId] ?? '') < a.jour) o[a.groupId] = a.jour
  return o
}

export const TROUVE = [
  { v: 'groupe', t: 'Groupe Facebook' }, { v: 'bouche', t: 'Bouche à oreille' }, { v: 'google', t: 'Google' }, { v: 'ancien', t: 'Déjà venu' }, { v: 'inconnu', t: 'Je ne sais pas' },
] as const
export type Trouve = (typeof TROUVE)[number]['v']
export const estTrouve = (v: unknown): v is Trouve => TROUVE.some(t => t.v === v)

export interface SejourDirect { id: string; prenom: string; source: string | null; plateforme: string | null; trouve: string | null; cree: string }
/** Ce que l'hôte a répondu, et le séjour direct récent sur lequel il reste à demander */
export function provenance(sejours: SejourDirect[], today: string): { barres: Array<{ v: Trouve; t: string; n: number }>; question: { id: string; prenom: string } | null } {
  const directs = sejours.filter(s => estDirect(canalDuSejour(s.plateforme, s.source)))
  const valeur = (s: SejourDirect): Trouve | null => (estTrouve(s.trouve) ? s.trouve : s.source === 'recommandation' ? 'bouche' : null)
  const n = new Map<Trouve, number>()
  for (const s of directs) { const v = valeur(s); if (v && v !== 'inconnu') n.set(v, (n.get(v) ?? 0) + 1) }
  const q = directs.filter(s => !valeur(s) && s.prenom && diffDays(s.cree, today) <= 90).sort((a, b) => b.cree.localeCompare(a.cree))[0]
  return { barres: TROUVE.filter(t => n.has(t.v)).map(t => ({ ...t, n: n.get(t.v)! })).sort((a, b) => b.n - a.n), question: q ? { id: q.id, prenom: q.prenom } : null }
}
