// Un message, rempli pour un séjour précis : Mes messages et fiche voyageur
// (23 et 24/12/2026). Pur, testé dans compose.test.ts.
import { buildAutoFillMap, momentFillExtras, withGreetingName, type FillLogement } from './auto-fill'
import { MOMENT_BY_KEY, defaultTitleFor, type MomentKey, type MomentSetting, type Platform, type StayForMessages } from './sequence'
import { TEXTES, nettoyer, type Langue, type TexteHote } from './textes'

export type MessageTpl = { id: string; title: string; content: string; corps_en: string | null }
export type MessageCusto = { template_id: string; content: string | null; content_en: string | null; content_pt?: string | null }
export type MessageSources = { templates: MessageTpl[]; customizations: MessageCusto[]; settings: MomentSetting[]; hostFullName: string | null; textes?: TexteHote[] }
/** `fill` : écrit par l'app ; `trou` : reste à compléter. `k` : la variable, entre crochets */
export type Morceau = { t: 'text' | 'fill' | 'trou'; v: string; k?: string }
export type SejourMessage = Omit<StayForMessages, 'key'>
const PLATFORM_LABEL: Record<Platform, string | null> = { airbnb: 'Airbnb', booking: 'Booking.com', vrbo: 'Vrbo', direct: null }

/** Version réécrite en français seulement : l'anglais du catalogue ne dirait plus la même chose.
 *  Ancien réglage de l'hôte (avant le 24/12/2026) : modèle choisi ou réécrit. Il garde son texte. */
function ancienTexte(src: MessageSources, moment: MomentKey, platform: Platform): { fr: string; en: string | null; pt: string | null } | null {
  const chosen = src.settings.find(x => x.moment === moment)?.template_id
  const byTitle = (t: string) => src.templates.find(x => x.title === t)
  const choisi = chosen ? src.templates.find(x => x.id === chosen) : undefined
  const t = choisi ?? byTitle(defaultTitleFor(moment, platform)) ?? byTitle(MOMENT_BY_KEY[moment].titles[0])
  if (!t) return null
  const c = src.customizations.find(x => x.template_id === t.id)
  if (!choisi && !c) return null
  return { fr: c?.content?.trim() || nettoyer(t.content), en: c?.content_en?.trim() || (t.corps_en && !c?.content?.trim() ? nettoyer(t.corps_en) : null), pt: c?.content_pt?.trim() || null }
}

/** Texte brut d'un message (avec ses crochets), dans chaque langue écrite */
export function textesDe(src: MessageSources, cle: string, platform: Platform): Record<Langue, string | null> | null {
  const ligne = src.textes?.find(x => x.cle === cle)
  const base = cle in MOMENT_BY_KEY ? ancienTexte(src, cle as MomentKey, platform) ?? { ...TEXTES[cle as MomentKey], pt: null } : null
  if (!ligne && !base) return null
  return { fr: ligne?.contenu?.trim() || base?.fr || '', en: ligne?.contenu_en?.trim() || base?.en || null, pt: ligne?.contenu_pt?.trim() || base?.pt || null }
}

const jour = (iso: string, lang: Langue) => new Date(iso + 'T12:00:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'pt' ? 'pt-PT' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/ 1 /, lang === 'fr' ? ' 1er ' : ' 1 ')
const heure = (v: string) => { const m = v.match(/^(\d{1,2}):(\d{2})(:\d{2})?$/); return m ? `${Number(m[1])} h${m[2] === '00' ? '' : ` ${m[2]}`}` : v }

/** Comment on entre : la phrase de l'hôte, avec le code s'il ne l'a pas écrit lui-même */
export function entree(l: FillLogement | null, lang: Langue): string | null {
  const phrase = l?.infos_pratiques?.acces_instructions?.trim() || '', code = (l?.code_acces || l?.infos_pratiques?.acces_code || '').trim()
  const suite = code && !phrase.includes(code) ? (lang === 'en' ? `Access code: ${code}` : lang === 'pt' ? `Código de acesso: ${code}` : `Code d'accès : ${code}`) : ''
  return [phrase, suite].filter(Boolean).join('\n') || null
}

const OU_AVIS: Record<Langue, [string, string]> = { fr: ['sur', 'en réponse à ce message'], en: ['on', 'by replying to this message'], pt: ['no', 'respondendo a esta mensagem'] }

/** Valeurs connues pour un séjour, par variable en minuscules. Sans séjour : seulement le logement et l'hôte. */
export function valeurs(stay: SejourMessage | null, logement: FillLogement | null, hote: string | null, cote: 'arrivee' | 'depart', lang: Langue): Record<string, string> {
  const map: Record<string, string> = {
    ...buildAutoFillMap(logement ?? (stay ? { nom: stay.logementNom } : null), stay ? { locataire_prenom: stay.prenom, date_arrivee: stay.dateArrivee, date_depart: stay.dateDepart } : null, hote),
    ...momentFillExtras(logement, cote, stay ? PLATFORM_LABEL[stay.platform] : null),
  }
  if (hote) map['[ton prénom]'] = map['[prénom hôte]']
  if (logement?.heure_depart) map['[heure de départ]'] = logement.heure_depart
  if (lang === 'fr') for (const k of Object.keys(map)) if (/heure/.test(k)) map[k] = heure(map[k])
  if (stay) {
    map["[jour d'arrivée]"] = jour(stay.dateArrivee, lang)
    map['[jour de départ]'] = jour(stay.dateDepart, lang)
    const p = PLATFORM_LABEL[stay.platform]
    map['[où laisser un avis]'] = p ? `${OU_AVIS[lang][0]} ${p}` : OU_AVIS[lang][1]
  }
  const e = entree(logement, lang)
  if (e) map['[comment on entre]'] = e
  return map
}

export function remplir(brut: string, map: Record<string, string>): Morceau[] {
  return withGreetingName(brut).split(/(\[[^\]]+\])/).filter(Boolean).map((v): Morceau => {
    if (!/^\[[^\]]+\]$/.test(v)) return { t: 'text', v }
    const auto = map[v.toLowerCase().replace(/’/g, "'")]
    return auto ? { t: 'fill', v: auto, k: v } : { t: 'trou', v, k: v }
  })
}
export const trousDe = (m: Morceau[]) => [...new Set(m.filter(x => x.t === 'trou').map(x => x.v))]
export const texteDe = (m: Morceau[]) => m.map(x => x.v).join('')

/** De quel côté du séjour tombe un message : « [Heure] » n'y veut pas dire la même chose */
export function coteDe(src: Pick<MessageSources, 'textes'>, cle: string): 'arrivee' | 'depart' {
  return MOMENT_BY_KEY[cle as MomentKey]?.from ?? src.textes?.find(x => x.cle === cle)?.ancrage ?? 'arrivee'
}

export function composer(src: MessageSources, cle: string, stay: SejourMessage, logement: FillLogement | null, lang: Langue): { morceaux: Morceau[]; texte: string; trous: string[]; langues: Langue[] } | null {
  const t = textesDe(src, cle, stay.platform)
  if (!t) return null
  const l: Langue = t[lang] ? lang : 'fr'
  const morceaux = remplir(t[l] ?? '', valeurs(stay, logement, src.hostFullName, coteDe(src, cle), l))
  return { morceaux, texte: texteDe(morceaux), trous: trousDe(morceaux), langues: (['fr', 'en', 'pt'] as const).filter(x => !!t[x]) }
}
