// Partage automatique des guides YouTube (29/12/2026, demande de Jason).
// Le champ « partage » de data/youtube/videos/<slug>.json, écrit avec le guide,
// sert une fois la vidéo publique : lecteur sur le site (inject-videos.mjs),
// carrousel LinkedIn sourcé (file des réseaux), post Facebook.
//   node scripts/youtube/partage.mjs   → partage les vidéos sorties, une seule fois chacune
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { checkLinkedIn, trackedLink } from '../social/spec.mjs'
import { poser } from '../inject-videos.mjs'

const PROG = 'data/youtube/programme.json'
const lire = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const lirePage = p => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null)

/** Adresse du lecteur sur le site : première page du partage. */
export const lienVideo = v => `https://guidhote.fr/${v.partage.pages[0].page.replace(/\/index\.html$/, '')}#video`

/** Fichier de la file LinkedIn. */
export const postLinkedIn = v => ({ reseau: 'linkedin', slug: `linkedin-video-${v.slug}`, format: 'carrousel', public: 'hotes', ...v.partage.linkedin, lien: lienVideo(v) })

/** Texte Facebook et son premier commentaire (lien suivi). */
export function postFacebook(v) {
  return { body: `${v.partage.facebook.trim()}\n\nLa vidéo est en commentaire.`, first_comment: `La vidéo : ${trackedLink(lienVideo(v), v.slug, 'facebook')}` }
}

/** Prochain mardi, jeudi ou samedi à 17 h UTC, à 2 h au moins (jours sans post Facebook de la routine). */
export function creneauFacebook(now, pris = []) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 17))
  while (+d < +now + 2 * 3600_000 || ![2, 4, 6].includes(d.getUTCDay()) || pris.includes(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() + 1)
  return d
}

/** Contrôle du champ « partage » (vide = bon). */
export function controlePartage(v, page = lirePage) {
  const p = v?.partage
  if (!p) return ['partage absent (site, LinkedIn, Facebook)']
  const e = []
  if (!Array.isArray(p.pages) || p.pages.length < 1 || p.pages.length > 2) return ['partage : 1 ou 2 pages']
  const s = p.site ?? {}
  if (!s.accroche || !s.resume || !s.note) e.push('partage, site : accroche, resume et note attendus')
  if (!Array.isArray(s.points) || s.points.length < 2 || s.points.length > 4) e.push('partage, site : 2 à 4 points')
  if (e.length) return e
  for (const x of p.pages) {
    const repere = x.avant ?? x.apres
    if (!/^(blog|services)\/[a-z0-9/-]+\/index\.html$/.test(x.page ?? '')) { e.push(`partage : page invalide ${x.page}`); continue }
    if (!['section', 'article'].includes(x.modele)) e.push(`partage : modele section ou article (${x.page})`)
    if ((x.modele === 'section') !== x.page.startsWith('services/simulateurs/')) e.push(`partage : modele « section » pour un simulateur, « article » ailleurs (${x.page})`)
    const html = page(x.page)
    if (!html) { e.push(`partage : page introuvable ${x.page}`); continue }
    if (!repere || html.split(repere).length !== 2) e.push(`partage : le repère doit apparaître une seule fois dans ${x.page}`)
    else if (!poser(html, { slug: v.slug, titre: v.titre, date: '2027-01-01', duree: '3 min', youtube_id: 'aaaaaaaaaaa', site: s }, x)) e.push(`partage : lecteur impossible à poser dans ${x.page}`)
  }
  const fb = String(p.facebook ?? '')
  if (fb.length < 200 || fb.length > 1200) e.push('partage, facebook : 200 à 1 200 caractères')
  if (/https?:|en commentaire\.?\s*$/i.test(fb)) e.push('partage, facebook : ni lien ni « en commentaire » à la fin (ajoutés tout seuls)')
  const texte = JSON.stringify(p)
  if (/—/.test(texte)) e.push('partage : tiret cadratin')
  if (/\p{Extended_Pictographic}/u.test(texte)) e.push('partage : emoji')
  if (!p.linkedin) e.push('partage : linkedin absent')
  else if (!e.length) e.push(...checkLinkedIn(postLinkedIn(v), { exists: f => fs.existsSync(f) }).map(x => `partage, linkedin : ${x}`))
  return e
}

