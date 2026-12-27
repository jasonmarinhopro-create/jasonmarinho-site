// « C'est fait » sur les conseils de Trafic & SEO (27/12/2026, Jason : « un
// statut, il n'y a rien à conseiller, tout est parfait, on continue »).
// Fonctions pures, testées (conseils.test.ts).
import type { Conseil } from './trafic'

export interface ConseilFait { ref: string; regle_le: string; regle_semaine: string }

/** Avant de reparler de la même page : Google met plusieurs semaines à réagir. 0 : chaque semaine peut le redire. */
const REPOS_JOURS: Record<string, number> = { controle: 0, groupe: 0 }
const REPOS = 28

/**
 * Un conseil par règle. Fait pendant la semaine affichée : la règle se tait
 * jusqu'aux chiffres suivants, sans proposer aussitôt la page d'après. Ensuite,
 * la même cible se repose 28 jours et la suivante prend sa place.
 */
export function trierConseils(candidats: Conseil[], faits: ConseilFait[], semaine: string, maintenant: Date): { aFaire: Conseil[]; faits: Conseil[] } {
  const parRef = new Map(faits.map(f => [f.ref, f]))
  const regleFaite = new Set(faits.filter(f => f.regle_semaine >= semaine).map(f => f.ref.slice(0, f.ref.indexOf(':'))))
  const aFaire: Conseil[] = [], deja: Conseil[] = [], vues = new Set<string>()
  for (const c of candidats) {
    const f = parRef.get(c.ref)
    if (f && f.regle_semaine >= semaine) { deja.push(c); continue }
    if (vues.has(c.id) || regleFaite.has(c.id)) continue
    const repos = REPOS_JOURS[c.id] ?? REPOS
    if (f && maintenant.getTime() - new Date(f.regle_le).getTime() < repos * 86_400_000) continue
    vues.add(c.id)
    aFaire.push(c)
  }
  return { aFaire, faits: deja }
}

/** « mardi 29 décembre » : le jour où les chiffres de la semaine suivante arrivent */
export function prochainPoint(fin: string): string {
  const d = new Date(`${fin}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 9)
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
}
