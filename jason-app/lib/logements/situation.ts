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
