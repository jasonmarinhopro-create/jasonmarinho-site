// Un message de la séquence, rempli pour un séjour précis (fiche voyageur,
// 23/12/2026) : mêmes modèles, mêmes réglages et même remplissage que
// « Mes messages ». Pur, testé dans compose.test.ts.
import { buildAutoFillMap, momentFillExtras, withGreetingName, type FillLogement } from './auto-fill'
import { MOMENT_BY_KEY, defaultTitleFor, type MomentKey, type MomentSetting, type Platform, type StayForMessages } from './sequence'

export type MessageTpl = { id: string; title: string; content: string; corps_en: string | null }
export type MessageCusto = { template_id: string; content: string | null; content_en: string | null }
export type MessageSources = { templates: MessageTpl[]; customizations: MessageCusto[]; settings: MomentSetting[]; hostFullName: string | null }
/** `fill` : écrit par l'app ; `trou` : reste à compléter */
export type Morceau = { t: 'text' | 'fill' | 'trou'; v: string }
const PLATFORM_LABEL: Record<Platform, string | null> = { airbnb: 'Airbnb', booking: 'Booking.com', vrbo: 'Vrbo', direct: null }

export function modelePour(src: MessageSources, moment: MomentKey, platform: Platform): MessageTpl | null {
  const chosen = src.settings.find(x => x.moment === moment)?.template_id
  const byTitle = (t: string) => src.templates.find(x => x.title === t)
  return (chosen ? src.templates.find(x => x.id === chosen) : undefined) ?? byTitle(defaultTitleFor(moment, platform)) ?? byTitle(MOMENT_BY_KEY[moment].titles[0]) ?? null
}

export function composer(src: MessageSources, moment: MomentKey, stay: Omit<StayForMessages, 'key'>, logement: FillLogement | null, lang: 'fr' | 'en'): { morceaux: Morceau[]; texte: string; trous: string[]; anglais: boolean } | null {
  const t = modelePour(src, moment, stay.platform)
  if (!t) return null
  const c = src.customizations.find(x => x.template_id === t.id)
  const en = c?.content_en?.trim() || t.corps_en?.trim() || ''
  const brut = lang === 'en' && en ? en : c?.content?.trim() || t.content
  const map = {
    ...buildAutoFillMap(logement ?? { nom: stay.logementNom }, { locataire_prenom: stay.prenom, date_arrivee: stay.dateArrivee, date_depart: stay.dateDepart }, src.hostFullName),
    ...momentFillExtras(logement, MOMENT_BY_KEY[moment].from, PLATFORM_LABEL[stay.platform]),
  }
  const morceaux = withGreetingName(brut).split(/(\[[^\]]+\])/).filter(Boolean).map((v): Morceau => {
    if (!/^\[[^\]]+\]$/.test(v)) return { t: 'text', v }
    const auto = map[v.toLowerCase()]
    return auto ? { t: 'fill', v: auto } : { t: 'trou', v }
  })
  return { morceaux, texte: morceaux.map(x => x.v).join(''), trous: [...new Set(morceaux.filter(x => x.t === 'trou').map(x => x.v))], anglais: !!en }
}
