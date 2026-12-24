// Dates qui reviennent chaque année (24/12/2026) : « Dates à retenir » n'est
// jamais vide, même sans échéance dans l'actualité. Vérifiées le 24/12/2026 sur
// les sites officiels cités (`source`). Pas de date qui change selon l'année ou
// la commune sans règle écrite (déclaration de revenus : la veille l'annonce).
import type { Pourquoi } from './detail'

export interface DateFixe { cle: string; date: string; texte: string; qui: string; detail: Pourquoi; source: string; mots: string[] }

/** 2e jour ouvré après le 1er mai (impots.gouv.fr : le 4 mai 2027 pour 2026) */
export function deuxiemeJourOuvreDeMai(annee: number): string {
  const d = new Date(Date.UTC(annee, 4, 1))
  for (let n = 0; n < 2;) {
    d.setUTCDate(d.getUTCDate() + 1)
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) n++
  }
  return d.toISOString().slice(0, 10)
}

const pour = (a: number): DateFixe[] => [
  {
    cle: `taxe-sejour-${a}`, date: `${a}-01-01`, texte: 'Mets à jour ta taxe de séjour', qui: 'Si tu loues en direct', mots: ['taxe', 'sejour'],
    detail: {
      pourquoi: 'Ta commune peut changer son tarif chaque année, au 1er janvier.',
      risque: 'Tu demandes un mauvais montant à tes voyageurs.',
      aide: 'Le tarif de ta commune est sur taxesejour.impots.gouv.fr. Airbnb et Booking s’occupent du leur.',
    },
    source: 'https://www.collectivites-locales.gouv.fr/gerer-les-finances-publiques-locales/fiscalite-locale/fiscalite-indirecte-locale/taxe-de-sejour',
  },
  {
    cle: `liasse-${a}`, date: deuxiemeJourOuvreDeMai(a), texte: `Déclare tes résultats ${a - 1}`, qui: 'Si tu es au régime réel', mots: ['resultats'],
    detail: {
      pourquoi: 'C’est la date limite pour envoyer la déclaration n° 2031 et ses annexes. Elle se fait seulement en ligne.',
      risque: 'Une déclaration en retard peut entraîner une majoration.',
      aide: 'Vois ton comptable dès février. En ligne, un délai de 15 jours est accordé en plus.',
    },
    source: 'https://www.impots.gouv.fr/professionnel/questions/dans-le-cas-dune-entreprise-concernee-par-un-regime-reel-dimposition-limpot',
  },
  {
    cle: `taxe-fonciere-${a}`, date: `${a}-10-15`, texte: 'Paie ta taxe foncière', qui: 'Si tu es propriétaire', mots: ['taxe', 'fonciere'],
    detail: {
      pourquoi: 'C’est la date limite habituelle. En ligne, tu as 5 jours de plus.',
      risque: 'Un paiement en retard peut entraîner une majoration.',
      aide: 'Ton avis est dans ton espace sur impots.gouv.fr. Au régime réel, garde-le : c’est une charge.',
    },
    source: 'https://www.impots.gouv.fr/particulier/questions/quelle-date-vais-je-recevoir-mon-avis-de-taxe-fonciere-et-quand-dois-je-la',
  },
  {
    cle: `cfe-${a}`, date: `${a}-12-15`, texte: 'Paie ta CFE', qui: 'Si tu fais plus de 5 000 € de recettes', mots: ['cfe'],
    detail: {
      pourquoi: 'La cotisation foncière des entreprises concerne aussi les loueurs en meublé.',
      risque: 'Après cette date, le montant est majoré de 5 %.',
      aide: 'L’avis n’arrive pas par courrier : il est dans ton espace professionnel sur impots.gouv.fr.',
    },
    source: 'https://www.impots.gouv.fr/actualite/cfe-etou-ifer-2026-mise-en-ligne-des-avis-dimpot-dans-lespace-professionnel',
  },
  {
    cle: `factures-${a}`, date: `${a}-12-31`, texte: `Réunis tes factures ${a}`, qui: 'Si tu es au régime réel', mots: ['factures'],
    detail: {
      pourquoi: 'Ton année comptable se termine le plus souvent ce jour-là, et la déclaration se fait au printemps.',
      risque: 'Une facture oubliée, c’est une dépense que tu ne déduis pas.',
      aide: 'Travaux, mobilier, charges de copropriété, intérêts d’emprunt.',
    },
    source: 'https://www.impots.gouv.fr/particulier/les-regimes-dimposition',
  },
  {
    cle: `nuits-${a}`, date: `${a}-12-31`, texte: `Compte tes nuits louées en ${a}`, qui: 'Si tu loues ta résidence principale', mots: ['nuits', 'compte'],
    detail: {
      pourquoi: 'La limite est de 120 nuits par an, ou moins si ta commune l’a voté, jusqu’à 90.',
      risque: 'Au-delà, l’amende peut aller jusqu’à 15 000 €.',
      aide: 'Le total est dans tes statistiques Airbnb et Booking. Additionne les deux.',
    },
    source: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F33175',
  },
]

/** Les prochaines, dans l'ordre, sur 12 mois */
export function datesFixes(aujourdhui: string): DateFixe[] {
  const a = Number(aujourdhui.slice(0, 4)), dansUnAn = `${a + 1}${aujourdhui.slice(4)}`
  return [...pour(a), ...pour(a + 1)].filter(d => d.date >= aujourdhui && d.date < dansUnAn).sort((x, y) => x.date.localeCompare(y.date))
}
