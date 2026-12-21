import {
  FacebookLogo, InstagramLogo, PinterestLogo, LinkedinLogo, XLogo, ThreadsLogo,
} from '@phosphor-icons/react/dist/ssr'

// Couleurs de la marque, pas celles des plateformes (pas de bleu Facebook ni
// LinkedIn : demande de Jason, sept. 2026). Facebook en vert, Instagram en rose.
export const PLATFORM_META: Record<string, { label: string; Icon: React.ElementType; color: string }> = {
  facebook:  { label: 'Facebook',  Icon: FacebookLogo,  color: 'var(--accent-text)' },
  instagram: { label: 'Instagram', Icon: InstagramLogo, color: '#B83A7C' },
  pinterest: { label: 'Pinterest', Icon: PinterestLogo, color: '#C2344A' },
  x:         { label: 'X',         Icon: XLogo,         color: 'var(--text)' },
  linkedin:  { label: 'LinkedIn',  Icon: LinkedinLogo,  color: '#6E5446' },
  threads:   { label: 'Threads',   Icon: ThreadsLogo,   color: '#0E1A14' },
}

// Statuts d'une cible, en clair
export const TARGET_STATUS_LABEL: Record<string, string> = {
  pending: 'En attente', publishing: 'En cours', published: 'Publié', failed: 'Échec',
}
export const IMPLEMENTED_PLATFORMS = ['facebook', 'instagram', 'linkedin', 'threads']
export const ALL_PLATFORMS = ['instagram', 'facebook', 'threads', 'pinterest', 'x', 'linkedin']

// Réseaux affichés (21/12/2026, refonte avec LinkedIn) : rythme de publication
// tenu par le community manager (data/social/CONSIGNES.md) et réseau « racine »
// des stories (facebook_story → facebook).
export type Network = 'facebook' | 'instagram' | 'threads' | 'linkedin'
export const NETWORKS: Network[] = ['facebook', 'instagram', 'threads', 'linkedin']
export const NETWORK_RHYTHM: Record<Network, string> = {
  facebook: '4 posts par semaine à 18 h, stories chaque jour à midi',
  instagram: '4 posts par semaine à 18 h, stories chaque jour à midi',
  threads: 'Un post écrit pour Threads chaque jour de semaine à 8 h 30, pour lancer la conversation',
  linkedin: '3 posts sourcés par semaine (mardi, mercredi, jeudi) à 9 h',
}
export const networkOf = (platform: string): Network | null =>
  platform === 'facebook_story' ? 'facebook' : platform === 'instagram_story' ? 'instagram'
    : (NETWORKS as string[]).includes(platform) ? platform as Network : null
/** Un post concerne-t-il ce réseau (post ou stories) ? */
export const postOnNetwork = (platforms: string[], net: Network | 'tous') =>
  net === 'tous' || platforms.some(p => networkOf(p) === net)
