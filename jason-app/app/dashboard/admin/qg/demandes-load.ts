import 'server-only'

// QG : chargement des demandes d'hôtes et de ce qu'il faut pour les traiter
// (état de chaque envoi, pros à qui les transmettre). Service role, appelé
// par page.tsx après la vérification du rôle admin.

import { getServiceClient } from '@/lib/supabase/service'
import { describeAcquisition, type Acquisition } from '@/lib/acquisition/rules'
import { listProsChoix } from '@/lib/demandes/send'
import type { ProChoix } from '@/lib/demandes/admin'
import type { DemandeMetier, EnvoiPro } from '@/lib/demandes/rules'
import { statutsChezLesPros } from '@/lib/demandes/suite-serveur'
import { COLONNES_SUITE, suiteQG, type DemandeSuite, type SuiteQG } from '@/lib/demandes/suite'

export interface EtapeQG { texte: string; quand: string; attente?: boolean }

/** Ce qui part au navigateur : jamais le message de l'hôte. Son nom et ses
 *  coordonnées oui, dans la fiche seulement (demande de Jason, 28/12/2026) */
export interface DemandeQG {
  id: string
  metier: DemandeMetier
  ville: string
  etablissement: string | null
  logement: string | null
  quand: string | null
  frequence: string | null
  budget: string | null
  sent_to: EnvoiPro[]
  recue: string
  nom: string
  email: string
  telephone: string | null
  provenance: string
  note: string
  suite: SuiteQG
  parcours: EtapeQG[]
  /** Autres villes du même envoi (demande en plusieurs villes, migration 168) */
  autresVilles: string[]
}

export interface DemandesQGData {
  demandes: DemandeQG[]
  pros: Record<DemandeMetier, ProChoix[]>
  /** Migration 247 appliquée : attendre un pro, rouvrir, rangement tout seul */
  suiteOk: boolean
  error: string | null
}

const BASE_COLS = 'id, metier, ville, etablissement, logement, quand, frequence, budget, nom, email, telephone, acquisition, groupe, admin_note'
/** Avant la migration 247 */
const SANS_247 = COLONNES_SUITE.split(', ').filter(c => !['relance_hote2_at', 'relance_pro_at', 'pro_reponse', 'pro_reponse_at', 'classee_at', 'admin_attente_at', 'rouverte_at'].includes(c)).join(', ')
const PROS: Record<DemandeMetier, string> = { photographe: 'photographers', menage: 'cleaners', depannage: 'depannage_pros' }

type Row = DemandeSuite & {
  id: string; metier: DemandeMetier; ville: string; etablissement: string | null; logement: string | null; quand: string | null; frequence: string | null
  budget: string | null; nom: string | null; email: string; telephone: string | null; acquisition: Acquisition | null; groupe: string | null; admin_note: string | null
}

const TZ = 'Europe/Paris'
const leJour = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' })
const recueTxt = (iso: string, now: Date) => {
  const cle = (d: Date) => Date.parse(d.toLocaleDateString('sv-SE', { timeZone: TZ }))
  const n = Math.round((cle(now) - cle(new Date(iso))) / 86_400_000)
  return n <= 0 ? 'Reçue aujourd’hui' : n === 1 ? 'Reçue hier' : `Reçue il y a ${n} jours`
}

