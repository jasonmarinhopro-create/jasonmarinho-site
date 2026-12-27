// Échéance d'un abonnement Stripe : date de fin si une résiliation est
// programmée, sinon prochain renouvellement. Pur et testé (echeance.test.ts).
export interface Echeance { finLe: string | null; renouvelleLe: string | null }

const iso = (s: number | null | undefined) => (s ? new Date(s * 1000).toISOString() : null)

/** current_period_end est sur la ligne de l'abonnement dans l'API récente, sur l'abonnement avant */
export function echeanceDe(sub: unknown): Echeance {
  const s = sub as { cancel_at?: number | null; cancel_at_period_end?: boolean; current_period_end?: number; items?: { data?: Array<{ current_period_end?: number }> } }
  const periode = s.items?.data?.[0]?.current_period_end ?? s.current_period_end ?? null
  const fin = s.cancel_at ?? (s.cancel_at_period_end ? periode : null)
  return { finLe: iso(fin), renouvelleLe: fin ? null : iso(periode) }
}
