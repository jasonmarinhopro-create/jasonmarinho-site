import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { getCachedTemplatesCatalog } from '@/lib/queries/cache'
import GabaritsClient from './GabaritsClient'
import type { Template, UserTemplateCustomization, UserPinnedTemplate } from '@/types'
import type { InfosPratiques } from '@/lib/logements/infos-pratiques'
import GuideLinks from '@/components/guide/GuideLinks'
import MessagesTabBar from './MessagesTabBar'
import { getActiveProperty } from '@/lib/queries/active-property'
import { scopeOf } from '@/lib/logements/scope'
import LogementChip from '@/components/logements/LogementChip'
import MessagesView from './MessagesView'
import { loadMessagesData } from '@/lib/messages/load'
import { MOMENTS } from '@/lib/messages/sequence'
import { parisToday } from '@/lib/stripe/deposit-window'
import { redirect } from 'next/navigation'

export interface LogementOption {
  id: string
  nom: string
  adresse?: string | null
  // Colonnes pratiques directes (déjà saisies dans la fiche logement)
  code_acces?: string | null
  wifi_nom?: string | null
  wifi_mdp?: string | null
  heure_arrivee?: string | null
  heure_depart?: string | null
  // Infos pratiques étendues (JSONB, migration 048)
  infos_pratiques?: InfosPratiques | null
}

export interface NextContractInfo {
  logement_nom: string
  locataire_prenom: string | null
  locataire_nom: string | null
  date_arrivee: string  // YYYY-MM-DD
  date_depart: string | null
}

// Versions FR / EN / PT de « ma version » (migration 121). Tant que la
// migration n'est pas appliquée, on relit sans les colonnes de langue.
async function loadCustomizations(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const base = 'id, user_id, template_id, title, content, notes, timing_label, created_at, updated_at'
  const res = await supabase.from('user_template_customizations').select(`${base}, content_en, content_pt`).eq('user_id', userId)
  if (!res.error) return { data: (res.data ?? []) as UserTemplateCustomization[] }
  const fallback = await supabase.from('user_template_customizations').select(base).eq('user_id', userId)
  return { data: (fallback.data ?? []) as UserTemplateCustomization[] }
}

async function ModelesPage() {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  const userId = profile?.userId ?? null
  const scope = scopeOf(await getActiveProperty())
  const today = new Date().toISOString().slice(0, 10)

  const [templates, { data: favData }, { data: custData }, { data: pinData }, { data: logementsData }, { data: contractsData }] = await Promise.all([
    getCachedTemplatesCatalog(),
    userId
      ? supabase.from('user_template_favorites').select('template_id').eq('user_id', userId)
      : Promise.resolve({ data: [] as { template_id: string }[] }),
    userId
      ? loadCustomizations(supabase, userId)
      : Promise.resolve({ data: [] as UserTemplateCustomization[] }),
    userId
      ? supabase.from('user_pinned_templates').select('id, user_id, timing_bucket, template_id, logement_id, position, created_at, updated_at').eq('user_id', userId).order('position', { ascending: true })
      : Promise.resolve({ data: [] as UserPinnedTemplate[] }),
    userId
      ? supabase.from('logements')
          .select('id, nom, adresse, code_acces, wifi_nom, wifi_mdp, heure_arrivee, heure_depart, infos_pratiques')
          .eq('user_id', userId)
          .order('nom')
      : Promise.resolve({ data: [] as LogementOption[] }),
    userId
      ? supabase.from('contracts')
          .select('logement_nom, locataire_prenom, locataire_nom, date_arrivee, date_depart')
          .eq('user_id', userId)
          .neq('statut', 'annule')
          .gte('date_arrivee', today)
          .order('date_arrivee', { ascending: true })
      : Promise.resolve({ data: [] as NextContractInfo[] }),
  ])

  // Pour chaque logement, on garde le contrat à venir le plus proche
  const nextContractByLogement: Record<string, NextContractInfo> = {}
  ;(contractsData ?? []).forEach((c: NextContractInfo) => {
    if (!c.logement_nom) return
    if (!nextContractByLogement[c.logement_nom]) {
      nextContractByLogement[c.logement_nom] = c
    }
  })

  const initialFavorites = (favData ?? []).map((f: { template_id: string }) => f.template_id)

  // Les templates 'facebook' sont gérés séparément dans la page Communauté
  // (posts pour groupes Facebook). On les exclut de la page Gabarits qui ne
  // concerne que les séquences de messages voyageur.
  const sequencesTemplates = templates.filter(t => t.category !== 'facebook')

  return (
    <>
      <GabaritsClient
        templates={sequencesTemplates as unknown as Template[]}
        initialFavorites={initialFavorites}
        initialCustomizations={(custData ?? []) as UserTemplateCustomization[]}
        initialPinned={(pinData ?? []) as UserPinnedTemplate[]}
        logements={(logementsData ?? []) as LogementOption[]}
        scopeId={scope?.id ?? null}
        nextContractByLogement={nextContractByLogement}
        hostFullName={profile?.full_name ?? null}
        userId={userId}
      />
      <GuideLinks page="messages" />
    </>
  )
}

// « Mes messages » (08/12/2026, maquette validée par Jason) : par défaut les
// messages à envoyer, tirés des réservations ; la bibliothèque des modèles
// passe dans l'onglet « Tous les modèles » (?vue=modeles, ou ?cat= depuis
// le calendrier).
export default async function GabaritsPage({ searchParams }: { searchParams: { vue?: string; cat?: string } }) {
  const modeles = searchParams.vue === 'modeles' || !!searchParams.cat
  return (
    <>
      <MessagesTabBar vue={modeles ? 'modeles' : 'envoyer'} />
      {modeles ? <ModelesPage /> : <EnvoyerPage />}
    </>
  )
}

async function EnvoyerPage() {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  if (!profile) redirect('/auth/login')
  const today = parisToday()
  const scope = scopeOf(await getActiveProperty())
  const titles = new Set(MOMENTS.flatMap(m => m.titles))
  const [catalog, data, { data: custData }] = await Promise.all([
    getCachedTemplatesCatalog(),
    loadMessagesData(supabase, profile.userId, today, scope),
    loadCustomizations(supabase, profile.userId),
  ])
  const templates = catalog
    .filter(t => titles.has(t.title))
    .map(t => ({ id: t.id, title: t.title, content: t.content, corps_en: t.corps_en ?? null }))
  const ids = new Set(templates.map(t => t.id))
  const customizations = (custData ?? [])
    .filter(c => ids.has(c.template_id))
    .map(c => ({ template_id: c.template_id, content: c.content, content_en: c.content_en ?? null }))
  return (
    <>
      <MessagesView
        scopeNom={scope?.nom ?? null}
        scopeChip={<LogementChip />}
        today={today}
        templates={templates}
        customizations={customizations}
        hostFullName={profile.full_name ?? null}
        {...data}
      />
      <GuideLinks page="messages" />
    </>
  )
}
