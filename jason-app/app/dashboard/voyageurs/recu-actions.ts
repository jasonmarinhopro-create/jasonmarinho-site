'use server'

// Ce qu'il faut pour un reçu de séjour : lecture seule, avec les droits de l'hôte
import { createClient } from '@/lib/supabase/server'

export async function getRecuInfos(sejourId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: sejour, error } = await supabase.from('sejours').select('logement').eq('id', sejourId).eq('user_id', user.id).maybeSingle()
  if (error || !sejour) return null
  const [logRes, profilRes, factureRes] = await Promise.all([
    sejour.logement
      ? supabase.from('logements').select('adresse, pays, frais_menage, numero_fiscal, proprietaire_nom, gere_conciergerie').eq('user_id', user.id).eq('nom', sejour.logement).limit(1).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.from('profiles').select('full_name, entreprise_numero').eq('id', user.id).maybeSingle(),
    // Factures émises avant le reçu : toujours consultables
    supabase.from('contracts').select('token, invoice_number').eq('sejour_id', sejourId).eq('user_id', user.id).not('invoice_number', 'is', null).limit(1).maybeSingle(),
  ])
  // Un nom ou un numéro manquant fausserait le reçu : mieux vaut le dire
  if (logRes.error || profilRes.error) return null
  const l = logRes.data, f = factureRes.data
  const tiers = !!l?.gere_conciergerie && !!l.proprietaire_nom?.trim()
  return {
    hote: (tiers ? l!.proprietaire_nom : profilRes.data?.full_name) ?? '',
    // Logement d'un propriétaire : jamais le numéro de la conciergerie à côté de son nom
    numero: l?.numero_fiscal || (tiers ? '' : profilRes.data?.entreprise_numero) || '',
    adresse: l?.adresse ?? '', pays: l?.pays ?? 'FR', menage: l?.frais_menage === null || l?.frais_menage === undefined ? null : Number(l.frais_menage),
    facture: f?.invoice_number ? { numero: f.invoice_number as string, lien: `/invoice/${f.token}` } : null,
  }
}
