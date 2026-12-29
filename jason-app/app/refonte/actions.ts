'use server'
// Actions publiques de la refonte : la commande est retrouvée par son jeton secret (32 caractères), vérifié côté serveur.
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { getClientIp, rateLimit } from '@/lib/security/rate-limit'
import type { EtapeClient } from '@/lib/refonte/suivi'
import * as S from '@/lib/refonte/serveur'

const TROP = { error: 'Trop d’essais. Attends quelques minutes puis réessaie.' }
async function passe(nom: string, max: number) { return (await rateLimit(`refonte-${nom}`, getClientIp({ headers: await headers() }), max, 10 * 60_000)).allowed }

export async function commander(x: Parameters<typeof S.creerCommande>[0]) {
  if (!(await passe('commande', 8))) return TROP
  return S.creerCommande({ creation: x.creation === true, lien: String(x.lien ?? ''), prenom: String(x.prenom ?? ''), email: String(x.email ?? ''), accord: x.accord === true, prix: Number(x.prix), source: String(x.source ?? ''), telephone: String(x.telephone ?? '') })
}
export async function demanderPhoto(jeton: string, type: string) {
  if (!(await passe('photo', 150))) return TROP
  return S.preparerPhoto(String(jeton), String(type))
}
export async function ajouterPhotos(jeton: string, photos: unknown) {
  if (!(await passe('photos-plus', 20))) return TROP
  const r = await S.ajouterPhotos(String(jeton), photos)
  if ('ok' in r) revalidatePath(`/refonte/${jeton}`)
  return r
}
export async function envoyerReponses(jeton: string, reponses: unknown, photos: unknown) {
  if (!(await passe('reponses', 20))) return TROP
  const r = await S.recevoirReponses(String(jeton), reponses, photos)
  if ('ok' in r) revalidatePath(`/refonte/${jeton}`)
  return r
}
export async function feuVert(jeton: string) {
  if (!(await passe('feu-vert', 10))) return TROP
  const r = await S.donnerFeuVert(String(jeton))
  if ('ok' in r) revalidatePath(`/refonte/${jeton}`)
  return r
}
export async function suivreCommande(jeton: string, c: { type: 'etape'; cle: EtapeClient } | { type: 'demande'; texte: string }) {
  if (!(await passe('suivi', 15))) return TROP
  const r = await S.suivreClient(String(jeton), c.type === 'demande' ? { type: 'demande', texte: String(c.texte ?? '') } : { type: 'etape', cle: c.cle, fait: true })
  if ('ok' in r) revalidatePath(`/refonte/${jeton}`)
  return r
}
/** Même réponse dans tous les cas : personne ne peut savoir si une adresse a commandé */
export async function retrouverCommande(email: string): Promise<{ ok: true } | { error: string }> {
  const e = String(email ?? '').trim().toLowerCase()
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(e) || e.length > 160) return { error: 'Vérifie ton adresse e-mail.' }
  if (!(await passe('retrouver', 5))) return TROP
  if ((await rateLimit('refonte-retrouver-mail', e, 3, 60 * 60_000)).allowed) void S.retrouver(e).catch(() => {})
  return { ok: true }
}
export async function demanderRemboursement(jeton: string) {
  if (!(await passe('renoncer', 10))) return TROP
  const r = await S.renoncer(String(jeton))
  if ('ok' in r) revalidatePath(`/refonte/${jeton}`)
  return r
}
