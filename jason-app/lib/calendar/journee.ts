// Page « Aujourd'hui » (23/12/2026) : départs, ménages et arrivées d'un jour,
// les plus pressés d'abord. Calcul pur, testé dans journee.test.ts.
import { parNom } from '@/lib/logements/liste'
import { normNom } from '@/lib/logements/scope'

export interface JourStay { key: string; who: string; logement: string; start: string; end: string; canal: string }
export interface JourMenage { id: string; date: string; logementName: string; sameDay: boolean; done: boolean }

export interface Journee<S, M> {
  departs: S[]
  menages: M[]
  /** menage : état du ménage du même jour dans ce logement, null s'il n'y en a pas */
  arrivees: Array<S & { menage: 'fait' | 'a-faire' | null }>
}

export function journee<S extends JourStay, M extends JourMenage>(stays: S[], menages: M[], date: string): Journee<S, M> {
  const l = (a: { logement: string }, b: { logement: string }) => parNom({ nom: a.logement }, { nom: b.logement })
  const jour = menages.filter(m => m.date === date)
  const etat = (nom: string): 'fait' | 'a-faire' | null => {
    const x = jour.filter(m => normNom(m.logementName) === normNom(nom))
    return x.length === 0 ? null : x.every(m => m.done) ? 'fait' : 'a-faire'
  }
  const arrive = new Set(stays.filter(s => s.start === date).map(s => normNom(s.logement)))
  const serre = (m: M) => m.sameDay || arrive.has(normNom(m.logementName))
  const rang = (m: M) => (m.done ? 2 : serre(m) ? 0 : 1)
  return {
    departs: stays.filter(s => s.end === date && s.start !== date).sort(l),
    menages: jour.map(m => ({ ...m, sameDay: serre(m) })).sort((a, b) => rang(a) - rang(b) || parNom({ nom: a.logementName }, { nom: b.logementName })),
    arrivees: stays.filter(s => s.start === date).sort(l).map(s => ({ ...s, menage: etat(s.logement) })),
  }
}
