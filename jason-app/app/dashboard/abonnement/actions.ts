'use server'

import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { revalidatePath } from 'next/cache'
import { buildEmail, emailInfoBlock, emailBtn, emailP, escHtml, EMAIL_FROM } from '@/lib/email/template'
import { invalidateProfileCache } from '@/lib/queries/profile'
import { emailTags } from '@/lib/email/tracking'

function getResend() { return new Resend(process.env.RESEND_API_KEY) }
const NOTIFY_EMAIL = 'contact@jasonmarinho.com' // ancien-domaine : adresse interne (alertes, réponses, prospection)
const FROM_EMAIL = EMAIL_FROM

export async function requestDriingUpgrade(driingEmail: string): Promise<{ success?: boolean; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié.' }

  if (!driingEmail || !driingEmail.includes('@')) return { error: 'Adresse e-mail invalide.' }

  // Récupère le profil pour avoir le nom
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, email, driing_status, plan')
    .eq('id', user.id)
    .maybeSingle()

  // Cas incohérent : driing_status confirmé mais plan pas encore mis à jour
  // (bug de l'ancienne version) → on corrige directement
  if (profile?.driing_status === 'confirmed' && profile?.plan !== 'driing') {
    const adminClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    )
    await adminClient.from('profiles').update({ plan: 'driing', role: 'driing' }).eq('id', user.id)
    invalidateProfileCache(user.id)
    revalidatePath('/dashboard/abonnement')
    return { success: true }
  }

  if (profile?.driing_status === 'pending') return { error: 'Ta demande est déjà en cours de traitement.' }
  if (profile?.driing_status === 'confirmed') return { error: 'Tu es déjà Membre Driing.' }

  // Marque la demande comme en attente
  const adminClient = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
  const { error: updateError } = await adminClient
    .from('profiles')
    .update({ driing_status: 'pending' })
    .eq('id', user.id)

  if (updateError) return { error: `Erreur : ${updateError.message}` }

  invalidateProfileCache(user.id)
  revalidatePath('/dashboard/abonnement')

  // Notification email à l'admin
  const userEmail = profile?.email ?? user.email ?? 'inconnu'
  const userName = profile?.full_name ?? userEmail

  await getResend().emails.send({ tags: emailTags('admin'),
    from: FROM_EMAIL,
    to: NOTIFY_EMAIL,
    subject: `Nouvelle demande Membre Driing, ${userName}`,
    html: buildEmail({
      etiquette: 'Pour toi · Driing',
      title: 'Nouvelle demande Membre Driing',
      body: `
        ${emailP('Un utilisateur a soumis une demande d\'adhésion Membre Driing.')}
        ${emailInfoBlock([
          { label: 'Utilisateur', value: escHtml(`${userName} (${userEmail})`) },
          { label: 'E-mail Driing fourni', value: escHtml(driingEmail) },
        ])}
        ${emailBtn('https://app.guidhote.fr/dashboard/admin/membres', 'Valider dans le panel admin', 'primary')}
      `,
    }),
  }).catch(() => {})

  return { success: true }
}
