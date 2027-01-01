// Reprise automatique d'une publication Instagram refusée par une panne
// passagère de Meta (02/01/2027). Le 01/01, Instagram a répondu « Fatal » à
// 18 h, puis accepté le même post 5 minutes plus tard ; la story, elle, avait
// été abandonnée dès le premier refus. Calculs purs, testés à côté.

export interface ErreurMeta { message: string; status?: number; code?: number; transient?: boolean; /** échec avant toute publication : nouvel essai sans risque */ rienEnLigne?: boolean }

/** Essais en tout, le premier compris, et attente avant chacun des suivants (minutes). */
const ATTENTES_MIN = [4, 14, 40]
export const MAX_ESSAIS = ATTENTES_MIN.length + 1
/** Passé ce délai après l'heure prévue, plus de reprise : un post de 18 h ne part jamais dans la nuit. */
export const FENETRE_REPRISE_MS = 2 * 3_600_000

/** Panne passagère de Meta ou du réseau, à l'inverse d'un accès, d'un quota ou d'un média refusé. */
export function erreurPassagere(e: ErreurMeta): boolean {
  const code = e.code ?? 0
  // Accès expiré, permissions, quotas : réessayer ne sert à rien
  if ([4, 9, 10, 17, 32, 190, 368, 613].includes(code) || (code >= 200 && code < 300) || e.status === 401 || e.status === 403 || e.status === 429) return false
  if (e.transient || code === 1 || code === 2 || code === 9007 || (e.status ?? 0) >= 500) return true
  // LinkedIn donne le code HTTP dans le texte : « … : 503 … »
  if (/ : 5\d\d /.test(e.message)) return true
  return /^fatal\b|requested resource does not exist|media id is not available|unexpected error|unknown error|please (retry|try again)|temporarily|fetch failed|network|timeout|ECONN|socket/i.test(e.message)
}

/** Réseaux où un nouvel essai est sûr : l'état du média y est vérifié avant de republier. */
const REPRENABLES = ['instagram', 'instagram_story']

/** Heure du prochain essai (ISO), ou null s'il faut s'arrêter et signaler l'échec. */
export function prochainEssai(platform: string, err: ErreurMeta, essaisFaits: number, scheduledAt: string | null, now: number): string | null {
  if ((!REPRENABLES.includes(platform) && !err.rienEnLigne) || !scheduledAt || !erreurPassagere(err)) return null
  const attente = ATTENTES_MIN[essaisFaits - 1]
  if (!attente) return null
  const quand = now + attente * 60_000
  return quand - new Date(scheduledAt).getTime() <= FENETRE_REPRISE_MS ? new Date(quand).toISOString() : null
}

/**
 * Que faire d'une cible à ce passage ?
 * - « passer » : déjà en ligne ;
 * - « echec » : en échec définitif, seul le bouton Réessayer la relance ;
 * - « attendre » : pas encore l'heure du nouvel essai, ou la story attend le post ;
 * - « retenue » : le post n'est pas en ligne sur ce réseau, la story ne part pas ;
 * - « publier ».
 */
export type Suite = 'passer' | 'echec' | 'attendre' | 'retenue' | 'publier'
export function suiteCible(c: { status: string; repriseApres?: string | null }, postDuReseau: string | null, manuel: boolean, now: number): Suite {
  if (c.status === 'published') return 'passer'
  if (c.status === 'failed' && !manuel) return 'echec'
  if (postDuReseau && postDuReseau !== 'published') {
    // Relance à la main : le post est retenté dans ce même passage, la story attend son résultat
    return postDuReseau === 'failed' && !manuel ? 'retenue' : 'attendre'
  }
  if (!manuel && c.repriseApres && new Date(c.repriseApres).getTime() > now) return 'attendre'
  return 'publier'
}

const net = (s: string) => s.replace(/\s+/g, ' ').trim()

/** Média déjà en ligne avec exactement cette légende, publié depuis `depuis` : le republier ferait un doublon. */
export function dejaEnLigne(medias: Media[], legende: string, depuis: number): string | null {
  if (!net(legende)) return null
  return medias.find(m => net(m.caption ?? '') === net(legende) && !!m.timestamp && ms(m.timestamp) >= depuis)?.id ?? null
}

export interface Media { id: string; caption?: string; timestamp?: string }
/** Date d'un réseau (« +0000 ») ou de la base, en millisecondes. */
export const ms = (s?: string | null) => s ? new Date(s.replace(/\+0000$/, 'Z')).getTime() : 0

/** Compare les médias en ligne depuis `depuis` aux publications de la base. */
export function compareEnLigne(medias: Media[], base: Array<{ id: string | null; legende: string }>, depuis: number): { en_ligne: number; en_base: number; doublons: number; absents_du_reseau: number } {
  const recents = medias.filter(m => ms(m.timestamp) >= depuis)
  const legendes = recents.map(m => net(m.caption ?? '')).filter(Boolean)
  return {
    en_ligne: recents.length,
    en_base: base.length,
    doublons: legendes.length - new Set(legendes).size,
    absents_du_reseau: base.filter(b => !recents.some(m => m.id === b.id || (!!net(b.legende) && net(m.caption ?? '') === net(b.legende)))).length,
  }
}
