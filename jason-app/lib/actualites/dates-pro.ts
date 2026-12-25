// « Dates à retenir » du journal des pros (25/12/2026). Vérifiées ce jour-là
// sur les pages citées (`source`) : Urssaf (micro-entreprise, au mois ou au
// trimestre), CFE, versement libératoire, TVA, facture électronique, drone.
import type { DateFixe } from './dates-fixes'
import type { MetierJournal } from './detail'

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const de = (m: string) => (/^[aeiouéâ]/i.test(m) ? `d’${m}` : `de ${m}`)
const iso = (d: Date) => d.toISOString().slice(0, 10)
/** Dernier jour du mois (`m` : 0 à 11, dépassements acceptés) */
const finDeMois = (a: number, m: number) => new Date(Date.UTC(a, m + 1, 0))

/** Fin de mois un samedi ou un dimanche : conseiller le vendredi, l'Urssaf ne repousse pas toujours */
function conseil(fin: Date, sinon: string): string {
  const j = fin.getUTCDay()
  if (j !== 0 && j !== 6) return sinon
  return `Le ${fin.getUTCDate()} ${MOIS[fin.getUTCMonth()]} est un ${j === 0 ? 'dimanche' : 'samedi'} : fais-le dès le vendredi ${fin.getUTCDate() - (j === 0 ? 2 : 1)}.`
}

const URSSAF = 'https://entreprendre.service-public.gouv.fr/vosdroits/F23267'
const HABITUEL = 'Même à zéro, il faut déclarer. Compte ce que tu as reçu, pas ce que tu as facturé.'

/** Les 2 prochaines déclarations à l'Urssaf */
export function datesUrssaf(aujourdhui: string, trimestre: boolean): DateFixe[] {
  const a = Number(aujourdhui.slice(0, 4)), m = Number(aujourdhui.slice(5, 7)) - 1
  const r: DateFixe[] = []
  for (let k = 0; r.length < 2; k++) {
    const fin = finDeMois(a, m + k), mois = fin.getUTCMonth()
    if (trimestre && mois % 3 !== 0) continue
    const debut = new Date(Date.UTC(fin.getUTCFullYear(), mois - (trimestre ? 3 : 1), 1)), dernier = new Date(Date.UTC(fin.getUTCFullYear(), mois - 1, 1))
    const mots = { d: MOIS[debut.getUTCMonth()], f: MOIS[dernier.getUTCMonth()] }
    r.push({
      cle: `urssaf-${trimestre ? 't' : 'm'}-${iso(dernier).slice(0, 7)}`, date: iso(fin), mots: ['urssaf', 'declare'],
      texte: trimestre ? `Déclare ton argent reçu ${de(mots.d)} à ${mots.f}` : `Déclare ton mois ${de(mots.f)}`,
      qui: `Micro-entreprise, chaque ${trimestre ? 'trimestre' : 'mois'}`,
      detail: {
        pourquoi: `L’Urssaf calcule tes cotisations sur l’argent reçu ${trimestre ? `${de(mots.d)} à ${mots.f}` : `en ${mots.f}`}.`,
        risque: 'Un retard peut te coûter une pénalité.', aide: conseil(fin, HABITUEL),
      },
      source: URSSAF,
    })
  }
  return r
}

