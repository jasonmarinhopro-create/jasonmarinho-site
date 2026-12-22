// Fiche « Comprendre » d'une vidéo YouTube (22/12/2026) : le sujet expliqué
// point par point, avec les sources (data/youtube/fiches/<slug>.json).

export interface FichePoint { titre: string; simple: string; exemple: string; attention?: string; sources: Array<{ nom: string; url: string }> }
export interface Fiche {
  slug: string
  verifie: string
  essentiel: string[]
  calcul: Array<[string, string]>
  points: FichePoint[]
  mots: Array<[string, string]>
  questions: Array<[string, string]>
}

const paires = (x: unknown): Array<[string, string]> =>
  Array.isArray(x) ? x.filter((p): p is [string, string] => Array.isArray(p) && p.length === 2 && p.every(t => typeof t === 'string')) : []

export const estSlugVideo = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9-]{3,60}$/.test(s)

/** Espaces insécables : « », %, € et la ponctuation double ne passent pas seuls à la ligne. */
export const insecables = (t: string) => t.replace(/ ([:;!?»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0')

/** Fiche absente ou abîmée : null. Seules les sources en https sont gardées. */
export function parseFiche(raw: string | null): Fiche | null {
  try {
    const d = JSON.parse(insecables(raw ?? '')) as Partial<Fiche>
    const points = (Array.isArray(d.points) ? d.points : []).filter(p => p?.titre && p.simple)
      .map(p => ({ ...p, sources: (Array.isArray(p.sources) ? p.sources : []).filter(s => s?.nom && /^https:\/\//.test(s.url)) }))
    if (!estSlugVideo(d.slug) || !points.length) return null
    return {
      slug: d.slug, verifie: String(d.verifie ?? ''), points,
      essentiel: (Array.isArray(d.essentiel) ? d.essentiel : []).filter(t => typeof t === 'string'),
      calcul: paires(d.calcul), mots: paires(d.mots), questions: paires(d.questions),
    }
  } catch { return null }
}
