// Ce que l'hôte tape dans un message peut être gardé dans la fiche du
// logement, pour ne plus jamais le retaper (24/12/2026). Pur, testé.
export type ChampLogement = 'adresse' | 'wifi_nom' | 'wifi_mdp' | 'code_acces' | 'heure_arrivee' | 'heure_depart' | 'acces_instructions' | 'parking_info' | 'poubelles_localisation'

const CHAMPS: [RegExp, ChampLogement][] = [
  [/^(adresse( complète)?|(full )?address)$/, 'adresse'],
  [/^(nom (du )?réseau|wifi|wifi name|network name|ssid)$/, 'wifi_nom'],
  [/^(mot de passe( wifi)?|(wifi )?password)$/, 'wifi_mdp'],
  [/^(code|code (accès|porte|unique|à 4 chiffres)|door code|4-digit code|unique code)$/, 'code_acces'],
  [/^(heure (d'arrivée|arrivée)|check-?in time)$/, 'heure_arrivee'],
  [/^(heure (de départ|départ|check-out)|check-?out time)$/, 'heure_depart'],
  [/^(comment on entre|instructions accès|access instructions)$/, 'acces_instructions'],
  [/^(parking|stationnement)$/, 'parking_info'],
  [/^(poubelles|localisation des poubelles)$/, 'poubelles_localisation'],
]
export const INFOS_PRATIQUES: ChampLogement[] = ['acces_instructions', 'parking_info', 'poubelles_localisation']

export function champDe(tag: string): ChampLogement | null {
  const t = tag.replace(/^\[|\]$/g, '').trim().toLowerCase().replace(/’/g, "'")
  return CHAMPS.find(([re]) => re.test(t))?.[1] ?? null
}

/** « 16h », « 16 h 30 » ou « 16:00 » deviennent « 16:00 », le format de la fiche logement */
export function lireHeure(v: string): string | null {
  const m = v.trim().match(/^(\d{1,2})\s*(?:h|:)\s*(\d{2})?$/i)
  if (!m || Number(m[1]) > 23 || Number(m[2] ?? 0) > 59) return null
  return `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`
}
