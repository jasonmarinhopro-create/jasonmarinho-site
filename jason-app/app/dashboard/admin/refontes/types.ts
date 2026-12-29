import type { Brouillon, Photo, Reponses, Statut } from '@/lib/refonte/regles'
import type { Cle, Suivi } from '@/lib/refonte/suivi'

export type Faire = (f: () => Promise<{ ok: true } | { error: string }>, bien: string) => Promise<boolean>
export interface Ligne { id: string; numero: number; prenom: string; creation: boolean; statut: Statut; livre_at: string | null; recu_at: string | null; action: { qui: 'toi' | 'client' | null; cle: Cle }; retard: { qui: 'toi' | 'client'; jours: number } | null; pas: boolean[] }
export interface Detail { id: string; numero: number; creation: boolean; paye_at: string; recu_at: string | null; invitation_at: string | null; suivi: Suivi; telephone: string | null; relancable: boolean; action: Ligne['action']; retard: Ligne['retard']; statut: Statut; prenom: string; email: string; annonce: string; page: string; prix: number; reponses: Reponses | null; photos: Photo[]; urls: string[]; brouillon: Brouillon | null; coches: Record<string, boolean>; mot: string; point: string | null; point_at: string | null; livre_at: string | null; feu_vert_at: string | null; en_ligne_at: string | null; retractation_at: string | null }
