// « Ton prochain pas » de l'Accueil (30/11/2026, proposition B validée par
// Jason) : une seule action mise en avant, tirée des étapes de démarrage de
// l'Accueil (logement, calendrier, contrat, planning ménage, prix, objectif).
// Une fois tout fait : reprendre sa formation, sinon trouver des voyageurs en
// direct dans les groupes Facebook.

export interface StepIn { key: string; label: string; done: boolean; ctaLabel: string; ctaHref: string; durationLabel?: string }

export interface NextStep {
  kind: 'setup' | 'formation' | 'groupes'
  key: string
  title: string
  desc: string
  ctaLabel: string
  href: string
  duration?: string
  done: number
  total: number
  /** Étape qu'on peut passer (calendrier) */
  skippable: boolean
}

const ORDER = ['logement', 'calendrier', 'contrat', 'menage', 'prix', 'objectif']

const SHORT: Record<string, string> = {
  logement: 'Adresse, capacité, règles : tous les outils se préremplissent ensuite avec tes vraies infos.',
  calendrier: 'Tes réservations arrivent toutes seules, et les ménages se planifient automatiquement.',
  contrat: 'Pour une réservation directe : contrat signé en ligne, caution bloquée par carte, facture.',
  menage: 'Chaque départ devient un créneau ménage dans l’agenda de ton équipe, mis à jour tout seul.',
  prix: 'Ta stratégie Airbnb, Booking et direct, avec la saisonnalité.',
  objectif: 'Pour voir où tu en es par rapport à ton plan de l’année.',
}

export function nextStep(steps: StepIn[], opts: {
  calendarSkipped: boolean
  formation: { title: string; href: string; completed: number; total: number } | null
  joinedGroups: number
}): NextStep {
  const list = ORDER.map(k => steps.find(s => s.key === k)).filter((s): s is StepIn => !!s)
  const isDone = (s: StepIn) => s.done || (s.key === 'calendrier' && opts.calendarSkipped)
  const done = list.filter(isDone).length
  const total = list.length
  const next = list.find(s => !isDone(s))
  if (next) {
    return {
      kind: 'setup', key: next.key, title: next.label, desc: SHORT[next.key] ?? '',
      ctaLabel: next.ctaLabel, href: next.ctaHref, duration: next.durationLabel,
      done, total, skippable: next.key === 'calendrier',
    }
  }
  if (opts.formation && opts.formation.completed < opts.formation.total) {
    return {
      kind: 'formation', key: 'formation', title: `Reprends « ${opts.formation.title} »`,
      desc: `${opts.formation.completed} leçon${opts.formation.completed > 1 ? 's' : ''} sur ${opts.formation.total}. Quelques minutes suffisent pour la suivante.`,
      ctaLabel: 'Reprendre', href: opts.formation.href, done, total, skippable: false,
    }
  }
  return {
    kind: 'groupes', key: 'groupes',
    title: opts.joinedGroups > 0 ? 'Publie tes dates libres' : 'Trouve des voyageurs en direct',
    desc: opts.joinedGroups > 0
      ? `Tes ${opts.joinedGroups} groupes Facebook attendent tes prochaines disponibilités, sans commission.`
      : 'Des groupes Facebook où proposer tes dates libres, sans commission.',
    ctaLabel: opts.joinedGroups > 0 ? 'Publier' : 'Découvrir', href: '/dashboard/visibilite/facebook',
    done, total, skippable: false,
  }
}
