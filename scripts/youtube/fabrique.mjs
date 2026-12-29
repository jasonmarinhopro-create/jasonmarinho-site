// Fabrication automatique des guides YouTube (22/12/2026), lancée par le
// workflow youtube-guides.yml. Le script de la vidéo est écrit par la tâche
// hebdomadaire ; ici : voix clonée de Jason, rendu, miniature, envoi à YouTube
// par Make en privé avec date de sortie, puis calendrier mis à jour.
//   node scripts/youtube/fabrique.mjs suivante            → slug à fabriquer (vide si rien)
//   node scripts/youtube/fabrique.mjs voix <slug> <dir>   → prise privée de Jason
//   node scripts/youtube/fabrique.mjs publier <slug> <dir>
// Dépôt public : la voix de Jason n'est jamais écrite dans le dépôt, un
// artefact ou un cache ; les journaux ne donnent aucune adresse signée.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { controleVideo, controleFiche } from './spec.mjs'
import { controlePartage } from './partage.mjs'

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` }
const PROG = 'data/youtube/programme.json'
const lire = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const fichier = slug => `data/youtube/videos/${slug}.json`
const desc = slug => { const f = `data/youtube/videos/${slug}.description.txt`; return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null }

async function api(chemin, init = {}, essais = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(`${URL_}${chemin}`, { ...init, cache: 'no-store', signal: AbortSignal.timeout(60_000), headers: { ...H, ...(init.headers ?? {}) } })
      if (r.ok) return r
      if (r.status < 500 || i >= essais) throw Object.assign(new Error(`Supabase HTTP ${r.status}`), { fatal: true })
    } catch (e) { if (e.fatal || i >= essais) throw e }
    await new Promise(r => setTimeout(r, i * 10_000))
  }
}

function suivante() {
  const faites = new Set(lire(PROG).videos.filter(v => v.youtube_id).map(v => v.slug))
  const now = Date.now()
  const prets = fs.readdirSync('data/youtube/videos').filter(f => f.endsWith('.json')).map(f => lire(`data/youtube/videos/${f}`))
    .filter(v => v.publication && !faites.has(v.slug) && Date.parse(v.publication) > now).sort((a, b) => a.publication.localeCompare(b.publication))
  if (!prets.length) return
  const v = prets[0], fiche = `data/youtube/fiches/${v.slug}.json`
  const errs = [...controleVideo(v, desc(v.slug)), ...controleFiche(fs.existsSync(fiche) ? lire(fiche) : null, v.slug), ...controlePartage(v)]
  if (errs.length) throw new Error(`${v.slug} refusée : ${errs.join(' ; ')}`)
  console.log(v.slug)
}

async function voix(slug, dir) {
  const v = lire(fichier(slug)), textes = lire('jason-app/lib/social/voix-textes.json')
  // Le ton demandé, sinon un autre ton enregistré ; aucune prise : la vidéo attend
  const voulu = textes[process.env.TON] ? process.env.TON : v.ton
  for (const ton of [voulu, ...Object.keys(textes).filter(t => t !== voulu)]) {
    const l = await (await api('/storage/v1/object/list/voix-privee', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prefix: `${ton}/`, limit: 1, sortBy: { column: 'name', order: 'desc' } }) })).json()
    if (!l.length) continue
    fs.mkdirSync(dir, { recursive: true })
    const brut = path.join(dir, 'prise.bin')
    fs.writeFileSync(brut, Buffer.from(await (await api(`/storage/v1/object/voix-privee/${ton}/${l[0].name}`)).arrayBuffer()))
    // Débruitée, bords coupés, niveau fixe, 24 kHz (le journal ne donne que des niveaux)
    console.error(`ton : ${ton}`)
    execFileSync('python3', ['scripts/youtube/nettoyer.py', 'prise', brut, path.join(dir, 'ref.wav')], { stdio: ['ignore', 2, 2] })
    fs.writeFileSync(path.join(dir, 'ref.txt'), textes[ton].texte)
    fs.rmSync(brut); console.log('prete'); return
  }
  console.error('::notice title=Voix absente::Aucune prise enregistrée : la vidéo attend un enregistrement dans l’admin.')
}

async function envoyer(f, dest, type) {
  await api(`/storage/v1/object/social-post-media/${dest}`, { method: 'POST', headers: { 'content-type': type, 'x-upsert': 'true' }, body: fs.readFileSync(f) })
  return `${URL_}/storage/v1/object/public/social-post-media/${dest}`
}

async function publier(slug, dir) {
  const v = lire(fichier(slug))
  // Make refuse les fichiers de plus de 5 Mo (offre gratuite) : AV1, de plus en plus serré
  const mp4 = path.join(dir, 'youtube.mp4'), duree = lire(path.join(dir, 'temps.json')).duree
  const son = Math.min(96, Math.floor(2_100_000 * 8 / duree / 1000))
  for (const crf of [40, 45, 50, 56]) {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(dir, `${slug}.mp4`), '-c:v', 'libsvtav1', '-preset', '8', '-crf', String(crf), '-pix_fmt', 'yuv420p10le', '-g', '300', '-c:a', 'aac', '-b:a', `${son}k`, '-movflags', '+faststart', mp4], { stdio: ['ignore', 'inherit', 'ignore'] })
    if (fs.statSync(mp4).size < 4_950_000) break
  }
  if (fs.statSync(mp4).size >= 4_950_000) throw new Error('vidéo de plus de 5 Mo, refusée par Make')
  const run = Date.now().toString(36)
  const video_url = await envoyer(mp4, `auto/youtube-${slug}/${run}/video.mp4`, 'video/mp4')
  const thumb_url = await envoyer(path.join(dir, 'miniature.jpg'), `auto/youtube-${slug}/${run}/cover.jpg`, 'image/jpeg')
  const description = desc(slug).replace('{{CHAPITRES}}', fs.readFileSync(path.join(dir, 'chapitres.txt'), 'utf8').trim())
  if (process.env.ESSAI === 'true') { console.log(`essai : ${(fs.statSync(mp4).size / 1e6).toFixed(1)} Mo, ${Math.round(duree)} s, rien envoyé à YouTube, dossier ${run}`); console.log(fs.readFileSync(path.join(dir, 'chapitres.txt'), 'utf8')); return }
  // Un seul envoi, jamais rejoué : un deuxième créerait un doublon sur la chaîne
  const r = await fetch(process.env.MAKE_YOUTUBE_WEBHOOK, { method: 'POST', signal: AbortSignal.timeout(170_000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ video_url, thumb_url, file_name: `${slug}.mp4`, title: v.titre, description, privacy: 'private', publish_at: new Date(v.publication).toISOString(), synthetic: true }) })
  const id = JSON.parse(await r.text().catch(() => '{}') || '{}').id
  if (!r.ok || !/^[\w-]{11}$/.test(id ?? '')) throw new Error(`Make n’a pas confirmé l’envoi (HTTP ${r.status}) : vérifier la chaîne avant de relancer`)
  fs.writeFileSync(path.join(dir, 'youtube_id'), id)
  const p = lire(PROG), l = p.videos.find(x => x.slug === slug) ?? p.videos[p.videos.push({ slug, question: v.question ?? v.titre }) - 1]
  Object.assign(l, { titre: v.titre, etat: 'programmee', youtube_id: id, date: v.publication.slice(0, 10), duree: `${Math.floor(duree / 60)} min ${String(Math.round(duree % 60)).padStart(2, '0')}` })
  fs.writeFileSync(PROG, JSON.stringify(p, null, 2) + '\n')
  // Suivi dans l'admin (vues, publications) : cible déjà publiée, rien ne repart
  try {
    const j = async (t, b) => (await api(`/rest/v1/${t}`, { method: 'POST', headers: { 'content-type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(b) }, 1)).json()
    const [admin] = await (await api('/rest/v1/profiles?select=id&role=eq.admin&limit=1')).json()
    const [post] = await j('social_posts', { created_by: admin.id, body: v.titre, media_urls: [video_url, thumb_url], platforms: ['youtube'], scheduled_at: v.publication, status: 'scheduled' })
    await j('social_post_targets', { post_id: post.id, platform: 'youtube', status: 'published', external_post_id: id, published_at: v.publication })
  } catch (e) { console.log(`::warning title=Suivi admin::${e.message}`) }
  console.log('programmée')
}

const [cmd, slug, dir] = process.argv.slice(2)
await ({ suivante, voix, publier })[cmd](slug, dir)
