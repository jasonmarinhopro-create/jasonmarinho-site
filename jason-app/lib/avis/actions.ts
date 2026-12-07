'use server'
// Actions de l'espace pro sur les avis reçus : répondre une fois, signaler
import { getAuthUser } from '@/lib/supabase/auth-user'
import { repondreAvis, signalerAvis } from './serveur'

export async function repondreAvisAction(avisId: string, texte: string) {
  const user = await getAuthUser()
  if (!user) return { error: 'Connecte-toi pour répondre.' }
  return repondreAvis(user.id, avisId, texte)
}

export async function signalerAvisAction(avisId: string, motif: string) {
  const user = await getAuthUser()
  if (!user) return { error: 'Connecte-toi pour signaler un avis.' }
  return signalerAvis(avisId, 'pro', motif, user.id)
}
