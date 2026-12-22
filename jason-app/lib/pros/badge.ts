// Badge « Référencé sur Guidhôte » que le pro colle sur son
// site (19/11/2026, audit SEO : un lien depuis le site de chaque pro vers sa
// fiche, c'est un lien local par client). Images : /badge/<métier>.svg du site
// statique. Libellé « référencé » et non « vérifié » : aucune vérification
// n'est faite derrière.

export type BadgeMetier = 'photographe' | 'menage' | 'depannage'

// 3 versions au choix du pro (19/12/2026, Jason : l'ancien badge « Jason
// Marinho » de 240 x 72 était « trop en avant »). Images générées par
// scripts/build-badges.mjs ; la claire garde l'adresse de l'ancien badge.
export type BadgeVariante = 'clair' | 'sombre' | 'mini'
export const BADGE_VARIANTES: Record<BadgeVariante, { suffixe: string; largeur: number; hauteur: number; nom: string }> = {
  clair: { suffixe: '', largeur: 140, hauteur: 44, nom: 'Clair' },
  sombre: { suffixe: '-sombre', largeur: 140, hauteur: 44, nom: 'Sombre' },
  mini: { suffixe: '-mini', largeur: 132, hauteur: 28, nom: 'Mini' },
}

/** Adresse de l'image d'un badge */
export function badgeImage(metier: BadgeMetier, variante: BadgeVariante = 'clair'): string {
  return `${SITE}/badge/${metier}${BADGE_VARIANTES[variante].suffixe}.svg`
}

const SITE = 'https://guidhote.fr'

/** « photographe », « ménage », « dépannage » (prop metier de FicheOverview) → clé du badge */
export function badgeMetier(metier: string): BadgeMetier | null {
  const m = metier.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  if (m.startsWith('photo')) return 'photographe'
  if (m.startsWith('menage')) return 'menage'
  if (m.startsWith('depannage')) return 'depannage'
  return null
}

const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Fiche publique sur guidhote.fr uniquement (le badge ne pointe jamais ailleurs) */
export function isFicheUrl(url: string): boolean {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && u.hostname === 'guidhote.fr' && !u.search && !u.hash && /^\/annuaires\/(photographes|menage|depannage)\/[a-z0-9-]+$/.test(u.pathname)
  } catch { return false }
}

/** Image PNG servie par l'app (même adresse, donc téléchargeable d'un clic) */
export function badgePng(metier: BadgeMetier, variante: BadgeVariante = 'clair'): string {
  return `/badge/${metier}${BADGE_VARIANTES[variante].suffixe}.png`
}

/**
 * Code HTML à coller sur le site du pro : l'image du badge, liée à sa fiche.
 * Le texte de l'image tient lieu de texte du lien pour Google : le nom du pro
 * et la marque, jamais de mots-clés. Un même texte à mots-clés répété sur
 * plusieurs sites est classé lien abusif (« keyword-rich links embedded in
 * widgets », règles de Google relues le 22/12/2026).
 */
export function badgeHtml(metier: BadgeMetier, ficheUrl: string, nom: string, variante: BadgeVariante = 'clair'): string {
  if (!isFicheUrl(ficheUrl)) throw new Error('Adresse de fiche invalide')
  const { largeur, hauteur } = BADGE_VARIANTES[variante]
  return `<a href="${attr(ficheUrl)}"><img src="${badgeImage(metier, variante)}" alt="${attr(nom.trim() ? `${nom.trim()} sur Guidhôte` : 'Ma fiche sur Guidhôte')}" width="${largeur}" height="${hauteur}" loading="lazy" style="border:0"></a>`
}

/** E-mail prêt à envoyer à la personne qui gère le site du pro */
export function badgeMailto(html: string): string {
  const corps = `Bonjour,\n\nPeux-tu ajouter ce badge sur mon site, par exemple sur la page « À propos » ou « Contact » ? Voici le code à coller :\n\n${html}\n\nMerci !`
  return `mailto:?subject=${encodeURIComponent('Un badge à ajouter sur mon site')}&body=${encodeURIComponent(corps)}`
}

/** Version texte, pour Instagram, une fiche Google ou une signature d'e-mail */
export function badgeTexte(ficheUrl: string): string {
  if (!isFicheUrl(ficheUrl)) throw new Error('Adresse de fiche invalide')
  return `Retrouve-moi sur l'annuaire Guidhôte : ${ficheUrl}`
}