const chaqueAnnee = (a: number): DateFixe[] => [
  {
    cle: `versement-${a}`, date: `${a}-09-30`, texte: `Versement libératoire : choisis pour ${a + 1}`, qui: 'Si tu veux payer ton impôt avec l’Urssaf', mots: ['versement', 'liberatoire'],
    detail: {
      pourquoi: 'Pour une activité déjà lancée, le choix se fait avant cette date pour toute l’année suivante.',
      risque: 'Tu devras attendre un an de plus.',
      aide: 'Il y a un plafond de revenus. Compare d’abord avec ton impôt habituel.',
    },
    source: 'https://www.impots.gouv.fr/professionnel/le-versement-liberatoire',
  },
  {
    cle: `cfe-${a}`, date: `${a}-12-15`, texte: 'Paie ta CFE', qui: 'Si tu fais plus de 5 000 € de recettes', mots: ['cfe'],
    detail: {
      pourquoi: 'C’est la date limite pour payer la cotisation foncière des entreprises.',
      risque: 'Après cette date, le montant est majoré de 5 %.',
      aide: 'L’avis n’arrive pas par courrier : il est dans ton espace professionnel sur impots.gouv.fr.',
    },
    source: 'https://www.impots.gouv.fr/actualite/cfe-etou-ifer-2026-mise-en-ligne-des-avis-dimpot-dans-lespace-professionnel',
  },
]

const TVA: DateFixe = {
  cle: 'mention-tva-2027', date: '2027-01-01', texte: 'Change la mention TVA de tes factures', qui: 'Si tu ne factures pas la TVA', mots: ['mention', 'tva'],
  detail: {
    pourquoi: 'Le code de loi cité sur tes factures change de nom.',
    risque: 'Rien de grave : l’ancienne mention reste acceptée un temps.',
    aide: 'Change-la une seule fois, dans ton modèle de facture.',
  },
  source: 'https://www.impots.gouv.fr/professionnel/questions/je-suis-micro-entrepreneur-ou-la-tete-dune-micro-entreprise-ai-je-des',
}
const FACTURE: DateFixe = {
  cle: 'facture-electronique-2027', date: '2027-09-01', texte: 'Passe à la facture électronique', qui: 'Si tu factures d’autres entreprises', mots: ['facture', 'electronique'],
  detail: {
    pourquoi: 'Un PDF envoyé par e-mail ne suffira plus entre professionnels.',
    risque: 'Tes clients qui ont une entreprise attendront une facture au bon format.',
    aide: 'Choisis ta plateforme avant l’été, tu auras le temps de l’essayer.',
  },
  source: 'https://www.impots.gouv.fr/facturation-electronique-et-plateformes-agreees',
}
const DRONE: DateFixe = {
  cle: 'drone-2027', date: '2027-01-01', texte: 'Drone : fais ta formation', qui: 'Si tu voles pour ton travail', mots: ['drone'],
  detail: {
    pourquoi: 'Une formation pour garder ton niveau est demandée à partir de 2027.',
    risque: 'Tu dois pouvoir montrer l’attestation si on te la demande.',
    aide: 'Cherche un organisme de formation de télépilotes, et garde l’attestation sur ton téléphone.',
  },
  source: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000053435245',
}
const decennale = (a: number): DateFixe => ({
  cle: `decennale-${a}`, date: `${a}-12-31`, texte: 'Regarde la fin de ta décennale', qui: 'Si tu fais des travaux couverts', mots: ['decennale'],
  detail: {
    pourquoi: 'Beaucoup de contrats se terminent ce jour-là.',
    risque: 'Sans elle, tu risques une sanction, et tu paies toi-même en cas de dégât.',
    aide: 'La date est sur ton attestation. Garde la nouvelle sur ton téléphone.',
  },
  source: 'https://entreprendre.service-public.gouv.fr/vosdroits/F2034',
})

/** Les prochaines dates d'un métier, dans l'ordre, sur 12 mois */
export function datesPro(metier: MetierJournal, aujourdhui: string, trimestre: boolean): DateFixe[] {
  const a = Number(aujourdhui.slice(0, 4)), dansUnAn = `${a + 1}${aujourdhui.slice(4)}`
  const propres = metier === 'photographe' ? [DRONE] : metier === 'depannage' ? [decennale(a), decennale(a + 1)] : []
  return [...datesUrssaf(aujourdhui, trimestre), ...chaqueAnnee(a), ...chaqueAnnee(a + 1), TVA, FACTURE, ...propres]
    .filter(d => d.date >= aujourdhui && d.date < dansUnAn).sort((x, y) => x.date.localeCompare(y.date))
}
