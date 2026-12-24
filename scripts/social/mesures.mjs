// data/social/mesures.md (24/12/2026, Jason : « apprends de toutes ces stats ») :
// ce qu'il faut pour comprendre pourquoi un post marche ou non. Nombres seulement.
// L'entonnoir : vu (portée), apprécié (réactions pour 100 personnes), gardé
// (enregistrements, partages), suivi (visites du site par lien suivi).

const RESEAUX = { instagram: 'Instagram', facebook: 'Facebook', threads: 'Threads', linkedin: 'LinkedIn', youtube: 'YouTube' }
const video = u => /\.mp4(\?|$)/i.test(u)
export const formatDe = m => !m?.length ? 'texte' : m.some(u => u.includes('/auto/youtube-')) ? 'guide' : m.some(video) ? 'reel' : m.length > 1 ? 'carrousel' : 'photo'
export const slugDe = m => /\/auto\/(?:\d{4}-\d{2}-\d{2}-|youtube-)([a-z0-9-]+)\//.exec((m ?? [])[0] ?? '')?.[1] ?? ''
const n = v => typeof v === 'number' ? String(v) : '?'
const moy = l => l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length * 10) / 10 : null
const premiere = b => (String(b ?? '').split('\n').find(l => l.trim()) ?? '').replace(/\|/g, '/').slice(0, 80)

/** Une ligne par publication et par réseau, déjà sortie. Vues : personnes touchées si connues, sinon affichages. */
export function lignes(posts, visites, maintenant) {
  const parLien = new Map()
  for (const v of visites) { const k = `${v.utm_source}|${v.utm_campaign}`; parLien.set(k, (parLien.get(k) ?? 0) + 1) }
  return posts.flatMap(p => (p.social_post_targets ?? [])
    .filter(t => RESEAUX[t.platform] && t.status === 'published' && t.published_at && new Date(t.published_at) <= maintenant)
    .map(t => {
      const slug = slugDe(p.media_urls), campagne = slug.replace(/^threads-/, '')
      const vus = t.reach_count ?? t.view_count ?? null
      const reactions = (t.like_count ?? 0) + (t.comment_count ?? 0) + (t.save_count ?? 0) + (t.share_count ?? 0)
      return {
        reseau: t.platform, jour: String(t.published_at).slice(0, 10), age: Math.floor((maintenant - new Date(t.published_at)) / 86400000),
        format: formatDe(p.media_urls), slug: slug || '(sans nom)', accroche: premiere(p.body),
        vus, jaime: t.like_count ?? 0, com: t.comment_count ?? 0, gardes: t.save_count ?? null, partages: t.share_count ?? null, reactions,
        taux: vus ? Math.round(reactions / vus * 1000) / 10 : null,
        visites: campagne ? parLien.get(`${t.platform}|${campagne}`) ?? parLien.get(`${t.platform}|${slug}`) ?? 0 : null,
      }
    }))
}

export function mesures({ posts, visites, epingles, maintenant }) {
  const l = lignes(posts, visites, maintenant)
  const out = [`# Mesures pour apprendre (45 derniers jours)

Réécrit par le workflow « Réseaux sociaux » (ne pas modifier à la main). Mode d'emploi : « Apprendre » dans \`CONSIGNES.md\`.
Vus : personnes touchées, ou affichages si le réseau ne donne que cela. « ? » : le réseau ne donne pas ce chiffre (à ne pas lire comme zéro).
Taux : j'aime, commentaires, enregistrements et partages pour 100 vus. Visites : arrivées sur le site par le lien suivi du post.
Les posts de moins de 7 jours montent encore : ne pas les juger.
Mis à jour le ${maintenant.toISOString().slice(0, 16).replace('T', ' ')} UTC.`]
  for (const [r, nom] of Object.entries(RESEAUX)) {
    const x = l.filter(y => y.reseau === r)
    if (!x.length) continue
    const murs = x.filter(y => y.age >= 7)
    out.push(`## ${nom}\n\nPosts de plus de 7 jours, en moyenne :\n`)
    out.push(...['reel', 'carrousel', 'photo', 'texte', 'guide'].map(f => murs.filter(y => y.format === f)).filter(y => y.length)
      .map(y => `- ${y[0].format} (${y.length}) : ${moy(y.map(z => z.vus).filter(z => z !== null)) ?? '?'} vus, ${moy(y.map(z => z.reactions))} réactions, ${moy(y.map(z => z.visites ?? 0))} visites`))
    if (!murs.length) out.push('- aucun pour l’instant')
    out.push(`\n| Date | Format | Sujet | Vus | J'aime | Com. | Gardés | Partages | Taux | Visites | Accroche |\n|---|---|---|---|---|---|---|---|---|---|---|`)
    out.push(...x.slice(0, 25).map(y => `| ${y.jour}${y.age < 7 ? ' (récent)' : ''} | ${y.format} | ${y.slug} | ${n(y.vus)} | ${y.jaime} | ${y.com} | ${n(y.gardes)} | ${n(y.partages)} | ${n(y.taux)} | ${n(y.visites)} | ${y.accroche} |`))
  }
  if (epingles.length) {
    const pv = new Map(); for (const v of visites) if (v.utm_source === 'pinterest') pv.set(v.utm_campaign, (pv.get(v.utm_campaign) ?? 0) + 1)
    const by = new Map()
    for (const e of epingles) { const s = by.get(e.slug) ?? { vues: 0, enr: 0, clics: 0, jour: '' }; s.vues += e.vues; s.enr += e.enregistrements; s.clics += e.clics; s.jour = String(e.cree_le ?? '').slice(0, 10); by.set(e.slug, s) }
    out.push('## Pinterest\n\n| Créée | Article | Vues | Enregistrements | Clics | Visites |\n|---|---|---|---|---|---|')
    out.push(...[...by].map(([s, e]) => `| ${e.jour} | ${s ?? '(autre lien)'} | ${e.vues} | ${e.enr} | ${e.clics} | ${pv.get(s) ?? 0} |`))
  }
  // D'où viennent vraiment les visites : posts automatiques, ou actions de Jason (messages privés, groupes, bio)
  const slugs = new Set(l.map(y => y.slug.replace(/^threads-/, '')))
  const src = new Map()
  for (const v of visites) {
    const nat = slugs.has(v.utm_campaign) || v.utm_source === 'pinterest' ? 'posts' : v.utm_medium === 'prive' ? 'messages privés' : v.utm_medium === 'groupe' ? 'groupes' : 'autres liens (bio, liens suivis)'
    const k = `${v.utm_source} · ${nat}`; src.set(k, (src.get(k) ?? 0) + 1)
  }
  out.push('## D’où viennent les visites (45 jours)\n\n' + ([...src].sort((a, b) => b[1] - a[1]).map(([k, c]) => `- ${k} : ${c}`).join('\n') || '- aucune'))
  return out.join('\n') + '\n'
}
