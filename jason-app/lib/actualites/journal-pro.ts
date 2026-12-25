// Le journal d'un métier (25/12/2026, maquette validée par Jason) : photographe,
// ménage, dépannage. Même page que le journal de l'hôte, autre composition :
// la grande nouvelle parle toujours du métier, « Chez tes clients » reprend des
// nouvelles des hôtes, l'administratif passe après. Pur et testé.
import { concernsAudience } from './audience'
import { lireDetail, type MetierJournal } from './detail'
import { composerJournal, reunirSujets, type ActuBrute, type Nouvelle, type RubriquePro } from './journal'

export const RUBRIQUES_PRO: RubriquePro[] = ['Ton métier', 'Chez tes clients', 'Ton entreprise']
export const TITRES_PRO: Record<MetierJournal, string> = { photographe: 'Le journal du photographe', menage: 'Le journal du ménage', depannage: 'Le journal du dépannage' }

type Actu = ActuBrute & { audience?: unknown }
const DU_METIER = ['photo-video', 'menage']
const DE_L_ENTREPRISE = ['entreprise', 'fiscalite']
/** Nouvelles des hôtes utiles à un pro : ce qui bouge chez ses clients, jamais leurs impôts */
const DES_CLIENTS = ['plateformes', 'marche']
const JOUR = 86_400_000
const dateDe = (a: ActuBrute) => a.published_at ?? a.created_at

/** La nouvelle telle que ce métier doit la lire, ou `null` si elle ne le concerne pas */
export function versionPro(a: Actu, metier: MetierJournal): ActuBrute | null {
  const d = lireDetail(a.detail), v = d?.pros?.[metier]
  const pourLui = concernsAudience(a, metier), pourHotes = concernsAudience(a, 'hote')
  if (v) {
    return {
      ...a, title: v.titre ?? a.title, fait: v.texte ?? a.fait ?? a.summary, action: v.action, detail: v, fiche: null,
      rubrique: v.message ? 'Ton métier' : rubrique(a, pourHotes, pourLui),
      deadline_date: v.date_texte ? a.deadline_date : null, deadline_texte: v.date_texte, deadline_note: v.date_note,
    }
  }
  if (pourHotes) {
    // Écrite pour un hôte : ni « ce que tu fais », ni date, ni « ça te concerne »
    if (!pourLui && (!DES_CLIENTS.includes(a.category) || a.ville)) return null
    return { ...a, action: null, fiche: null, deadline_date: null, rubrique: 'Chez tes clients', pourHotes: true, detail: d ? { ...d, oui: null, non: null, etapes: [], date: null, message: null, pros: null } : null }
  }
  return pourLui ? { ...a, fiche: null, rubrique: rubrique(a, false, true) } : null
}

function rubrique(a: Actu, pourHotes: boolean, pourLui: boolean): RubriquePro {
  if (pourLui && !pourHotes && Array.isArray(a.audience) && a.audience.length === 1) return 'Ton métier'
  if (pourLui && DU_METIER.includes(a.category)) return 'Ton métier'
  return DE_L_ENTREPRISE.includes(a.category) ? 'Ton entreprise' : 'Chez tes clients'
}

/** Toutes les nouvelles d'un métier, de la plus récente à la plus ancienne */
export function listePro(actus: Actu[], metier: MetierJournal): ActuBrute[] {
  return reunirSujets(actus.map(a => versionPro(a, metier)).filter((a): a is ActuBrute => !!a)).sort((x, y) => dateDe(y).localeCompare(dateDe(x)))
}

/** Une nouvelle avec un message à envoyer garde la une jusqu'à deux mois */
const UNE_MAX = 60 * JOUR
const COTE_MAX = 45 * JOUR
/** Dates affichées au moins, même lointaines */
export const DATES_MIN_PRO = 5

/**
 * L'ordre du journal : la une (du métier, avec un message à envoyer de
 * préférence), puis une nouvelle du métier plus récente s'il y en a une, la
 * dernière des clients, la dernière de l'entreprise, puis le reste par date.
 */
export function composerJournalPro(liste: ActuBrute[], opts: { gardees: Set<string>; maintenant: number }): Nouvelle[] {
  const n = composerJournal(liste, { gratuit: false, gardees: opts.gardees, adresses: [], maintenant: opts.maintenant })
  const metier = n.filter(x => x.rubrique === 'Ton métier')
  const une = metier.find(x => x.detail?.message && opts.maintenant - Date.parse(x.date) < UNE_MAX) ?? metier[0] ?? n[0]
  if (!une) return []
  const reste = n.filter(x => x !== une)
  // Écrite pour lui et récente de préférence, sinon la dernière de la rubrique
  const choisir = (r: RubriquePro) => {
    const l = reste.filter(x => x.rubrique === r)
    return l.find(x => x.detail && !x.pourHotes && opts.maintenant - Date.parse(x.date) < COTE_MAX) ?? l[0]
  }
  const cote = [metier.find(x => x !== une && x.date > une.date), choisir('Chez tes clients'), choisir('Ton entreprise')]
    .filter((x): x is Nouvelle => !!x).slice(0, 2)
  return [une, ...cote, ...reste.filter(x => !cote.includes(x))]
}
