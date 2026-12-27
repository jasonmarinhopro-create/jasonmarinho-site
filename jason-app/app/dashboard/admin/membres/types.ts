export interface HostView {
  id: string; email: string; full_name: string | null
  role: string; plan: string
  is_contributor: boolean; is_investor: boolean | null
  is_photographer?: boolean; is_cleaner?: boolean; is_depannage?: boolean
  created_at: string
  last_seen_at?: string | null
  last_action?: { at: string; label: string } | null
  user_formations: Array<{ id: string; progress: number; enrolled_at: string; formation: { id: string; title: string; slug: string } | null }>
  provenance?: string | null
  journey?: {
    done: number
    niveau: string
    blocage: { step: string; message: string } | null
    steps: Array<{ key: string; title: string; state: 'fait' | 'en_cours' | 'a_faire' | 'probleme'; detail: string }>
  } | null
  counts?: { logements: number; sejours: number; contrats: number } | null
  feed?: Array<{ label: string; at: string }>
  has_logement?: boolean
  stripe_subscription_status?: string | null
  /** Mis à part (27/12/2026) : hors des chiffres et des relances, aucune nouveauté annoncée */
  a_part: boolean
  finLe: string | null
  renouvelleLe: string | null
}
