// SOS Hôte (version 2, 28/12/2026) : les situations et leur ordre d'affichage.
// Fichier neutre (sans 'use client') : lu par la fenêtre SOS et par la page.
import {
  Key, Wrench, Confetti, Clock, Fish, CalendarX, House, Star, Scales,
} from '@phosphor-icons/react/dist/ssr'

export type Channel = 'airbnb' | 'booking' | 'vrbo' | 'direct'
export const CHANNELS: Channel[] = ['airbnb', 'booking', 'vrbo', 'direct']
export const CHANNEL_LABELS: Record<Channel, string> = {
  airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo / Abritel', direct: 'En direct',
}

/** Quel séjour proposer : celui en cours, celui qui vient de finir, ou aucun */
export type Moment = 'pendant' | 'fin' | 'apres' | 'aucun'

export interface SOSScenario {
  slug: string
  title: string
  short: string
  icon: React.ElementType
  channels: Channel[]
  groupe: 'pendant' | 'autour'
  moment: Moment
}

// Les slugs des 6 premières situations sont gardés : liens déjà partagés et
// retours des membres (table sos_feedback).
export const SOS_SCENARIOS: SOSScenario[] = [
  { slug: 'voyageur-n-entre-pas', title: 'Il n’arrive pas à entrer', short: 'Code, clé, porte', icon: Key, channels: CHANNELS, groupe: 'pendant', moment: 'pendant' },
  { slug: 'panne-logement', title: 'Quelque chose ne marche plus', short: 'Eau, chauffage, électricité', icon: Wrench, channels: CHANNELS, groupe: 'pendant', moment: 'pendant' },
  { slug: 'voyageur-fete-nuisance', title: 'Fête ou bruit', short: 'Voisins, trop de monde', icon: Confetti, channels: CHANNELS, groupe: 'pendant', moment: 'pendant' },
  { slug: 'voyageur-refuse-partir', title: 'Toujours là après l’heure', short: 'Le départ est passé', icon: Clock, channels: CHANNELS, groupe: 'pendant', moment: 'fin' },
  { slug: 'faux-message', title: 'Je doute d’un message', short: 'Faux Airbnb, lien, virement', icon: Fish, channels: CHANNELS, groupe: 'autour', moment: 'aucun' },
  { slug: 'annulation-last-minute', title: 'Annulation de dernière minute', short: 'Récupérer la nuit', icon: CalendarX, channels: CHANNELS, groupe: 'autour', moment: 'aucun' },
  { slug: 'degradation-logement', title: 'Dégâts dans le logement', short: 'Casse, tache, vol', icon: House, channels: CHANNELS, groupe: 'autour', moment: 'apres' },
  { slug: 'avis-injuste', title: 'Un avis injuste', short: 'Répondre, signaler', icon: Star, channels: ['airbnb', 'booking', 'vrbo'], groupe: 'autour', moment: 'aucun' },
  { slug: 'litige-plateforme', title: 'Désaccord avec la plateforme', short: 'Paiement, compte bloqué', icon: Scales, channels: ['airbnb', 'booking', 'vrbo'], groupe: 'autour', moment: 'aucun' },
]

export const GROUPES: Array<{ cle: SOSScenario['groupe']; titre: string }> = [
  { cle: 'pendant', titre: 'Pendant le séjour' },
  { cle: 'autour', titre: 'Avant ou après' },
]

/** Numéros d'urgence en France (service-public.gouv.fr, vérifiés le 28/12/2026) */
export const URGENCES: Array<{ num: string; nom: string; lien: string }> = [
  { num: '15', nom: 'Samu', lien: 'tel:15' },
  { num: '17', nom: 'Police', lien: 'tel:17' },
  { num: '18', nom: 'Pompiers', lien: 'tel:18' },
  { num: '112', nom: 'Europe', lien: 'tel:112' },
  { num: '114', nom: 'Par SMS', lien: 'sms:114' },
]
