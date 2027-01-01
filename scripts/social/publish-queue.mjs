// File des publications réseaux sociaux (24/10/2026), lancée par le workflow
// « Réseaux sociaux » : pour chaque data/social-queue/*.json déposé par la
// routine, vérifie, rend les visuels, les dépose dans Supabase Storage
// (bucket public social-post-media) et programme le post (social_posts +
// social_post_targets) au prochain créneau. Le cron de l'app le publie.
// Puis réécrit data/social/historique.md depuis la base (posts et chiffres,
// jamais de nom de commentateur : dépôt public).
// Aussi (19/11/2026) : photos « pexels:… » cherchées et téléchargées avant le
// rendu (photos.mjs), et stories « Nouvelle demande » pour chaque demande
// d'hôte récente (demandes.mjs), publiées tout de suite.
//   node scripts/social/publish-queue.mjs            file + historique
//   node scripts/social/publish-queue.mjs demandes-compter  demandes à annoncer (nombre)
//   node scripts/social/publish-queue.mjs demandes   stories de demande (passage horaire)
//   node scripts/social/publish-queue.mjs historique  historique seul

import { mesures } from './mesures.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSpec, checkStories, captions, nextSlot, storySlot, checkLinkedIn, linkedinSlot, linkedinCaption, checkThreads, threadsSlot, threadsText, threadsVisualSpec, threadsOptions, linkedinFirstComment } from './spec.mjs'
import { titreDocument } from './formats.mjs'
import { renderFeed, renderDocument, renderReel, renderStory, renderStoryFrames } from './render.mjs'
import { appliquer } from './commentaires.mjs'
import { resolvePhotos, readUsed, writeUsed } from './photos.mjs'
import { regrouper, demandeStories, aAnnoncer, DEMANDES_FENETRE_H, DEMANDES_PAR_JOUR } from './demandes.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const QUEUE = path.join(ROOT, 'data/social-queue')
const MESURES = path.join(ROOT, 'data/social/mesures.md')
const HISTO = path.join(ROOT, 'data/social/historique.md')
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const BUCKET = 'social-post-media'
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.pdf': 'application/pdf' }
// Anti-doublon : le slug exact après la date du dossier (01/12/2026 : « lyon-fete-des-lumieres »
// était pris pour « stories-lyon-fete-des-lumieres », déjà publiée, et le Reel n'est pas parti)
const sameSlug = (url, slug) => String(url).includes(`/auto/`) && new RegExp(`/auto/\\d{4}-\\d{2}-\\d{2}-${slug.replace(/[^a-z0-9-]/gi, '')}/`).test(url)
const USED_FILE = path.join(ROOT, 'data/social/photos-utilisees.json')
const MUSIQUES_FILE = path.join(ROOT, 'data/social/musiques-utilisees.json')
const musiques = readUsed(MUSIQUES_FILE)
const TODAY = new Date().toISOString().slice(0, 10)
const usedPhotos = readUsed(USED_FILE)
let usedChanged = false
async function photos(spec) {
  const ids = await resolvePhotos(spec, { root: ROOT, key: process.env.PEXELS_API_KEY, used: usedPhotos, today: TODAY, log: m => console.log(`::warning title=Photo (${spec.slug})::${m}`) })
  if (ids.length) usedChanged = true
}

// Panne passagère de Supabase (28/10/2026 : HTTP 522 de 9 h à 10 h 50, stories
// du lendemain mises aux refusées) : on réessaie, puis la publication reste
// dans la file au lieu d'être refusée.
const isTransient = err => /HTTP 5\d\d|fetch failed|ECONNRESET|ETIMEDOUT|aborted|timeout/i.test(String(err?.message ?? err))
async function rest(pathq, init = {}) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`${URL_}/rest/v1/${pathq}`, {
        ...init,
        cache: 'no-store',
        signal: AbortSignal.timeout(60000),
        headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(init.headers || {}) },
      })
      const text = await res.text()
      if (!res.ok) throw new Error(`${pathq.split('?')[0]} : HTTP ${res.status} ${text.slice(0, 200)}`)
      return text ? JSON.parse(text) : null
    } catch (err) {
      // Écriture (POST, PATCH) : pas de nouvel essai, elle a pu passer
      if (i >= 4 || !isTransient(err) || (init.method && init.method !== 'GET')) throw err
      await new Promise(r => setTimeout(r, [15000, 45000, 90000][i - 1]))
    }
  }
}

