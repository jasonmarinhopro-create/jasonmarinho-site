// La situation d'un logement en une phrase (« Mes logements », 25/12/2026).
export interface SejourCourt { arrive: string; depart: string; nom: string }

const jour = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' })

/** `depart` = jour du départ : la nuit de ce jour-là est libre. */
export function situationLogement(stays: SejourCourt[], today: string): string {
  const tri = [...stays].filter(s => s.depart > today).sort((a, b) => a.arrive.localeCompare(b.arrive))
  const ici = tri.find(s => s.arrive <= today)
  if (ici) return `${ici.nom}, jusqu’au ${jour(ici.depart)}`
  const suivant = tri[0]
  return suivant ? `Libre ce soir. ${suivant.nom}, le ${jour(suivant.arrive)}` : 'Libre, rien de prévu'
}

/** Les 30 prochaines nuits : combien sont louées, et combien de week-ends
 *  (nuits de vendredi et de samedi) sont entièrement libres. */
export function trenteNuits(stays: Array<{ arrive: string; depart: string }>, today: string): { louees: number; weekendsLibres: number } {
  const [y, m, d] = today.split('-').map(Number)
  const nuits = Array.from({ length: 30 }, (_, k) => {
    const j = new Date(Date.UTC(y, m - 1, d + k)), iso = j.toISOString().slice(0, 10)
    return { sem: j.getUTCDay(), prise: stays.some(s => s.arrive <= iso && iso < s.depart) }
  })
  return {
    louees: nuits.filter(n => n.prise).length,
    weekendsLibres: nuits.filter((n, k) => n.sem === 5 && !n.prise && nuits[k + 1] && !nuits[k + 1].prise).length,
  }
}

/** « 9 nuits louées d’ici 30 jours, 2 week-ends libres » */
export function resume30(stays: Array<{ arrive: string; depart: string }>, today: string): string {
  const { louees: n, weekendsLibres: w } = trenteNuits(stays, today)
  const nuits = n === 0 ? 'Aucune nuit louée' : `${n} ${n > 1 ? 'nuits louées' : 'nuit louée'}`
  return `${nuits} sur 30, ${w === 0 ? 'aucun week-end libre' : `${w} ${w > 1 ? 'week-ends libres' : 'week-end libre'}`}`
}

/** Les 14 prochaines nuits, louées ou libres */
export function nuits14(stays: Array<{ arrive: string; depart: string }>, today: string): Array<{ jour: number; prise: boolean }> {
  const [y, m, d] = today.split('-').map(Number)
  return Array.from({ length: 14 }, (_, k) => {
    const iso = new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10)
    return { jour: Number(iso.slice(8)), prise: stays.some(s => s.arrive <= iso && iso < s.depart) }
  })
}