export async function loadDemandesQG(now = new Date()): Promise<DemandesQGData> {
  const db = getServiceClient()
  let suiteOk = true
  const lire = (cols: string) => db.from('demandes_hotes').select(cols).order('created_at', { ascending: false }).limit(600)
  let res = await lire(`${BASE_COLS}, ${COLONNES_SUITE}`)
  if (res.error && /relance_hote2_at|relance_pro_at|pro_reponse|classee_at|admin_attente_at|rouverte_at/.test(res.error.message)) {
    suiteOk = false
    res = await lire(`${BASE_COLS}, ${SANS_247}`)
  }
  if (res.error) return { demandes: [], pros: { photographe: [], menage: [], depannage: [] }, suiteOk, error: 'Lecture des demandes impossible. Recharge la page dans un instant.' }
  const rows = ((res.data ?? []) as unknown as Row[]).map(r => ({ ...r, sent_to: r.sent_to ?? [] }))

  let statuts: Map<string, string>
  try { statuts = await statutsChezLesPros(rows) }
  catch { return { demandes: [], pros: { photographe: [], menage: [], depannage: [] }, suiteOk, error: 'Lecture des demandes impossible. Recharge la page dans un instant.' } }

  const [photographe, menage, depannage] = await Promise.all([listProsChoix('photographe'), listProsChoix('menage'), listProsChoix('depannage')])
  const noms = new Map([...photographe, ...menage, ...depannage].map(p => [p.id, p.nom]))
  // Noms des pros sollicités qui ont quitté l'annuaire depuis
  await Promise.all((Object.keys(PROS) as DemandeMetier[]).map(async metier => {
    const ids = [...new Set(rows.filter(r => r.metier === metier).flatMap(r => r.sent_to.map(s => s.id)))].filter(id => !noms.has(id))
    if (!ids.length) return
    const { data } = await db.from(PROS[metier]).select('id, full_name, pseudo').in('id', ids)
    for (const x of (data ?? []) as Array<{ id: string; full_name: string; pseudo: string | null }>) noms.set(x.id, x.pseudo || x.full_name)
  }))
  const nom = (id: string) => noms.get(id) ?? 'un pro parti de l’annuaire'

  const demandes = rows.map((r): DemandeQG => {
    const suite = suiteQG(r, statuts, now)
    const prov = describeAcquisition(r.acquisition)
    const parcours: EtapeQG[] = [{ texte: 'Demande reçue', quand: leJour(r.created_at) }]
    const vagues = new Map<string, string[]>()
    for (const s of r.sent_to) {
      const k = (s.at ?? r.last_round_at ?? r.created_at).slice(0, 13)
      vagues.set(k, [...(vagues.get(k) ?? []), nom(s.id)])
    }
    const dates = new Map(r.sent_to.map(s => { const iso = s.at ?? r.last_round_at ?? r.created_at; return [iso.slice(0, 13), iso] }))
    for (const [k, l] of [...vagues].sort((a, b) => a[0].localeCompare(b[0]))) parcours.push({ texte: `Envoyée à ${l.join(', ')}`, quand: leJour(dates.get(k)!) })
    for (const s of r.sent_to) {
      const st = s.contact_id ? statuts.get(s.contact_id) ?? 'nouvelle' : 'nouvelle'
      if (s.ecarte_at) parcours.push({ texte: `${nom(s.id)} ne s’en occupe plus`, quand: leJour(s.ecarte_at) })
      else if (st !== 'nouvelle') parcours.push({ texte: `Prise en charge par ${nom(s.id)}`, quand: st === 'gagnee' ? 'mission gagnée' : st === 'devis_envoye' ? 'devis envoyé' : st === 'perdue' ? 'notée perdue par le pro' : 'a dit « Je m’en occupe »' })
    }
    if (r.relance_hote_at) parcours.push({ texte: 'E-mail à l’hôte : « As-tu trouvé ? »', quand: leJour(r.relance_hote_at) })
    if (r.relance_hote2_at) parcours.push({ texte: 'Dernier rappel à l’hôte', quand: leJour(r.relance_hote2_at) })
    if (r.relance_pro_at) parcours.push({ texte: 'E-mail au pro : « Où en es-tu ? »', quand: leJour(r.relance_pro_at) })
    if (r.hote_reponse) parcours.push({ texte: r.hote_reponse === 'trouve' ? 'L’hôte a trouvé son pro' : r.hote_reponse === 'plus_besoin' ? 'L’hôte n’en a plus besoin' : 'L’hôte cherche encore', quand: r.hote_reponse_at ? leJour(r.hote_reponse_at) : '' })
    if (suite.zone !== 'fini') parcours.push({ texte: suite.texte, quand: suite.zone === 'toi' ? 'c’est à toi de jouer' : 'rien à faire pour toi', attente: true })
    else if (suite.issue !== 'trouve' && suite.issue !== 'plus_besoin') parcours.push({ texte: suite.texte, quand: leJour(new Date(suite.tri).toISOString()) })
    return {
      id: r.id, metier: r.metier, ville: r.ville, etablissement: r.etablissement, logement: r.logement, quand: r.quand, frequence: r.frequence, budget: r.budget,
      sent_to: r.sent_to, recue: recueTxt(r.created_at, now), nom: (r.nom ?? '').trim(), email: r.email, telephone: r.telephone, note: r.admin_note ?? '',
      provenance: prov.kind === 'inconnu' ? '' : prov.detail ? `${prov.label} · ${prov.detail}` : prov.label,
      suite, parcours, autresVilles: r.groupe ? rows.filter(x => x.id !== r.id && x.groupe === r.groupe).map(x => x.ville) : [],
    }
  })
  return { demandes, pros: { photographe, menage, depannage }, suiteOk, error: null }
}
