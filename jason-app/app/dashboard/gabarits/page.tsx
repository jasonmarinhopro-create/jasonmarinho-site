import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { getCachedTemplatesCatalog } from '@/lib/queries/cache'
import { getActiveProperty } from '@/lib/queries/active-property'
import { scopeOf } from '@/lib/logements/scope'
import LogementChip from '@/components/logements/LogementChip'
import GuideLinks from '@/components/guide/GuideLinks'
import InlineStyle from '@/components/ui/InlineStyle'
import { loadMessagesData } from '@/lib/messages/load'
import { nettoyer } from '@/lib/messages/textes'
import { parisToday } from '@/lib/stripe/deposit-window'
import { CANAL_CSS } from '../calendrier/cal-css'
import { RESA_CSS } from '../reservations/resa-css'
import { FICHE_CSS } from '../voyageurs/[id]/fiche-css'
import { MESSAGES_CSS } from './messages-css'
import MessagesTabBar from './MessagesTabBar'
import MessagesView from './MessagesView'
import TextesView from './TextesView'
import type { Modele } from './Situations'

// « Mes messages » (refonte du 24/12/2026, maquette validée par Jason) :
// « À envoyer » (les messages du jour, un seul bouton) et « Mes textes » (les 5
// messages, et ceux que l'hôte ajoute). ?vue=modeles et ?cat= (calendrier)
// ouvrent la liste complète des autres messages, en bas de « À envoyer ».
export default async function GabaritsPage({ searchParams }: { searchParams: { vue?: string; cat?: string } }) {
  const [profile, supabase, actif] = await Promise.all([getProfile(), createClient(), getActiveProperty()])
  if (!profile) redirect('/auth/login')
  const today = parisToday()
  const scope = scopeOf(actif)
  const vue = searchParams.vue === 'textes' ? 'textes' as const : 'envoyer' as const
  const [catalogue, data, custos, favoris] = await Promise.all([
    getCachedTemplatesCatalog(),
    loadMessagesData(supabase, profile.userId, today, scope),
    supabase.from('user_template_customizations').select('template_id, title, content, content_en, content_pt, notes').eq('user_id', profile.userId).limit(500),
    supabase.from('user_template_favorites').select('template_id').eq('user_id', profile.userId).limit(500),
  ])
  const versions = new Map((custos.data ?? []).map(c => [c.template_id as string, c]))
  const fav = new Set((favoris.data ?? []).map(f => f.template_id as string))
  // Les posts pour groupes Facebook ont leur page (Trouver des voyageurs)
  const modeles: Modele[] = vue === 'textes' ? [] : catalogue.filter(t => t.category !== 'facebook').map(t => {
    const v = versions.get(t.id)
    return {
      id: t.id, titre: v?.title?.trim() || t.title, titreOrigine: t.title, categorie: t.category, note: v?.notes ?? null, modifie: !!v, favori: fav.has(t.id),
      fr: v?.content?.trim() || nettoyer(t.content), en: v?.content_en?.trim() || (t.corps_en ? nettoyer(t.corps_en) : null), pt: v?.content_pt?.trim() || null,
    }
  })
  const sources = {
    templates: catalogue.map(t => ({ id: t.id, title: t.title, content: t.content, corps_en: t.corps_en ?? null })),
    customizations: (custos.data ?? []).map(c => ({ template_id: c.template_id, content: c.content, content_en: c.content_en ?? null, content_pt: c.content_pt ?? null })),
    hostFullName: profile.full_name ?? null,
  }
  // Seuls les modèles choisis ou réécrits avant la refonte servent encore aux 5 messages
  const gardes = new Set([...sources.customizations.map(c => c.template_id), ...data.settings.map(s => s.template_id)])
  sources.templates = sources.templates.filter(t => gardes.has(t.id))
  return (
    <>
      <InlineStyle css={CANAL_CSS + RESA_CSS + FICHE_CSS + MESSAGES_CSS} />
      <MessagesTabBar vue={vue} />
      {vue === 'textes'
        ? <TextesView {...data} sources={sources} scopeNom={scope?.nom ?? null} scopeChip={<LogementChip />} today={today} />
        : <MessagesView {...data} sources={sources} scopeNom={scope?.nom ?? null} scopeChip={<LogementChip onGreen />} today={today} modeles={modeles}
            toutVoir={searchParams.vue === 'modeles' || !!searchParams.cat} categorie={searchParams.cat ?? null} />}
      <GuideLinks page="messages" />
    </>
  )
}
