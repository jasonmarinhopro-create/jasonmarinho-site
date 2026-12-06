import 'server-only'
// Fiche pro détachée de son compte (06/12/2026) : une fiche existe à cet e-mail
// mais sans compte (user_id vide). Le pro qui recrée un compte ne doit pas
// refaire une deuxième fiche : Jason la rattache (une ligne SQL, avec son accord).
import { getServiceClient } from '@/lib/supabase/service'
import { METIERS } from '@/lib/pros/metiers'

type Kind = 'photographer' | 'cleaner' | 'depannage'
const TABLE: Record<Kind, string> = { photographer: 'photographers', cleaner: 'cleaners', depannage: METIERS.depannage.table }
const escIlike = (s: string) => s.replace(/[%_\\,]/g, '\\$&')

export async function ficheSansCompte(kind: Kind, email: string | null | undefined): Promise<boolean> {
  const e = String(email || '').trim()
  if (!e) return false
  const { data } = await getServiceClient()
    .from(TABLE[kind])
    .select('id')
    .is('user_id', null)
    .ilike('email', escIlike(e))
    .limit(1)
  return !!data?.length
}