async function main() {
  const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
  const db = async (q, init = {}) => {
    for (let i = 1; ; i++) {
      const r = await fetch(`${URL_}/rest/v1/${q}`, { ...init, cache: 'no-store', signal: AbortSignal.timeout(60_000), headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'content-type': 'application/json', Prefer: 'return=representation' } }).catch(() => null)
      if (r?.ok) return r.json()
      // Écriture : jamais rejouée (elle a pu passer), le passage du lendemain vérifie
      if (i >= 4 || init.method || (r && r.status < 500)) throw new Error(`Supabase HTTP ${r?.status ?? 'réseau'}`)
      await new Promise(x => setTimeout(x, i * 10_000))
    }
  }
  const prog = lire(PROG)
  for (const l of prog.videos) {
    const f = `data/youtube/videos/${l.slug}.json`
    if (l.etat !== 'programmee' || !l.youtube_id || !fs.existsSync(f)) continue
    const v = lire(f)
    if (Date.parse(v.publication) > Date.now()) continue
    const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=status&id=${l.youtube_id}&key=${process.env.YOUTUBE_API_KEY}`, { cache: 'no-store', signal: AbortSignal.timeout(30_000) })
    if (!r.ok) throw new Error(`YouTube HTTP ${r.status}`)
    if ((await r.json()).items?.[0]?.status?.privacyStatus !== 'public') { console.log(`::warning title=Partage en attente::${l.slug} n'est pas encore publique`); continue }
    l.etat = 'en_ligne'
    const errs = controlePartage(v)
    if (errs.length) { console.log(`::error title=Partage impossible (${l.slug})::${errs.join(' ; ')}`); process.exitCode = 1; continue }

    // Miniature : la même que sur YouTube
    const suivi = await db(`social_posts?select=media_urls,social_post_targets!inner(external_post_id)&social_post_targets.external_post_id=eq.${l.youtube_id}&limit=1`)
    const cover = suivi[0]?.media_urls?.find(u => /\.jpg$/.test(u))
    if (!cover) throw new Error(`miniature introuvable (${l.slug})`)
    const img = await fetch(cover, { signal: AbortSignal.timeout(60_000) })
    if (!img.ok) throw new Error(`miniature HTTP ${img.status}`)
    fs.mkdirSync('img/video', { recursive: true })
    const tmp = path.join(process.env.RUNNER_TEMP || '/tmp', 'cover.jpg')
    fs.writeFileSync(tmp, Buffer.from(await img.arrayBuffer()))
    execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert("RGB")\nfor w,s in ((1280,""),(640,"-640")): i.resize((w,w*9//16),Image.LANCZOS).save(sys.argv[2]+s+".webp",quality=82)', tmp, `img/video/${l.slug}`], { stdio: 'inherit' })

    // Facebook, une seule fois (vérifié en base : un passage coupé ne crée pas de doublon)
    const fb = postFacebook(v)
    const deja = await db(`social_posts?select=id&platforms=eq.{facebook}&media_urls=cs.{"${cover}"}&limit=1`)
    if (!deja.length) {
      const [admin] = await db('profiles?select=id&role=eq.admin&limit=1')
      const pris = await db(`social_posts?select=scheduled_at&status=eq.scheduled&platforms=cs.{facebook}&scheduled_at=gte.${new Date().toISOString()}`)
      const slot = creneauFacebook(new Date(), pris.map(x => String(x.scheduled_at).slice(0, 10)))
      const [post] = await db('social_posts', { method: 'POST', body: JSON.stringify({ created_by: admin.id, body: fb.body, media_urls: [cover], platforms: ['facebook'], scheduled_at: slot.toISOString(), status: 'scheduled' }) })
      await db('social_post_targets', { method: 'POST', body: JSON.stringify({ post_id: post.id, platform: 'facebook', status: 'pending', options: { first_comment: fb.first_comment } }) })
      console.log(`Facebook : ${slot.toISOString()}`)
    }
    // LinkedIn : la file choisit le prochain mardi, mercredi ou jeudi libre et refuse un slug déjà publié
    fs.writeFileSync(`data/social-queue/${new Date().toISOString().slice(0, 10)}-linkedin-video-${l.slug}.json`, JSON.stringify(postLinkedIn(v), null, 2) + '\n')
    Object.assign(l, { pages: v.partage.pages, site: v.partage.site })
    console.log(`partagée : ${l.slug}`)
  }
  fs.writeFileSync(PROG, JSON.stringify(prog, null, 2) + '\n')
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
