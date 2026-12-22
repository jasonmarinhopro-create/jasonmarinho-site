// Garde des routes de l'onglet Mails : admin seulement, vérifié côté serveur.
import 'server-only'
import { createClient } from '@/lib/supabase/server'

export async function isAdminRequest(): Promise<boolean> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  return profile?.role === 'admin'
}
