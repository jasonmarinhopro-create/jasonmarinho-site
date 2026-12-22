import 'server-only'
// Vue admin de l'espace d'un pro : accès réservé à l'admin, lecture au service
// role filtrée sur ce pro, avec les seules colonnes de masque.ts.
import { getServiceClient } from '@/lib/supabase/service'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { getProfile } from '@/lib/queries/profile'
import { METIERS, type ProKind } from './metiers'
import { normalizeDoc, type ProOwner } from './billing-server'
import { COLONNES_CLIENTS, COLONNES_CONTACTS, COLONNES_DOCS, masquerClients, masquerContacts, masquerDocs } from './masque'

export type FicheApercu = Record<string, unknown> & { id: string; user_id: string | null }

/** La fiche, seulement si le compte connecté est admin */
export async function ficheApercu(kind: ProKind, id: string): Promise<FicheApercu | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !(await getAuthIdentity())) return null
  if ((await getProfile())?.role !== 'admin') return null
  const { data } = await getServiceClient().from(METIERS[kind].table).select('*').eq('id', id).maybeSingle()
  return (data as unknown as FicheApercu | null) ?? null
}

export async function contactsApercu(kind: ProKind, proId: string) {
  const m = METIERS[kind]
  const q = (cols: string) => getServiceClient().from(m.contactsTable).select(cols).eq(m.idColumn, proId).order('created_at', { ascending: false }).limit(200)
  let res = await q(`${COLONNES_CONTACTS}, verrouillee`)
  if (res.error) res = await q(COLONNES_CONTACTS)
  return masquerContacts((res.data ?? []) as never)
}

export async function clientsApercu(kind: ProKind, proId: string) {
  const { data } = await getServiceClient().from('pro_clients').select(COLONNES_CLIENTS)
    .eq('owner_kind', kind).eq('owner_id', proId).order('created_at', { ascending: false }).limit(500)
  return masquerClients((data ?? []) as never)
}

export async function docsApercu(kind: ProKind, proId: string) {
  const { data } = await getServiceClient().from('pro_documents').select(COLONNES_DOCS)
    .eq('owner_kind', kind).eq('owner_id', proId).order('created_at', { ascending: false }).limit(500)
  return masquerDocs((data ?? []) as never).map(normalizeDoc)
}

export function ownerApercu(f: FicheApercu): ProOwner {
  const t = (k: string) => (f[k] as string | null | undefined) ?? null
  const nom = t('full_name') ?? ''
  return { userId: f.user_id ?? '', proId: f.id, email: t('email') ?? '', fullName: nom, displayName: t('pseudo') || nom, phone: t('telephone'), ville: t('ville'), logoUrl: t('logo_url'), siret: t('siret') }
}
