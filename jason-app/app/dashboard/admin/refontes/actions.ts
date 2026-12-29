'use server'
// Refontes d'annonces : rôle admin vérifié avant chaque action.
import { revalidatePath } from 'next/cache'
import { getProfile } from '@/lib/queries/profile'
import * as S from '@/lib/refonte/serveur'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
async function agir(id: string, f: () => Promise<S.Res>): Promise<S.Res> {
  if ((await getProfile())?.role !== 'admin') return { error: 'Accès refusé.' }
  if (!UUID.test(id)) return { error: 'Commande inconnue.' }
  const r = await f()
  if ('ok' in r) revalidatePath('/dashboard/admin/refontes')
  return r
}
export async function enregistrer(id: string, x: Parameters<typeof S.enregistrer>[1]) { return agir(id, () => S.enregistrer(id, x)) }
export async function livrer(id: string) { return agir(id, () => S.livrer(id)) }
export async function mettreEnLigne(id: string, lien?: string) { return agir(id, () => S.mettreEnLigne(id, lien)) }
export async function envoyerInvitation(id: string, texte: string) { return agir(id, () => S.envoyerInvitation(id, texte)) }
export async function suivre(id: string, c: Parameters<typeof S.suivreJason>[1]) { return agir(id, () => S.suivreJason(id, c)) }
export async function repondre(id: string, demande: string, texte: string) { return agir(id, () => S.repondre(id, String(demande), String(texte ?? ''))) }
export async function remarquer(id: string, texte: string) { return agir(id, () => S.remarquer(id, String(texte ?? ''))) }
export async function relancer(id: string) { return agir(id, () => S.relancer(id)) }
export async function enregistrerParrainage(lien: string) { return agir('00000000-0000-0000-0000-000000000000', () => S.enregistrerParrainage(String(lien ?? ''))) }
export async function envoyerPoint(id: string, texte: string) { return agir(id, () => S.envoyerPoint(id, texte)) }
export async function rembourser(id: string) { return agir(id, () => S.rembourser(id)) }
export async function ouvrirVentes(ouvert: boolean) { return agir('00000000-0000-0000-0000-000000000000', () => S.ouvrir(ouvert === true)) }
