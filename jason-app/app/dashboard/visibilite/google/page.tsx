// Trouver des voyageurs, « Google » (25/12/2026, maquette validée par Jason)
import { redirect } from 'next/navigation'
import { getProfile } from '@/lib/queries/profile'
import { createClient } from '@/lib/supabase/server'
import { computeGlobalScore, type AnswerValue } from '@/lib/audit-gbp/questions'
import { isGoogleMapsUrl } from '@/lib/audit-gbp/express'
import { typeDepart } from '@/lib/voyageurs-direct/google'
import { villeDeLAdresse } from '@/lib/voyageurs-direct/message'
import { MfPage } from '@/components/mf/mf'
import InlineStyle from '@/components/ui/InlineStyle'
import { TV_CSS } from '../_ui/tv-css'
import { lireReglages } from '../_ui/donnees'
import Google from '../_ui/Google'

export const metadata = { title: 'Google · Trouver des voyageurs' }
export const dynamic = 'force-dynamic'

export default async function Page() {
  const [profile, supabase] = await Promise.all([getProfile(), createClient()])
  if (!profile?.userId) redirect('/login')
  const [{ data: logements }, { data: audits }, reglages] = await Promise.all([
    supabase.from('logements').select('nom, adresse, type_logement, lien_gmb').eq('user_id', profile.userId).order('created_at'),
    supabase.from('audit_gbp_sessions').select('id, completed_at, answers').eq('user_id', profile.userId).not('completed_at', 'is', null).order('completed_at', { ascending: false }).limit(20),
    lireReglages(supabase, profile.userId),
  ])
  const l = logements?.[0], ville = villeDeLAdresse(l?.adresse)
  const lien = (logements ?? []).map(x => (x.lien_gmb ?? '').trim()).find(isGoogleMapsUrl) ?? ''
  return (
    <MfPage><InlineStyle css={TV_CSS} />
      <Google depart={reglages.google_type ?? typeDepart((logements ?? []).map(x => x.type_logement))} fiche={reglages.fiche ?? null} lien={lien} exemple={l?.nom ? (ville && !l.nom.includes(ville) ? `${l.nom}, ${ville}` : l.nom) : 'Gîte des Tilleuls, Beaune'}
        // Note recalculée avec les questions d'aujourd'hui, comme sur la page du résultat
        anciens={(audits ?? []).map(a => ({ id: a.id, note: computeGlobalScore((a.answers ?? {}) as Record<string, AnswerValue>).score, date: new Date(a.completed_at!).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }) }))} />
    </MfPage>
  )
}
