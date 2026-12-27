// Ventes de l'admin : ce que Jason paie. Le bilan est dans compta.ts.
// Calcul pur, testé. Les montants des outils sont en base (admin_couts),
// jamais dans le code : le dépôt est public.

export interface Cout {
  id: string
  nom: string
  /** null : prix pas encore donné */
  montant: number | null
  periode: 'mois' | 'an'
  detail: string | null
  /** Une piste pour payer moins, affichée dans « Où économiser » */
  conseil: string | null
}

/** Un abonnement : son prix sur un an, et le nombre de paiements par carte dans l'année */
export interface Abonnement { annuel: number; paiements: number }

export const parMois = (c: Pick<Cout, 'montant' | 'periode'>) => (c.montant ?? 0) / (c.periode === 'an' ? 12 : 1)
const r2 = (n: number) => Math.round(n * 100) / 100

/** Saisie d'un coût : erreur en clair, sinon la ligne propre */
export function lireCout(x: { nom?: unknown; montant?: unknown; periode?: unknown; detail?: unknown }): { ok: true; cout: Omit<Cout, 'id' | 'conseil'> } | { ok: false; erreur: string } {
  const nom = typeof x.nom === 'string' ? x.nom.trim().slice(0, 80) : ''
  if (!nom) return { ok: false, erreur: 'Donne un nom à ce coût.' }
  const brut = typeof x.montant === 'string' ? x.montant.replace(/[\s€]/g, '').replace(',', '.') : ''
  const montant = brut === '' ? null : Number(brut)
  if (montant !== null && (!Number.isFinite(montant) || montant < 0 || montant > 100_000)) return { ok: false, erreur: 'Le prix doit être un nombre, par exemple 21,60.' }
  return { ok: true, cout: { nom, montant: montant === null ? null : r2(montant), periode: x.periode === 'an' ? 'an' : 'mois', detail: (typeof x.detail === 'string' ? x.detail.trim().slice(0, 120) : '') || null } }
}
