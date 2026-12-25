// « Mes statistiques » des pros, version « le chemin » (25/12/2026, maquette
// validée par Jason) : règles pures et testées. Périodes en semaines entières,
// barres par semaine ou par mois, écart dit en mots, trois conseils tirés des
// vrais chiffres. Volumes réels : 9 vues par mois au milieu du classement, donc
// tout doit rester juste avec de très petits nombres.
import { addDays, GSC_LAG_DAYS } from './rules'
import type { ProPeriod, ProPeriodKey, ProStatsData, SeriesPoint } from './pro-stats'

export const PERIODES_CHEMIN: Array<{ key: ProPeriodKey; label: string; phrase: string; days: number }> = [
  { key: '28j', label: '4 semaines', phrase: 'Ces 4 dernières semaines', days: 28 },
  { key: '3m', label: '3 mois', phrase: 'Ces 3 derniers mois', days: 91 },
  { key: '12m', label: '12 mois', phrase: 'Ces 12 derniers mois', days: 365 },
]

/** Semaines entières, comptées depuis aujourd'hui (Google : 2 jours de retard) */
export function periodeChemin(key: ProPeriodKey, today: string, google = false): ProPeriod {
  const p = PERIODES_CHEMIN.find(x => x.key === key) ?? PERIODES_CHEMIN[0]
  const end = addDays(today, google ? -GSC_LAG_DAYS : 0)
  const start = addDays(end, -(p.days - 1))
  const prevEnd = addDays(start, -1)
  return {
    key: p.key, label: p.label, days: p.days, start, end, prevEnd,
    prevStart: addDays(prevEnd, -(p.days - 1)), granularity: p.key === '12m' ? 'month' : 'day',
  }
}

export interface Barre { cle: string; valeur: number; label: string; court: string }

const enJour = (iso: string, mois: 'short' | 'long' = 'short') =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: mois, timeZone: 'Europe/Paris' }).replace(/^1 /, '1er ')
const enMois = (iso: string, mois: 'short' | 'long') =>
  new Date(`${iso.slice(0, 7)}-15T12:00:00Z`).toLocaleDateString('fr-FR', { month: mois, ...(mois === 'long' ? { year: 'numeric' as const } : {}), timeZone: 'Europe/Paris' })

/**
 * Une barre par semaine (de 7 jours, la dernière finit aujourd'hui) ou par
 * mois. Les périodes d'avant la première mesure ne sont pas dessinées : une
 * barre vide y ferait croire à zéro visite.
 */
export function barres(serie: SeriesPoint[] | null, periode: ProPeriodKey, since: string | null): Barre[] {
  if (!serie?.length) return []
  if (periode === '12m') {
    return serie.filter(p => !since || p.key.slice(0, 7) >= since.slice(0, 7))
      .map(p => ({ cle: p.key, valeur: p.cur, label: enMois(p.key, 'long'), court: enMois(p.key, 'short') }))
  }
  const out: Barre[] = []
  for (let i = 0; i < serie.length; i += 7) {
    const lot = serie.slice(i, i + 7)
    const fin = lot[lot.length - 1].key
    if (since && fin < since) continue
    const reste = Math.ceil((serie.length - i) / 7)
    out.push({
      cle: lot[0].key,
      valeur: lot.reduce((n, p) => n + p.cur, 0),
      label: `Du ${enJour(lot[0].key, 'long')} au ${enJour(fin, 'long')}`,
      court: periode === '28j'
        ? reste === 1 ? 'Cette semaine' : reste === 2 ? 'La semaine dernière' : `Du ${enJour(lot[0].key)} au ${enJour(fin)}`
        : enJour(lot[0].key),
    })
  }
  return out
}

/** « 47 de plus qu'avant » ; null si la période d'avant n'est pas mesurée en entier */
export function ecart(valeur: number | null, avant: number | null): string | null {
  if (valeur === null || avant === null) return null
  const e = valeur - avant
  return e === 0 ? 'autant qu\'avant' : `${Math.abs(e).toLocaleString('fr-FR')} de ${e > 0 ? 'plus' : 'moins'} qu'avant`
}

