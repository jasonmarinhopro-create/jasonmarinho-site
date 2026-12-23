// « Ta présentation en quatre questions » (23/12/2026, maquette validée par
// Jason) : le pro répond, le texte s'écrit tout seul. Aucune IA, donc aucun
// coût : chaque phrase vient d'une réponse choisie, rien n'est inventé. Une
// question passée n'ajoute rien. Testé.
import type { ProMetier } from './fiche-vitrine'

export interface OptionBio { k: string; label: string }
export interface QuestionBio { id: string; q: string; options: OptionBio[] }

const DEPUIS: QuestionBio = {
  id: 'depuis', q: 'Depuis quand fais-tu ce métier ?',
  options: [{ k: 'debut', label: 'Moins d’un an' }, { k: 'moyen', label: 'Quelques années' }, { k: 'long', label: 'Plus de 10 ans' }],
}
const CLIENTS: QuestionBio = {
  id: 'clients', q: 'Tu travailles surtout pour qui ?',
  options: [{ k: 'part', label: 'Des particuliers' }, { k: 'conc', label: 'Des conciergeries' }, { k: 'deux', label: 'Les deux' }],
}

const QUESTIONS: Record<ProMetier, QuestionBio[]> = {
  photographe: [
    DEPUIS, CLIENTS,
    { id: 'plus', q: 'Qu’est-ce qui fait la différence avec toi ?', options: [{ k: 'prepare', label: 'J’aide à préparer chaque pièce' }, { k: 'lumiere', label: 'Je viens avec mon éclairage' }, { k: 'conseil', label: 'Je conseille sur la décoration' }] },
    { id: 'delai', q: 'Tu livres en combien de temps ?', options: [{ k: '24', label: '24 h' }, { k: '48', label: '48 h' }, { k: 'sem', label: 'Une semaine' }] },
  ],
  menage: [
    { id: 'qui', q: 'Tu travailles seul ou en équipe ?', options: [{ k: 'seul', label: 'Seul ou seule' }, { k: 'equipe', label: 'En équipe' }] },
    DEPUIS,
    { id: 'plus', q: 'Qu’est-ce qui rassure tes clients ?', options: [{ k: 'photos', label: 'Des photos après le ménage' }, { k: 'linge', label: 'Le linge est compris' }, { k: 'signale', label: 'Je signale ce qui est cassé' }] },
    { id: 'delai', q: 'Tu peux venir en combien de temps ?', options: [{ k: 'jour', label: 'Le jour même' }, { k: '48', label: 'Sous 48 h' }, { k: 'plan', label: 'Avec un planning régulier' }] },
  ],
  depannage: [
    DEPUIS, CLIENTS,
    { id: 'plus', q: 'Qu’est-ce qui rassure tes clients ?', options: [{ k: 'devis', label: 'Un devis avant de commencer' }, { k: 'photos', label: 'Des photos à la fin' }, { k: 'tout', label: 'Plusieurs réparations en une visite' }] },
    { id: 'delai', q: 'Tu peux venir en combien de temps ?', options: [{ k: 'jour', label: 'Le jour même' }, { k: '48', label: 'Sous 48 h' }, { k: 'sem', label: 'Dans la semaine' }] },
  ],
}

export function questionsBio(metier: ProMetier): QuestionBio[] {
  return QUESTIONS[metier]
}

const DEPUIS_TXT: Record<string, string> = { debut: ' depuis moins d’un an', moyen: ' depuis quelques années', long: ' depuis plus de 10 ans' }
const CLIENTS_TXT: Record<string, string> = { part: 'des particuliers', conc: 'des conciergeries', deux: 'des particuliers et des conciergeries' }

/** Phrases dans l'ordre, une par réponse (la première tient aussi depuis quand et pour qui) */
export function phrasesBio({ metier, titre, ville, reponses: r }: { metier: ProMetier; titre: string; ville: string; reponses: Record<string, string> }): string[] {
  if (!Object.keys(r).length) return []
  const lieu = ville.trim() ? ` à ${ville.trim()}` : ''
  const depuis = DEPUIS_TXT[r.depuis] ?? ''
  const out: string[] = []
  if (metier === 'menage') {
    const equipe = r.qui === 'equipe'
    out.push(equipe
      ? `Équipe de ménage${lieu}${depuis}, nous nous occupons de locations courte durée.`
      : `Spécialiste du ménage de locations courte durée${lieu}${depuis}, je m’occupe moi-même de chaque logement.`)
    if (r.plus === 'photos') out.push(equipe ? 'Après chaque passage, nous vous envoyons des photos.' : 'Après chaque passage, je vous envoie des photos.')
    if (r.plus === 'linge') out.push('Le linge est compris.')
    if (r.plus === 'signale') out.push(equipe ? 'Nous vous signalons tout ce qui est cassé ou manquant.' : 'Je vous signale tout ce qui est cassé ou manquant.')
    if (r.delai === 'jour') out.push(equipe ? 'Nous pouvons venir le jour même.' : 'Je peux venir le jour même.')
    if (r.delai === '48') out.push(equipe ? 'Nous pouvons venir sous 48 h.' : 'Je peux venir sous 48 h.')
    if (r.delai === 'plan') out.push(equipe ? 'Nous suivons votre planning, entre chaque départ et chaque arrivée.' : 'Je suis votre planning, entre chaque départ et chaque arrivée.')
    return out
  }
  const clients = CLIENTS_TXT[r.clients]
  out.push(`${titre}${lieu}${depuis}${clients ? `, je travaille avec ${clients}` : ', je travaille avec les hôtes de locations courte durée'}.`)
  if (metier === 'photographe') {
    if (r.plus === 'prepare') out.push('Je vous aide à préparer chaque pièce avant la séance.')
    if (r.plus === 'lumiere') out.push('Je viens avec mon éclairage.')
    if (r.plus === 'conseil') out.push('Je vous conseille sur la décoration avant la séance.')
    const livre = /photo/i.test(titre) ? 'vos photos' : 'votre vidéo'
    if (r.delai === '24' || r.delai === '48') out.push(`Vous recevez ${livre} sous ${r.delai} h.`)
    if (r.delai === 'sem') out.push(`Vous recevez ${livre} sous 7 jours.`)
    return out
  }
  if (r.plus === 'devis') out.push('Vous recevez un devis avant toute intervention.')
  if (r.plus === 'photos') out.push('Après l’intervention, je vous envoie des photos.')
  if (r.plus === 'tout') out.push('Je règle plusieurs petites réparations en une seule visite.')
  if (r.delai === 'jour') out.push('Je peux venir le jour même.')
  if (r.delai === '48') out.push('Je peux venir sous 48 h.')
  if (r.delai === 'sem') out.push('Je peux venir sous 7 jours.')
  return out
}
