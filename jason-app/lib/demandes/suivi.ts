// Suivi des demandes d'hôtes de bout en bout (page admin Résultats et avis,
// 07/12/2026, Jason : « un suivi un peu plus poussé, sans trop abuser des
// appels »). Calcul pur à partir des lignes déjà lues (une lecture des
// demandes, une des statuts chez les pros) : rien n'est relu par étape.
import { proAOuvert } from './admin'
import { RELANCE_HOTE_APRES_H } from './relance'

export interface LigneSuivi {
  created_at: string
  status: string
  sent_to: Array<{ id?: string; contact_id?: string | null }>
  relance_hote_at: string | null
  hote_reponse: string | null
  hote_reponse_at: string | null
  host_closed_at: string | null
}

export interface Etape { cle: string; label: string; n: number }
export interface Parcours {
  etapes: Etape[]
  recues30: number
  sansPro: number
  relancesAVenir: number
  reponses: { trouve: number; pas_encore: number; plus_besoin: number; sans_reponse: number }
  delaiReponseH: number | null
}

const H = 3_600_000
const mediane = (xs: number[]) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Reçues, envoyées à un pro, prises en charge, relancées, réponse de l'hôte, pro trouvé, avis laissé */
export function parcoursDemandes(rows: LigneSuivi[], statuts: Map<string, string>, avisLaisses: number, now: Date): Parcours {
  let avecPro = 0, prises = 0, relancees = 0, repondu = 0, recues30 = 0, sansPro = 0, aVenir = 0
  const rep = { trouve: 0, pas_encore: 0, plus_besoin: 0, sans_reponse: 0 }
  const delais: number[] = []
  for (const r of rows) {
    const age = now.getTime() - new Date(r.created_at).getTime()
    if (age <= 30 * 24 * H) recues30++
    const pros = (r.sent_to ?? []).filter(s => s.id)
    if (pros.length) avecPro++
    else if (r.status === 'sans_pro') sansPro++
    if (pros.some(s => proAOuvert(s.contact_id, statuts))) prises++
    if (r.relance_hote_at) {
      relancees++
      const k = r.hote_reponse as keyof typeof rep | null
      if (k && k in rep) { repondu++; rep[k]++ } else rep.sans_reponse++
      if (r.hote_reponse_at) {
        const d = (new Date(r.hote_reponse_at).getTime() - new Date(r.relance_hote_at).getTime()) / H
        if (d >= 0) delais.push(d)
      }
    } else if (pros.length && !r.hote_reponse && !r.host_closed_at && (r.status === 'envoyee' || r.status === 'elargie') && age < RELANCE_HOTE_APRES_H * H) {
      aVenir++
    }
  }
  return {
    etapes: [
      { cle: 'recues', label: 'Demandes reçues', n: rows.length },
      { cle: 'envoyees', label: 'Envoyées à un pro', n: avecPro },
      { cle: 'prises', label: 'Prises en charge par un pro', n: prises },
      { cle: 'relancees', label: 'Hôtes relancés à 48 h', n: relancees },
      { cle: 'repondu', label: 'Hôtes qui ont répondu', n: repondu },
      { cle: 'trouve', label: 'Pro trouvé', n: rep.trouve },
      { cle: 'avis', label: 'Avis laissé', n: avisLaisses },
    ],
    recues30, sansPro, relancesAVenir: aVenir, reponses: rep,
    delaiReponseH: mediane(delais),
  }
}

/** Plus forte perte relative entre deux étapes qui se suivent (au moins 3 au départ), pour la phrase à retenir */
export function plusGrossePerte(etapes: Etape[]): { de: Etape; vers: Etape; perte: number } | null {
  let best: { de: Etape; vers: Etape; perte: number } | null = null
  for (let i = 1; i < etapes.length; i++) {
    const de = etapes[i - 1], vers = etapes[i]
    if (de.n < 3) continue
    const perte = 1 - vers.n / de.n
    if (perte > 0 && (!best || perte > best.perte)) best = { de, vers, perte }
  }
  return best
}

/** Nombre d'avis par note, de 5 à 1 */
export function repartitionNotes(notes: number[]): Array<{ note: number; n: number }> {
  return [5, 4, 3, 2, 1].map(note => ({ note, n: notes.filter(x => x === note).length }))
}

export const delaiTxt = (h: number | null) => h === null ? '-' : h < 1 ? 'moins d’une heure' : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} jours`
