import { RUB_NOM, rubHref, type RubKey, type TraficData } from '@/lib/visibility/trafic'
import type { MenuItem } from './Menu'

/** Ce dont le menu a besoin, sans envoyer toutes les données au navigateur */
export function cadreDe(d: TraficData) {
  const items = Object.fromEntries((Object.keys(RUB_NOM) as RubKey[]).map((k): [RubKey, MenuItem] => {
    const m = d.rubriques[k]?.menu
    const texte = k === 'conseils' ? (d.conseils.length ? `${d.conseils.length} à faire` : 'rien à faire') : k === 'direct' ? 'maintenant et aujourd’hui' : k === 'ensemble' ? 'ça monte, ça descend' : m?.texte
    return [k, { href: rubHref(k, d.duree), texte, gain: m?.gain }]
  })) as Record<RubKey, MenuItem>
  return { periode: d.periode, duree: d.duree, alertes: d.alertes, items }
}
