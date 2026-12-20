// Fusion des chiffres Search Console de deux propriétés (19/12/2026) :
// depuis la bascule du 13/12/2026, guidhote.fr n'a que les jours d'après et
// l'historique est resté sur jasonmarinho.com (ancien-domaine). Calcul pur, testé.

export const ANCIEN_ORIGINE = /^https?:\/\/(?:www\.)?jasonmarinho\.com(?=\/|$)/ // ancien-domaine
export const NOUVELLE_ORIGINE = 'https://guidhote.fr'

/** Adresse de l'ancien domaine réécrite sur guidhote.fr (le reste tel quel) */
export function versNouveauDomaine(url: string): string {
  return url.replace(ANCIEN_ORIGINE, NOUVELLE_ORIGINE)
}

/** Filtre de page pour l'ancienne propriété : adresse guidhote.fr réécrite sur jasonmarinho.com */
export function versAncienDomaine(value: string): string {
  return value.replace(/^https?:\/\/(?:www\.)?guidhote\.fr(?=\/|$)/, 'https://jasonmarinho.com') // ancien-domaine
}

interface Row { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }

/**
 * Additionne les lignes des deux propriétés. `pageIndex` : position de la
 * dimension « page » dans les clés (-1 si absente) ; ces adresses passent sur
 * guidhote.fr avant la fusion. Place pondérée par les affichages, tri par
 * clics puis affichages (ordre de Google), `rowLimit` appliqué après fusion.
 */
export function fusionnerProprietes(nouveau: Row[], ancien: Row[], pageIndex: number, rowLimit?: number): Row[] {
  const m = new Map<string, { keys: string[]; clicks: number; impressions: number; posSum: number }>()
  const add = (r: Row, reecrire: boolean) => {
    const keys = reecrire && pageIndex >= 0 ? r.keys.map((k, i) => (i === pageIndex ? versNouveauDomaine(k) : k)) : r.keys
    const id = JSON.stringify(keys)
    const v = m.get(id) ?? { keys, clicks: 0, impressions: 0, posSum: 0 }
    v.clicks += r.clicks
    v.impressions += r.impressions
    v.posSum += r.position * r.impressions
    m.set(id, v)
  }
  for (const r of nouveau) add(r, false)
  for (const r of ancien) add(r, true)
  const out = [...m.values()]
    .map(v => ({
      keys: v.keys,
      clicks: v.clicks,
      impressions: v.impressions,
      ctr: v.impressions > 0 ? v.clicks / v.impressions : 0,
      position: v.impressions > 0 ? v.posSum / v.impressions : 0,
    }))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
  return rowLimit ? out.slice(0, rowLimit) : out
}