// Un dossier par passage (22/12/2026) : un visuel redessiné porte une nouvelle
// adresse. À la même adresse, navigateurs et réseaux gardaient l'ancienne image
// en cache (cache-control d'un an), Jason voyait encore l'ancien surlignage.
const RUN = Date.now().toString(36)
// Shorts YouTube par Make (22/12/2026) : true une fois le scénario Make testé et le secret MAKE_YOUTUBE_WEBHOOK posé
const YOUTUBE_ACTIF = true
/** Cibles d'une publication ; sans la colonne options (migration 221 pas encore passée), sans elle. */
async function insertTargets(rows) {
  try { return await rest('social_post_targets', { method: 'POST', body: JSON.stringify(rows) }) } catch (err) {
    if (!/options/.test(String(err?.message)) || !rows.some(r => 'options' in r)) throw err
    console.log('::warning title=Colonne options absente::publication sans premier commentaire ni sondage')
    return rest('social_post_targets', { method: 'POST', body: JSON.stringify(rows.map(({ options, ...r }) => r)) })
  }
}

async function upload(file, dest0) {
  const dest = dest0.replace(/^(auto\/[^/]+)\//, `$1/${RUN}/`)
  const res = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${dest}`, {
    method: 'POST',
    cache: 'no-store',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': MIME[path.extname(file)], 'x-upsert': 'true', 'cache-control': '31536000' },
    body: fs.readFileSync(file),
  })
  if (!res.ok) throw new Error(`envoi de ${path.basename(file)} : HTTP ${res.status} ${(await res.text()).slice(0, 200)}`)
  return `${URL_}/storage/v1/object/public/${BUCKET}/${dest}`
}

async function publishOne(file) {
  const spec = JSON.parse(fs.readFileSync(file, 'utf8'))
  const errs = checkSpec(spec, { exists: p => fs.existsSync(path.join(ROOT, p)) })
  if (errs.length) throw new Error(errs.join(' ; '))

  // Déjà programmé (le fichier peut revenir par la fusion de la branche) : ignoré
  const recent = await rest(`social_posts?select=media_urls&created_at=gte.${new Date(Date.now() - 45 * 86400000).toISOString()}`)
  if (recent.some(p => (p.media_urls ?? []).some(u => sameSlug(u, spec.slug)))) return { slug: spec.slug, format: spec.format, slot: 'déjà programmé', images: 0, skipped: true }

  await photos(spec)
  const out = fs.mkdtempSync(path.join(process.env.RUNNER_TEMP || '/tmp', 'social-'))
  const stamp = new Date().toISOString().slice(0, 10)
  const dir = `auto/${stamp}-${spec.slug}`
  let media
  let coverFile
  // Facebook range les images d'un carrousel dans des cases carrées : version carrée, sans « Glisse »
  let facebook = null
  if (spec.format === 'reel') {
    const r = await renderReel(spec, out, musiques)
    if (r.musique) { musiques[r.musique] = new Date().toISOString(); fs.writeFileSync(MUSIQUES_FILE, JSON.stringify(musiques, null, 2) + '\n') }
    media = [await upload(r.mp4, `${dir}/reel.mp4`), await upload(r.cover, `${dir}/cover.jpg`)]
    coverFile = r.cover
    console.log(`::notice title=Reel rendu::${r.seconds.toFixed(1)} s, musique ${r.musique}, ${fs.statSync(r.mp4).size} o`)
  } else {
    const files = await renderFeed(spec, out)
    media = []
    for (const f of files) media.push(await upload(f, `${dir}/${path.basename(f)}`))
    coverFile = files[0]
    if (files.length > 1) {
      facebook = []
      for (const f of await renderFeed(spec, out, { carre: true })) facebook.push(await upload(f, `${dir}/${path.basename(f)}`))
    }
  }
  // Stories du post, publiées en même temps (sauf "story": false) : les écrans
  // de la routine (story.frames) puis l'annonce « Nouveau carrousel »
  const story = []
  if (spec.story !== false) {
    for (const f of spec.story?.frames?.length ? await renderStoryFrames(spec, spec.story.frames, out) : []) story.push(await upload(f, `${dir}/${path.basename(f)}`))
    story.push(await upload(await renderStory(spec, coverFile, out), `${dir}/story-annonce.png`))
  }

  const [admin] = await rest('profiles?select=id&role=eq.admin&limit=1')
  const upcoming = await rest(`social_posts?select=scheduled_at&status=eq.scheduled&platforms=cs.{facebook}&scheduled_at=gte.${new Date().toISOString()}`)
  // « maintenant » : post validé par Jason, publié au prochain passage (hors calendrier, ne prend pas de créneau)
  const slot = spec.maintenant ? new Date(Date.now() + 60000) : nextSlot(new Date(), upcoming.map(p => String(p.scheduled_at).slice(0, 10)))
  const c = captions(spec)
  const [post] = await rest('social_posts', { method: 'POST', body: JSON.stringify({
    created_by: admin.id, body: c.facebook, media_urls: media, platforms: ['facebook', 'instagram'], scheduled_at: slot.toISOString(), status: 'scheduled',
  }) })
  await insertTargets([
    { post_id: post.id, platform: 'facebook', status: 'pending', body_override: null, media_override: facebook, options: c.fbComment ? { first_comment: c.fbComment } : null },
    { post_id: post.id, platform: 'instagram', status: 'pending', body_override: c.instagram, media_override: null, options: null },
  ])
  // YouTube (22/12/2026) : le Reel part aussi en Short sur la chaîne, si elle est connectée
  // En pause tant que Google n'a pas validé le projet (audit des services d'API YouTube) :
  // avant l'audit, les vidéos envoyées par l'API restent privées et verrouillées.
  // Envoi par Make (la connexion YouTube est tenue par Make, pas dans social_accounts)
  if (spec.format === 'reel' && YOUTUBE_ACTIF) {
    {
      const desc = [String(spec.legende).trim(), spec.lien ? `À lire : ${spec.lien}` : '', '#Shorts #locationcourteduree #airbnb'].filter(Boolean).join('\n\n')
      await insertTargets([{ post_id: post.id, platform: 'youtube', status: 'pending', body_override: desc, options: null }])
      await rest(`social_posts?id=eq.${post.id}`, { method: 'PATCH', body: JSON.stringify({ platforms: ['facebook', 'instagram', 'youtube'] }) }).catch(() => {})
    }
  }
  // Cibles story à part : si la migration 160 manque, le post part quand même
  if (story.length) {
    await rest('social_post_targets', { method: 'POST', body: JSON.stringify(['facebook_story', 'instagram_story'].map(platform => (
      { post_id: post.id, platform, status: 'pending', body_override: null, media_override: story }))) })
      .catch(err => console.log(`::warning title=Story non programmée::${err.message}`))
  }
  fs.rmSync(out, { recursive: true, force: true })
  return { slug: spec.slug, format: spec.format, slot: slot.toISOString(), images: media.length + story.length }
}

/**
 * Post LinkedIn (20/12/2026) : rendu comme un carrousel, publié par la page
 * entreprise. Tant qu'aucune page LinkedIn n'est connectée dans l'admin, le
 * fichier reste dans la file (rien n'est programmé ni perdu).
 */
async function publishLinkedIn(file) {
  const spec = JSON.parse(fs.readFileSync(file, 'utf8'))
  const errs = checkLinkedIn(spec, { exists: p => fs.existsSync(path.join(ROOT, p)) })
  if (errs.length) throw new Error(errs.join(' ; '))
  const accounts = await rest('social_accounts?select=id&platform=eq.linkedin&status=eq.active')
  if (!accounts.length) return { slug: spec.slug, format: spec.format, slot: 'en attente de la page LinkedIn (non connectée)', images: 0, keep: true }
  const recent = await rest(`social_posts?select=media_urls&created_at=gte.${new Date(Date.now() - 45 * 86400000).toISOString()}`)
  if (recent.some(p => (p.media_urls ?? []).some(u => sameSlug(u, spec.slug)))) return { slug: spec.slug, format: spec.format, slot: 'déjà programmé', images: 0, skipped: true }
  await photos(spec)
  const out = fs.mkdtempSync(path.join(process.env.RUNNER_TEMP || '/tmp', 'social-'))
  const dir = `auto/${new Date().toISOString().slice(0, 10)}-${spec.slug}`
  const media = []
  // Carrousel : les diapositives servent d'aperçu dans l'app, LinkedIn reçoit
  // le document PDF (media_override). Plusieurs images feraient une mosaïque.
  const carrousel = spec.format === 'carrousel'
  for (const f of await renderFeed(spec, out, { carre: !carrousel })) media.push(await upload(f, `${dir}/${path.basename(f)}`))
  const document = carrousel ? [await upload(await renderDocument(spec, out), `${dir}/document.pdf`)] : null
  const [admin] = await rest('profiles?select=id&role=eq.admin&limit=1')
  const upcoming = await rest(`social_posts?select=scheduled_at&status=eq.scheduled&platforms=cs.{linkedin}&scheduled_at=gte.${new Date().toISOString()}`)
  const slot = spec.maintenant ? new Date(Date.now() + 60000) : linkedinSlot(new Date(), upcoming.map(p => String(p.scheduled_at).slice(0, 10)))
  const body = linkedinCaption(spec)
  const [post] = await rest('social_posts', { method: 'POST', body: JSON.stringify({
    created_by: admin.id, body, media_urls: media, platforms: ['linkedin'], scheduled_at: slot.toISOString(), status: 'scheduled',
  }) })
  const fc = linkedinFirstComment(spec)
  await insertTargets([{ post_id: post.id, platform: 'linkedin', status: 'pending', body_override: null, media_override: document, options: { ...(fc ? { first_comment: fc } : {}), ...(document ? { document_title: titreDocument(spec) } : {}) } }])
  fs.rmSync(out, { recursive: true, force: true })
  return { slug: spec.slug, format: spec.format, slot: slot.toISOString(), images: media.length }
}

/** Série de stories d'un jour sans post (fichier « format": "stories" ») */
async function publishStories(file) {
  return publishStoriesSpec(JSON.parse(fs.readFileSync(file, 'utf8')))
}

// Corps des séries « Nouvelle demande » : elles ne prennent pas le créneau du jour
const DEMANDE_PREFIX = 'Demande : '

async function publishStoriesSpec(spec) {
  const errs = checkStories(spec, { exists: p => fs.existsSync(path.join(ROOT, p)) })
  if (errs.length) throw new Error(errs.join(' ; '))
  const recent = await rest(`social_posts?select=media_urls&created_at=gte.${new Date(Date.now() - 45 * 86400000).toISOString()}`)
  if (recent.some(p => (p.media_urls ?? []).some(u => sameSlug(u, spec.slug)))) return { slug: spec.slug, slot: 'déjà programmée', images: 0 }

  const today = new Date().toISOString().slice(0, 10)
  const taken = await rest(`social_posts?select=scheduled_at,body&status=neq.failed&platforms=cs.{instagram_story}&platforms=not.cs.{instagram}&scheduled_at=gte.${today}T00:00:00Z`)
  const slot = spec.maintenant
    ? new Date(Date.now() + 60000)
    : storySlot(new Date(), taken.filter(p => !String(p.body ?? '').startsWith(DEMANDE_PREFIX)).map(p => String(p.scheduled_at).slice(0, 10)), spec.jour ?? null)
  await photos(spec)
  const out = fs.mkdtempSync(path.join(process.env.RUNNER_TEMP || '/tmp', 'stories-'))
  const dir = `auto/${slot.toISOString().slice(0, 10)}-${spec.slug}`
  const frames = []
  for (const f of await renderStoryFrames(spec, spec.frames, out)) frames.push(await upload(f, `${dir}/${path.basename(f)}`))
  const [admin] = await rest('profiles?select=id&role=eq.admin&limit=1')
  const resume = spec.frames.map(f => String(f.titre || f.valeur || f.texte || '').replace(/\*/g, '')).join(' / ')
  const isDemande = spec.slug.startsWith('demande-')
  const [post] = await rest('social_posts', { method: 'POST', body: JSON.stringify({
    created_by: admin.id, body: `${isDemande ? DEMANDE_PREFIX : 'Stories : '}${resume}`.slice(0, 300), media_urls: frames, platforms: ['facebook_story', 'instagram_story'], scheduled_at: slot.toISOString(), status: 'scheduled',
  }) })
  await rest('social_post_targets', { method: 'POST', body: JSON.stringify(['facebook_story', 'instagram_story'].map(platform => (
    { post_id: post.id, platform, status: 'pending', body_override: null, media_override: frames }))) })
  fs.rmSync(out, { recursive: true, force: true })
  return { slug: spec.slug, slot: slot.toISOString(), images: frames.length }
}

/**
 * Stories « Nouvelle demande » : demandes d'hôtes des DEMANDES_FENETRE_H
 * dernières heures pas encore annoncées, DEMANDES_PAR_JOUR séries au plus par
 * jour. Seules les colonnes affichables sont lues (ni nom, ni e-mail, ni
 * téléphone, ni message, ni budget). Renvoie le nombre de séries programmées.
 */
async function demandesAAnnoncer() {
  const since = new Date(Date.now() - DEMANDES_FENETRE_H * 3600000).toISOString()
  const rows = await rest(`demandes_hotes?select=id,created_at,groupe,metier,ville,logement,quand,frequence,etablissement,status,sent_to,apercus_to&created_at=gte.${since}&order=created_at.asc&limit=100`)
  if (!rows.length) return []
  const recent = await rest(`social_posts?select=media_urls,body,created_at&created_at=gte.${new Date(Date.now() - 4 * 86400000).toISOString()}`)
  const faits = new Set(recent.flatMap(p => (p.media_urls ?? []).map(u => (/\/auto\/\d{4}-\d{2}-\d{2}-(demande-[a-z0-9]+)\//.exec(u) ?? [])[1]).filter(Boolean)))
  const duJour = recent.filter(p => String(p.body ?? '').startsWith(DEMANDE_PREFIX) && String(p.created_at).slice(0, 10) === TODAY).length
  return aAnnoncer(regrouper(rows), faits, DEMANDES_PAR_JOUR - duJour)
}

async function annoncerDemandes() {
  let n = 0
  for (const g of await demandesAAnnoncer()) {
    try {
      const r = await publishStoriesSpec(demandeStories(g))
      if (r.images) n++
      console.log(`::notice title=Story de demande::${r.slug} (${r.images} écrans) le ${r.slot}`)
    } catch (err) { console.log(`::warning title=Story de demande non programmée::${err.message.slice(0, 160)}`) }
  }
  return n
}

/** Publication tout de suite (stories de demande), sans attendre le passage de 11 h ou 17 h. */
async function dispatchNow() {
  if (!process.env.SOCIAL_CRON_SECRET) return
  // La publication réserve chaque post (statut « publishing » posé sous condition) : pas de doublon possible
  await new Promise(r => setTimeout(r, 65000))
  const res = await fetch('https://app.guidhote.fr/api/cron/social-dispatch', { headers: { Authorization: `Bearer ${process.env.SOCIAL_CRON_SECRET}` }, cache: 'no-store' }).catch(() => null)
  const json = res ? await res.json().catch(() => null) : null
  console.log(`::notice title=Publication lancée::HTTP ${res?.status ?? 'réseau'} ${JSON.stringify({ processed: json?.processed, remaining: json?.remaining })}`)
}

/** Historique lu par la routine : anti-doublon des sujets et chiffres du rapport. */
/** Visites venues des réseaux, par pages de 1 000 (limite de Supabase). */
async function toutesVisites(depuis) {
  const out = []
  for (let i = 0; i < 20; i++) {
    const r = await rest(`site_visits?select=utm_source,utm_medium,utm_campaign&utm_source=in.(facebook,instagram,threads,linkedin,youtube,pinterest)&created_at=gte.${depuis}&order=id&limit=1000&offset=${i * 1000}`)
    out.push(...r)
    if (r.length < 1000) break
  }
  return out
}

async function writeMesures() {
  const depuis = new Date(Date.now() - 45 * 86400000).toISOString()
  const [posts, visites, epingles] = await Promise.all([
    rest(`social_posts?select=body,media_urls,scheduled_at,social_post_targets(platform,status,published_at,like_count,comment_count,view_count,reach_count,save_count,share_count)&scheduled_at=gte.${depuis}&order=scheduled_at.desc&limit=300`),
    toutesVisites(depuis),
    rest('pinterest_pins?select=slug,vues,enregistrements,clics,clics_site,cree_le&order=vues.desc&limit=200').catch(() => []),
  ])
  fs.writeFileSync(MESURES, mesures({ posts, visites, epingles, maintenant: new Date() }))
}

async function writeHistory() {
  const posts = await rest('social_posts?select=id,body,platforms,media_urls,scheduled_at,status,created_at,social_post_targets(platform,status,like_count,comment_count,published_at,error)&order=created_at.desc&limit=120')
  const comments = await rest('social_comments?select=reply_status,created_at&created_at=gte.' + new Date(Date.now() - 30 * 86400000).toISOString()).catch(() => [])
  const fmt = p => !(p.platforms ?? []).includes('facebook') && (p.platforms ?? []).includes('instagram_story') ? `${String(p.body ?? '').startsWith(DEMANDE_PREFIX) ? 'stories demande' : 'stories'} (${(p.media_urls ?? []).length} écrans)` : (p.media_urls ?? []).some(u => /\.mp4/i.test(u)) ? 'reel' : (p.media_urls ?? []).length > 1 ? 'carrousel' : (p.media_urls ?? []).length ? 'photo' : 'texte'
  const firstLine = b => String(b ?? '').split('\n').find(l => l.trim())?.slice(0, 110) ?? ''
  const slugOf = p => ((p.media_urls ?? [])[0]?.match(/\/auto\/\d{4}-\d{2}-\d{2}-([a-z0-9-]+)\//) ?? [])[1] ?? '(manuel)'
  const lines = posts.map(p => {
    const t = p.social_post_targets ?? []
    const st = pf => { const x = t.find(y => y.platform === pf); return x ? `${x.status}${x.status === 'published' ? ` ${x.like_count ?? 0} j'aime ${x.comment_count ?? 0} comm.` : ''}` : '-' }
    const story = t.some(y => y.platform.endsWith('_story')) ? ` · stories FB ${st('facebook_story')} IG ${st('instagram_story')}` : ''
    const li = ((p.platforms ?? []).includes('linkedin') ? ` · LinkedIn ${st('linkedin')}` : '') + ((p.platforms ?? []).includes('threads') ? ` · Threads ${st('threads')}` : '')
    return `- ${String(p.scheduled_at || p.created_at).slice(0, 10)} · ${fmt(p)} · ${slugOf(p)} · FB ${st('facebook')} · IG ${st('instagram')}${story}${li} · « ${firstLine(p.body).replace(/\|/g, '/')} »`
  })
  const count = s => comments.filter(c => c.reply_status === s).length
  const md = `# Historique des publications réseaux sociaux

Réécrit par le workflow « Réseaux sociaux » depuis la base (ne pas modifier à la main). Les plus récentes en premier.
Format : date prévue · format · sujet (slug) · Facebook · Instagram · première ligne de la légende.

Commentaires des 30 derniers jours : ${comments.length} (nouveaux ${count('nouveau')}, réponses en attente d'envoi ${count('a_envoyer')}, envoyées ${count('envoye')}, ignorés ${count('ignore')}, échecs ${count('echec')}).
Mis à jour le ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC.

${lines.join('\n') || '- (aucune publication)'}
`
  fs.mkdirSync(path.dirname(HISTO), { recursive: true })
  fs.writeFileSync(HISTO, md)
  // Mesures pour apprendre (24/12/2026) : un échec garde le fichier précédent
  await writeMesures().catch(err => { console.log(`::warning title=Mesures non mises à jour::${err.message.slice(0, 160)}`) })
}

if (!URL_ || !KEY) { console.log('::error::NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant'); process.exit(1) }

let failed = 0
let replies = 0
if (process.argv[2] === 'demandes-compter') {
  // Avant d'installer Chromium : y a-t-il une demande à annoncer ? (nombre seulement)
  const n = (await demandesAAnnoncer().catch(err => { console.log(`::warning title=Demandes non lues::${err.message.slice(0, 160)}`); return [] })).length
  console.log(`Demandes à annoncer : ${n}`)
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `demandes=${n}\n`)
  process.exit(0)
}
if (process.argv[2] === 'demandes') {
  // Passage horaire : rien d'autre que les demandes
  const n = await annoncerDemandes().catch(err => { console.log(`::warning title=Demandes non lues::${err.message.slice(0, 160)}`); return 0 })
  if (n) await dispatchNow()
  if (usedChanged) writeUsed(USED_FILE, usedPhotos, TODAY)
  fs.rmSync(path.join(ROOT, 'tmp-social'), { recursive: true, force: true })
  if (n) await writeHistory().catch(err => { console.log(`::warning title=Historique non mis à jour::${err.message.slice(0, 120)}`) })
  console.log(`Stories de demande programmées : ${n}`)
  process.exit(0)
}
/**
 * Post Threads (22/12/2026) : texte écrit pour Threads, sans visuel. Tant que
 * le compte Threads n'est pas connecté, le fichier reste dans la file.
 */
async function publishThreads(file) {
  const spec = JSON.parse(fs.readFileSync(file, 'utf8'))
  const errs = checkThreads(spec)
  if (errs.length) throw new Error(errs.join(' ; '))
  const accounts = await rest('social_accounts?select=id&platform=eq.threads&status=eq.active')
  if (!accounts.length) return { slug: spec.slug, format: 'texte', slot: 'en attente du compte Threads (non connecté)', images: 0, keep: true }
  const body = threadsText(spec)
  const recent = await rest(`social_posts?select=body,scheduled_at&platforms=cs.{threads}&created_at=gte.${new Date(Date.now() - 45 * 86400000).toISOString()}`)
  if (recent.some(p => p.body === body)) return { slug: spec.slug, format: 'texte', slot: 'déjà programmé', images: 0, skipped: true }
  // Visuel facultatif : une image rendue comme une photo du fil (thème éditorial)
  let media = []
  const vis = threadsVisualSpec(spec)
  if (vis) {
    await photos(vis)
    const out = fs.mkdtempSync(path.join(process.env.RUNNER_TEMP || '/tmp', 'social-'))
    const dir = `auto/${new Date().toISOString().slice(0, 10)}-threads-${spec.slug}`
    for (const f of await renderFeed(vis, out)) media.push(await upload(f, `${dir}/${path.basename(f)}`))
    fs.rmSync(out, { recursive: true, force: true })
  }
  const [admin] = await rest('profiles?select=id&role=eq.admin&limit=1')
  const now = new Date().toISOString()
  const slot = spec.maintenant ? new Date(Date.now() + 60000) : threadsSlot(new Date(), recent.filter(p => p.scheduled_at >= now).map(p => String(p.scheduled_at).slice(0, 10)))
  const [post] = await rest('social_posts', { method: 'POST', body: JSON.stringify({
    created_by: admin.id, body, media_urls: media, platforms: ['threads'], scheduled_at: slot.toISOString(), status: 'scheduled',
  }) })
  await insertTargets([{ post_id: post.id, platform: 'threads', status: 'pending', body_override: null, options: threadsOptions(spec) }])
  return { slug: spec.slug, format: media.length ? 'photo' : 'texte', slot: slot.toISOString(), images: media.length }
}

if (process.argv[2] !== 'historique') {
  const files = fs.existsSync(QUEUE) ? fs.readdirSync(QUEUE).filter(f => f.endsWith('.json')).sort() : []
  for (const f of files) {
    const file = path.join(QUEUE, f)
    // Réponses aux commentaires écrites par la routine
    if (f.startsWith('reponses-')) {
      try {
        const r = await appliquer(file)
        replies += r.n
        console.log(`::notice title=Réponses de la routine (${f})::${r.n} commentaire(s) traité(s)`)
        for (const e of r.errs) console.log(`::warning title=Réponse refusée (${f})::${e}`)
      } catch (err) { failed++; console.log(`::error title=Réponses (${f})::${err.message}`) }
      fs.rmSync(file)
      continue
    }
    try {
      const head = JSON.parse(fs.readFileSync(file, 'utf8'))
      const isStories = head?.format === 'stories'
      const isLinkedIn = head?.reseau === 'linkedin'
      const isThreads = head?.reseau === 'threads'
      const r = isThreads ? await publishThreads(file) : isLinkedIn ? await publishLinkedIn(file) : isStories ? await publishStories(file) : await publishOne(file)
      console.log(`::notice title=${isThreads ? 'Threads programmé' : isLinkedIn ? 'LinkedIn programmé' : isStories ? 'Stories programmées' : 'Publication programmée'}::${r.slug} (${r.format ?? 'stories'}, ${r.images} média) le ${r.slot}`)
      if (!r.keep) fs.rmSync(file)
    } catch (err) {
      failed++
      if (isTransient(err)) {
        // 30/10/2026 : la base décroche certains matins ; la publication reste dans la file et
        // un passage suivant (11 h 05, 19 h 15 UTC) la reprend. Échec franc seulement si sa
        // date de publication est déjà passée (elle ne partira plus à l'heure).
        const jour = /^(\d{4}-\d{2}-\d{2})/.exec(f)?.[1]
        const enRetard = !!jour && jour < new Date().toISOString().slice(0, 10)
        if (!enRetard) failed--
        console.log(`::${enRetard ? 'error' : 'warning'} title=Supabase indisponible (${f})::gardée dans la file, nouvel essai au prochain passage : ${err.message.slice(0, 120)}`)
        continue
      }
      console.log(`::error title=Publication refusée (${f})::${err.message}`)
      // Gardée de côté pour que la routine voie le refus et corrige
      fs.mkdirSync(path.join(ROOT, 'data/social/refusees'), { recursive: true })
      fs.writeFileSync(path.join(ROOT, 'data/social/refusees', f.replace(/\.json$/, '.txt')), `${new Date().toISOString()}\n${err.message}\n`)
      fs.renameSync(file, path.join(ROOT, 'data/social/refusees', f))
    }
  }
}
if (usedChanged) writeUsed(USED_FILE, usedPhotos, TODAY)
fs.rmSync(path.join(ROOT, 'tmp-social'), { recursive: true, force: true })
// Réponses publiées tout de suite plutôt qu'au prochain passage (10 h ou 21 h)
if (replies && process.env.SOCIAL_CRON_SECRET) {
  const res = await fetch('https://app.guidhote.fr/api/cron/social-ops?do=replies', { headers: { Authorization: `Bearer ${process.env.SOCIAL_CRON_SECRET}` }, cache: 'no-store' }).catch(() => null)
  const json = res ? await res.json().catch(() => null) : null
  console.log(`::notice title=Réponses publiées::${JSON.stringify(json?.replies ?? { erreur: res?.status ?? 'réseau' })}`)
}
await writeHistory().catch(err => { console.log(`::warning title=Historique non mis à jour::${err.message.slice(0, 120)}`) })
if (failed) process.exitCode = 1
