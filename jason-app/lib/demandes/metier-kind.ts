// Métier d'une demande (photographe, menage, depannage) → métier du registre des pros
import type { DemandeMetier } from './rules'
import type { ProKind } from '@/lib/pros/metiers'
export type { DemandeMetier }
export const KIND_DE_METIER: Record<DemandeMetier, ProKind> = { photographe: 'photographer', menage: 'cleaner', depannage: 'depannage' }
