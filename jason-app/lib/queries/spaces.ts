import { getServiceClient } from '@/lib/supabase/service'
import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { getAuthIdentity } from '@/lib/supabase/auth-user'
import { fetchUserShell } from './user-shell'

const ADMIN_EMAIL = 'djason.marinho@gmail.com'

export interface UserSpace {
  key: 'host' | 'photographer' | 'cleaner' | 'depannage' | 'investor'
  label: string
  href: string
  subtitle?: string | null
  active: boolean
}

export interface SpacesResult {
  spaces: UserSpace[]
  primary: UserSpace
}

/**
 * Détermine les espaces auxquels l'utilisateur connecté a accès.
 *
 * Logique de détection :
 *  - Hôte : actif si l'utilisateur a ≥ 1 logement OU est admin OU n'a
 *    aucun autre espace (cas par défaut pour les nouveaux comptes).
 *  - Photographe : actif si row dans photographers où user_id matche.
 *  - Ménage : actif si row dans cleaners où user_id matche.
 *
 * `primary` correspond au premier espace actif (utilisé par le post-login
 * redirect). L'espace courant est déduit côté client via usePathname() —
 * le passer ici en arg casserait le memo entre routes sœurs sous le même
 * layout (Next.js router cache).
 */
// PERF : les 3 queries (logements count + fiche photographe + fiche menage)
// sont cachees pendant 5 min. Ces valeurs ne changent quasi jamais dans
// la vie normale d'un utilisateur (ajout d'une fiche pro = action explicite
// qui peut trigger revalidateTag). Evite de refaire 3 queries a chaque
// navigation dans le dashboard.
const fetchSpacesDataForUser = (userId: string) => unstable_cache(
  async () => {
    const admin = getServiceClient()
    const [{ count: logementsCount }, { data: ph }, { data: cl }, { data: dp }, { data: prof }, { count: projectsCount }] = await Promise.all([
      admin.from('logements').select('id', { count: 'exact', head: true }).eq('user_id', userId),
      admin.from('photographers').select('full_name, pseudo, slug, status').eq('user_id', userId).maybeSingle(),
      admin.from('cleaners').select('full_name, pseudo, slug, status').eq('user_id', userId).maybeSingle(),
      // Dépannage (migration 170) : une erreur (table absente) vaut « pas de fiche »
      admin.from('depannage_pros').select('full_name, pseudo, slug, status').eq('user_id', userId).maybeSingle(),
      admin.from('profiles').select('is_investor').eq('id', userId).maybeSingle(),
      admin.from('investor_projects').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    ])
    return { logementsCount, ph, cl, dp, isInvestor: !!prof?.is_investor, projectsCount: projectsCount ?? 0 }
  },
  ['user-spaces-data', userId],
  { revalidate: 900, tags: [`spaces:${userId}`] },
)()

export const getUserSpaces = cache(async (): Promise<SpacesResult> => {
  // getAuthIdentity : dédupliqué par rendu (1 seul RTT auth pour tout le layout)
  const user = await getAuthIdentity()
  if (!user) {
    const host: UserSpace = { key: 'host', label: 'Hôte LCD', href: '/dashboard', active: false }
    return { spaces: [host], primary: host }
  }

  const isAdmin = user.email === ADMIN_EMAIL
  const shell = await fetchUserShell(user.id)
  const { logementsCount, ph, cl, dp, isInvestor, projectsCount } = shell
    ? { logementsCount: shell.logements_count, ph: shell.ph, cl: shell.cl, dp: shell.dp, isInvestor: shell.is_investor, projectsCount: shell.projects_count }
    : await fetchSpacesDataForUser(user.id)

  const hasLogements = (logementsCount ?? 0) > 0
  const hasPhoto = !!ph
  const hasCleaner = !!cl
  const hasDepannage = !!dp

  // Host actif si admin, ou logements présents, ou aucun autre espace.
  const hostActive = isAdmin || hasLogements || (!hasPhoto && !hasCleaner && !hasDepannage)

  const spaces: UserSpace[] = [
    {
      key: 'host',
      label: 'Hôte LCD',
      href: '/dashboard',
      subtitle: hasLogements ? `${logementsCount} logement${logementsCount! > 1 ? 's' : ''}` : null,
      active: hostActive,
    },
  ]
  if (hasPhoto) {
    spaces.push({
      key: 'photographer',
      label: 'Photo & vidéo',
      href: '/dashboard/ma-fiche-photographe/accueil',
      subtitle: ph!.pseudo || ph!.full_name,
      active: true,
    })
  }
  if (hasCleaner) {
    spaces.push({
      key: 'cleaner',
      label: 'Équipe ménage',
      href: '/dashboard/ma-fiche-menage/accueil',
      subtitle: cl!.pseudo || cl!.full_name,
      active: true,
    })
  }
  if (hasDepannage) {
    spaces.push({
      key: 'depannage',
      label: 'Dépannage',
      href: '/dashboard/ma-fiche-depannage/accueil',
      subtitle: dp!.pseudo || dp!.full_name,
      active: true,
    })
  }
  // Espace investisseur : actif dès que le compte est marqué investisseur
  // (carte à l'inscription) ou qu'il a déjà sauvegardé un projet d'acquisition.
  const investorActive = isInvestor || projectsCount > 0
  if (investorActive) {
    spaces.push({
      key: 'investor',
      label: 'Investisseur',
      href: '/dashboard/investir',
      subtitle: projectsCount > 0 ? `${projectsCount} projet${projectsCount > 1 ? 's' : ''}` : 'Analyse d\'acquisition',
      active: true,
    })
  }

  // Primary = espace d'atterrissage post-login. Un investisseur pur (marqué
  // investisseur, sans logement ni fiche pro, hors admin) atterrit sur son
  // espace investisseur plutôt que sur le dashboard hôte vide.
  const investorSpace = spaces.find(s => s.key === 'investor')
  const primary = (investorActive && !hasLogements && !isAdmin && investorSpace)
    ? investorSpace
    : spaces[0]

  return { spaces, primary }
})
