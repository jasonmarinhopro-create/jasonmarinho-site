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
export const BADGE_VARIANTES: Record<BadgeVariante, { suffixe: string; largeur: number; hauteur: number; nom: string; usage: string }> = {
  clair: { suffixe: '', largeur: 140, hauteur: 44, nom: 'Claire', usage: 'pour un site à fond clair' },
  sombre: { suffixe: '-sombre', largeur: 140, hauteur: 44, nom: 'Sombre', usage: 'pour un site à fond foncé' },
  mini: { suffixe: '-mini', largeur: 132, hauteur: 28, nom: 'Mini', usage: 'à côté des mentions légales' },
}

/** Adresse de l'image d'un badge */
export function badgeImage(metier: BadgeMetier, variante: BadgeVariante = 'clair'): string {
  return `${SITE}/badge/${metier}${BADGE_VARIANTES[variante].suffixe}.svg`
}

const SITE = 'https://guidhote.fr'

export const BADGE_LABELS: Record<BadgeMetier, string> = {
  photographe: 'Photographe et vidéaste Airbnb',
  menage: 'Équipe de ménage Airbnb',
  depannage: 'Dépannage et maintenance Airbnb',
}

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

/** Code HTML à coller sur le site du pro : l'image du badge, liée à sa fiche */
export function badgeHtml(metier: BadgeMetier, ficheUrl: string, nom: string, variante: BadgeVariante = 'clair'): string {
  if (!isFicheUrl(ficheUrl)) throw new Error('Adresse de fiche invalide')
  const label = BADGE_LABELS[metier]
  const ref = metier === 'menage' ? 'référencée' : 'référencé'
  const titre = nom.trim() ? `${nom.trim()} sur l'annuaire Guidhôte` : "Ma fiche sur l'annuaire Guidhôte"
  return `<a href="${attr(ficheUrl)}" title="${attr(titre)}"><img src="${badgeImage(metier, variante)}" alt="${attr(`${label} ${ref} sur l'annuaire Guidhôte`)}" width="${BADGE_VARIANTES[variante].largeur}" height="${BADGE_VARIANTES[variante].hauteur}" loading="lazy" style="border:0"></a>`
}

/** Version texte, pour Instagram, une fiche Google ou une signature d'e-mail */
export function badgeTexte(ficheUrl: string): string {
  if (!isFicheUrl(ficheUrl)) throw new Error('Adresse de fiche invalide')
  return `Retrouve-moi sur l'annuaire Guidhôte : ${ficheUrl}`
}
