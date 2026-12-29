// Bien essayé sur guidhote.fr (« Ce bien est-il un bon achat ? »), repris dans
// « Mon achat » : le site l'ajoute au lien (?bien=…), l'inscription et la
// connexion le gardent dans le navigateur, « Mon achat » ouvre la fenêtre déjà
// remplie. Rien n'est enregistré sans que la personne valide.
import { REGLES, type PretEssaye } from './calcul'

export interface BienRepris {
  insee: string; ville: string; type: 'appartement' | 'maison'; chambres: number; surface: number; prix: number
  dpe: string | null; charges: number | null; travaux: number; nuit: number | null
  pret: PretEssaye
}
const CLE = 'gh-bien-essaye', JOURS = 7

/** insee_prix_surface_chambres_type_dpe_charges_travaux_nuit_ville[_apport_duree_taux], vide = inconnu ou valeur de départ de la page */
export function lireBien(t: string | null | undefined): BienRepris | null {
  const p = (t ?? '').slice(0, 200).split('_')
  if (p.length < 10) return null
  const n = (s: string, max: number) => /^\d{1,9}$/.test(s) && Number(s) <= max ? Number(s) : null
  const prix = n(p[1], 1e8), surface = n(p[2], 5000), chambres = n(p[3], 4)
  if (!/^\d[\dAB]\d{3}$/.test(p[0]) || !prix || !surface || chambres === null || !p[9].trim()) return null
  const taux = Number(p[12] || NaN)
  return {
    insee: p[0], prix, surface, chambres, type: p[4] === 'm' ? 'maison' : 'appartement', dpe: /^[A-G]$/.test(p[5]) ? p[5] : null,
    charges: n(p[6], 1e5), travaux: n(p[7], 1e8) ?? 0, nuit: n(p[8], 1e4), ville: p[9].slice(0, 80),
    pret: { apport: n(p[10] ?? '', 1e8) ?? Math.round(prix * REGLES.frais), duree: n(p[11] ?? '', 30) || REGLES.dureeMax, taux: taux >= 0 && taux <= 15 ? taux : REGLES.taux },
  }
}

export function garderBien(params: { get(n: string): string | null } | null): void {
  try { const t = params?.get('bien'); if (lireBien(t)) localStorage.setItem(CLE, JSON.stringify({ t, le: Date.now() })) } catch { /* stockage refusé */ }
}

/** Un bien attend d'être ouvert : la connexion mène alors à « Mon achat » */
export function bienEnAttente(): boolean {
  try {
    const x = JSON.parse(localStorage.getItem(CLE) ?? 'null') as { t: string; le: number } | null
    return !!x && Date.now() - x.le < JOURS * 86_400_000 && !!lireBien(x.t)
  } catch { return false }
}

/** Le bien gardé, une seule fois */
export function reprendreBien(): BienRepris | null {
  try {
    const x = JSON.parse(localStorage.getItem(CLE) ?? 'null') as { t: string; le: number } | null
    localStorage.removeItem(CLE)
    return x && Date.now() - x.le < JOURS * 86_400_000 ? lireBien(x.t) : null
  } catch { return null }
}
