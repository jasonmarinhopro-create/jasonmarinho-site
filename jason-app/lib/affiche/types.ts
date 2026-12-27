// Une affiche de logement, telle qu'elle est enregistrée (table affiches,
// colonne data). Les anciennes affiches se lisent toujours : les champs
// ajoutés ensuite (style, pays) sont facultatifs. `decor` et `blanc`, écrits le
// 26/12/2026 pendant une journée, ne servent plus (`blanc` devient le style).
export type Regle = 'no-smoking' | 'quiet-hours' | 'no-parties' | 'no-pets' | 'pets-ok' | 'no-shoes' | 'recycling' | 'lock-up' | 'save-water'
export type Style = 'couleur' | 'doux' | 'blanc'
export interface Bloc { enabled: boolean; text?: string; name?: string; phone?: string; time?: string; url?: string }
export type CleBloc = 'host' | 'checkout' | 'parking' | 'waste' | 'climate' | 'guide'

export interface AfficheData {
  language: 'fr' | 'en'
  logementNom: string
  tagline?: string
  logoUrl?: string
  wifiSsid?: string
  wifiPassword?: string
  /** Wi-Fi retiré de l'affiche sans perdre le réseau écrit */
  sansWifi?: boolean
  blocks: Record<CleBloc, Bloc>
  selectedRules: Regle[]
  showEmergency: boolean
  accentColor: string
  style?: Style
  /** Hors de France, seul le 112 est sûr */
  pays?: string
}

export const REGLES: { v: Regle; fr: string; en: string; barre?: boolean }[] = [
  { v: 'no-smoking', fr: 'Non-fumeur', en: 'No smoking' },
  { v: 'quiet-hours', fr: 'Calme la nuit', en: 'Quiet at night' },
  { v: 'no-parties', fr: 'Pas de fête', en: 'No parties', barre: true },
  { v: 'no-pets', fr: 'Pas d’animaux', en: 'No pets', barre: true },
  { v: 'pets-ok', fr: 'Animaux bienvenus', en: 'Pets welcome' },
  { v: 'no-shoes', fr: 'Sans chaussures', en: 'Shoes off', barre: true },
  { v: 'recycling', fr: 'On trie', en: 'Please recycle' },
  { v: 'lock-up', fr: 'Fermer à clé', en: 'Lock the door' },
  { v: 'save-water', fr: 'Économiser l’eau', en: 'Save water' },
]
export const MAX_REGLES = 6

export const COULEURS = [
  { v: '#004C3F', t: 'Vert sapin' }, { v: '#A4472B', t: 'Terre cuite' }, { v: '#FFD56B', t: 'Jaune' }, { v: '#5C6B2E', t: 'Olive' }, { v: '#2B2B2B', t: 'Encre' },
]
export const STYLES: { v: Style; t: string }[] = [{ v: 'couleur', t: 'Couleur' }, { v: 'doux', t: 'Doux' }, { v: 'blanc', t: 'Blanc' }]

/** Ce que je sais du logement, pour une affiche déjà remplie */
export interface LogementAffiche {
  id: string; nom: string; ville: string | null; dep: string | null; pays: string
  wifiNom: string | null; wifiMdp: string | null; depart: string | null
  hote: string | null; tel: string | null; fumeur: boolean | null; animaux: boolean | null
  parking: string | null; poubelles: string | null; chauffage: string | null; adresse: string | null
}

const heure = (h: string | null) => { const m = /^(\d{1,2})[:hH]?(\d{2})?/.exec(h ?? ''); return m ? `${Number(m[1])} h${m[2] && m[2] !== '00' ? ` ${m[2]}` : ''}` : '' }

export function afficheDeDepart(l: LogementAffiche | null): AfficheData {
  const regles: Regle[] = []
  if (l?.fumeur !== true) regles.push('no-smoking')
  regles.push('quiet-hours', 'no-parties')
  if (l?.animaux === true) regles.push('pets-ok'); else if (l?.animaux === false) regles.push('no-pets')
  regles.push('recycling', 'lock-up')
  return {
    language: 'fr', logementNom: l?.nom ?? '', wifiSsid: l?.wifiNom ?? '', wifiPassword: l?.wifiMdp ?? '',
    blocks: {
      host: { enabled: !!l?.tel, name: l?.hote ?? '', phone: l?.tel ?? '' },
      checkout: { enabled: true, time: heure(l?.depart ?? null) || '11 h', text: '' },
      parking: { enabled: !!l?.parking, text: l?.parking ?? '' },
      waste: { enabled: !!l?.poubelles, text: l?.poubelles ?? '' },
      climate: { enabled: !!l?.chauffage, text: l?.chauffage ?? '' },
      guide: { enabled: false, url: '' },
    },
    selectedRules: regles.slice(0, MAX_REGLES), showEmergency: true, accentColor: COULEURS[0].v,
    style: 'couleur', pays: l?.pays ?? 'FR',
  }
}

/** Relit une affiche enregistrée, même ancienne ou incomplète */
export function relireAffiche(brut: unknown, depart: AfficheData): AfficheData {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Partial<AfficheData>
  const blocks = { ...depart.blocks }
  for (const k of Object.keys(blocks) as CleBloc[]) if (b.blocks?.[k]) blocks[k] = { ...blocks[k], ...b.blocks[k] }
  const couleur = /^#[0-9a-f]{6}$/i.test(b.accentColor ?? '') ? b.accentColor! : depart.accentColor
  return {
    ...depart, ...b, blocks,
    language: b.language === 'en' ? 'en' : 'fr',
    // Ancien gris par défaut : l'hôte ne l'avait pas choisi
    accentColor: couleur.toLowerCase() === '#374151' ? depart.accentColor : couleur,
    selectedRules: (Array.isArray(b.selectedRules) ? b.selectedRules : depart.selectedRules).filter(r => REGLES.some(x => x.v === r)).slice(0, MAX_REGLES),
    style: STYLES.some(x => x.v === b.style) ? b.style : (b as { blanc?: boolean }).blanc ? 'blanc' : depart.style,
  }
}