/** « 6 visiteurs sur 9 », arrondi sur 10 au-delà de 20 ; null sous 5 mesures */
export function surTelephone(mobiles: number, total: number): string | null {
  if (total < 5) return null
  if (total <= 20) return `${mobiles} visiteur${mobiles > 1 ? 's' : ''} sur ${total}`
  const d = Math.round((mobiles / total) * 10)
  return `${d} visiteur${d > 1 ? 's' : ''} sur 10`
}

export type ConseilCle = 'repondre' | 'prix' | 'groupe' | 'google' | 'telephone' | 'lien'
export interface Conseil { cle: ConseilCle; titre: string; texte: string; bouton: string; recherche?: string; place?: number }

/** Trois conseils, du plus utile au moins utile, sans jamais inventer un chiffre */
export function conseils(i: {
  visiteurs: number; demandes: number; facebook: number; presque: { query: string; place: number } | null
  mobiles: number; ecrans: number; enLigne: boolean; photographe: boolean
}): Conseil[] {
  const out: Conseil[] = []
  if (i.demandes > 0) {
    out.push({ cle: 'repondre', titre: 'Réponds dans la journée', texte: 'Un hôte écrit souvent à plusieurs pros. Le premier qui répond a l\'avantage.', bouton: 'Voir mes demandes' })
  } else if (i.visiteurs >= 15) {
    out.push({ cle: 'prix', titre: 'Affiche un prix de départ', texte: `${i.visiteurs.toLocaleString('fr-FR')} personnes ont vu ta fiche sans t'écrire. Un prix de départ aide un hôte à se décider.`, bouton: 'Modifier ma fiche' })
  }
  if (i.facebook === 0) {
    out.push({ cle: 'groupe', titre: 'Présente-toi dans un groupe d\'hôtes', texte: 'Personne ne vient encore de Facebook. Le message est déjà écrit, tu n\'as plus qu\'à le coller.', bouton: 'Choisir un groupe' })
  }
  if (i.presque) {
    out.push({
      cle: 'google', titre: 'Monte en première page', recherche: i.presque.query, place: i.presque.place,
      texte: `Tu es ${i.presque.place}e sur « ${i.presque.query} ». Écris ces mots dans ta présentation : Google montre 10 résultats sur sa première page.`, bouton: 'Modifier ma fiche',
    })
  }
  const tel = surTelephone(i.mobiles, i.ecrans)
  if (i.enLigne) {
    out.push({
      cle: 'telephone', titre: 'Regarde ta fiche sur ton téléphone',
      texte: `${tel ? `${tel} la regarde${/^[01] /.test(tel) ? '' : 'nt'} sur leur téléphone.` : 'Beaucoup d\'hôtes cherchent sur leur téléphone.'} ${i.photographe ? 'Tes photos doivent y être belles.' : 'Tes prix et tes villes doivent se voir tout de suite.'}`,
      bouton: 'Voir ma fiche',
    })
    out.push({ cle: 'lien', titre: 'Envoie ta fiche à tes clients', texte: 'Ils peuvent la transmettre à d\'autres hôtes. Chaque visite apparaîtra ici.', bouton: 'Copier le lien' })
  }
  if (i.facebook > 0) {
    out.push({ cle: 'groupe', titre: 'Republie dans un groupe d\'hôtes', texte: `${i.facebook === 1 ? 'Une personne est venue' : `${i.facebook.toLocaleString('fr-FR')} personnes sont venues`} de Facebook. Un nouveau message en amènera d'autres.`, bouton: 'Choisir un groupe' })
  }
  return out.slice(0, 3)
}

/** Fiche toute neuve et encore rien à montrer : une page d'accueil, pas des zéros */
export function rienEncore(d: Pick<ProStatsData, 'fiche' | 'metrics'>): boolean {
  const n = (k: 'visitors' | 'clicks' | 'demandes' | 'google') => d.metrics[k].value ?? 0
  return d.fiche.ageDays <= 45 && n('visitors') + n('clicks') + n('demandes') + n('google') === 0
}
