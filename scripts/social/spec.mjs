// Fichier de publication déposé par la routine (data/social-queue/*.json) :
// vérification, légendes Facebook / Instagram et créneau de publication
// (24/10/2026). Règles pures, testées par jason-app/lib/social/spec.test.ts.

export const FORMATS = ['reel', 'carrousel', 'photo']
// Huit morceaux joués par de vrais instruments (29/12/2026, musique-source/compositions.py)
export const MUSIQUES = ['terrasse', 'guinguette', 'comptoir', 'soleil', 'groove', 'rivage', 'horizon', 'minuit']
// Anciens noms encore présents dans des fichiers déjà écrits
export const ANCIENNES_MUSIQUES = { lumiere: 'terrasse', matin: 'horizon', elan: 'soleil', calme: 'comptoir' }
export const SLIDE_TYPES = ['couverture', 'point', 'liste', 'chiffre', 'astuce', 'question', 'fin']
// Heure de publication : 17 h UTC (18 h à Paris en hiver, 19 h en été)
export const PUBLISH_HOUR_UTC = 17
// Rythme (24/10/2026, bonnes pratiques : 3 à 5 posts par semaine sur
// Instagram, des stories tous les jours) : 4 posts par semaine, lundi,
// mercredi, vendredi et dimanche (getUTCDay), et une série de stories chaque
// jour, à 11 h UTC (midi à Paris en hiver) les jours sans post, avec le post
// à 17 h UTC les jours de post.
export const POST_DAYS = [1, 3, 5, 0]
export const STORY_HOUR_UTC = 11
export const STORY_TYPES = ['chiffre', 'astuce', 'question', 'point', 'liste', 'couverture']

const EMOJI = /\p{Extended_Pictographic}/u

// Photo d'un fichier, d'une scène ou d'un écran : une image du dépôt (img/…)
// ou « pexels:<recherche ou id> », cherchée par le workflow (scripts/social/photos.mjs).
const photoOk = (p, exists) => p === undefined || /^pexels:.{2,80}$/.test(p) || (/^img\/[\w/.-]+\.(jpg|jpeg|png|webp)$/.test(p) && exists(p))

/** Écrans de stories (types de STORY_TYPES, textes courts) */
function checkFrames(frames, max, exists = (_p) => true) {
  const errs = []
  if (!Array.isArray(frames) || frames.length < 1 || frames.length > max) return [`1 à ${max} écrans`]
  frames.forEach((f, i) => {
    if (!STORY_TYPES.includes(f?.type)) errs.push(`écran ${i + 1} : type inconnu (${STORY_TYPES.join(', ')})`)
    if (!(f?.titre || f?.valeur || f?.texte)) errs.push(`écran ${i + 1} : texte manquant`)
    if ((f?.titre ?? '').replace(/\*/g, '').length > 90) errs.push(`écran ${i + 1} : titre trop long (90 caractères)`)
    if (f?.type === 'liste' && !(Array.isArray(f.items) && f.items.length >= 2 && f.items.length <= 4)) errs.push(`écran ${i + 1} : une liste a 2 à 4 éléments`)
    if (!photoOk(f?.photo, exists)) errs.push(`écran ${i + 1} : photo introuvable (img/… ou pexels:…)`)
  })
  return errs
}

/** Série de stories d'un jour sans post (format « stories ») : vide = publiable. */
/** @param {any} spec @param {{ exists?: (p: string) => boolean }} [opts] */
export function checkStories(spec, { exists = (_p) => true } = {}) {
  const errs = []
  if (!spec || typeof spec !== 'object') return ['fichier illisible']
  if (!/^[a-z0-9-]{3,80}$/.test(spec.slug ?? '')) errs.push('slug manquant ou invalide (minuscules, chiffres, tirets)')
  if (spec.jour !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(spec.jour)) errs.push('jour : AAAA-MM-JJ')
  errs.push(...checkFrames(spec.frames, 4, exists))
  const all = JSON.stringify(spec)
  if (all.includes('—')) errs.push('tiret cadratin interdit')
  if (EMOJI.test(all)) errs.push('emoji interdit')
  if (/(^|[^\p{L}])(réponds|écris|contacte|rejoins|suis|dis)-nous(?![\p{L}])/iu.test(all)) errs.push('« -nous » interdit : Jason parle en « je » (réponds-moi, écris-moi)')
  if (!photoOk(spec.photo, exists)) errs.push('photo introuvable (img/… ou pexels:…)')
  // Thème visuel (19/12/2026) : editorial par défaut, carte ou magazine pour varier
  if (spec.theme !== undefined && !['editorial', 'carte', 'magazine'].includes(spec.theme)) errs.push('theme : editorial, carte ou magazine')
  // Demande reçue (19/11/2026) : publiée au prochain passage, hors calendrier
  if (spec.maintenant !== undefined && spec.maintenant !== true) errs.push('maintenant : true ou absent')
  return errs
}

/**
 * Créneau d'une série de stories : 11 h UTC du jour demandé (ou d'aujourd'hui),
 * à au moins 30 min d'ici, sur un jour sans autre série (dates AAAA-MM-JJ).
 */
/** @param {Date} now @param {string[]} [takenDays] @param {string | null} [jour] */
export function storySlot(now, takenDays = [], jour = null) {
  const taken = new Set(takenDays)
  const base = jour ? new Date(`${jour}T00:00:00Z`) : now
  const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), STORY_HOUR_UTC))
  while (d.getTime() - now.getTime() < 30 * 60_000 || taken.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() + 1)
  return d
}

/** Liste des problèmes du fichier (vide = publiable). */
/** @param {any} spec @param {{ exists?: (p: string) => boolean }} [opts] */
export function checkSpec(spec, { exists = (_p) => true } = {}) {
  const errs = []
  if (!spec || typeof spec !== 'object') return ['fichier illisible']
  if (!/^[a-z0-9-]{3,80}$/.test(spec.slug ?? '')) errs.push('slug manquant ou invalide (minuscules, chiffres, tirets)')
  if (!FORMATS.includes(spec.format)) errs.push(`format inconnu (${FORMATS.join(', ')})`)
  const slides = Array.isArray(spec.slides) ? spec.slides : []
  if (!slides.length) errs.push('aucune diapositive')
  if (slides[0] && slides[0].type !== 'couverture') errs.push('la première diapositive doit être une couverture')
  if (spec.format === 'carrousel' && (slides.length < 3 || slides.length > 9)) errs.push('carrousel : 3 à 9 diapositives (la fin est ajoutée)')
  if (spec.format === 'reel' && (slides.length < 3 || slides.length > 7)) errs.push('Reel : 3 à 7 scènes (la fin est ajoutée)')
  slides.forEach((s, i) => {
    if (!SLIDE_TYPES.includes(s?.type)) errs.push(`diapositive ${i + 1} : type inconnu`)
    if (s?.type === 'liste' && !(Array.isArray(s.items) && s.items.length >= 2 && s.items.length <= 5)) errs.push(`diapositive ${i + 1} : une liste a 2 à 5 éléments`)
    if (s?.type !== 'fin' && !(s?.titre || s?.valeur || s?.texte)) errs.push(`diapositive ${i + 1} : texte manquant`)
    if ((s?.titre ?? '').replace(/\*/g, '').length > 90) errs.push(`diapositive ${i + 1} : titre trop long (90 caractères)`)
    if (!photoOk(s?.photo, exists)) errs.push(`diapositive ${i + 1} : photo introuvable (img/… ou pexels:…)`)
    if (s?.style !== undefined && !(s.type === 'couverture' && s.style === 'jaune')) errs.push(`diapositive ${i + 1} : style « jaune » seulement sur la couverture`)
  })
  if (spec.story !== undefined && spec.story !== false && !(spec.story && typeof spec.story === 'object' && (spec.story.texte === undefined || (typeof spec.story.texte === 'string' && spec.story.texte.replace(/\*/g, '').length <= 90)))) errs.push('story : false, ou { "texte": accroche de 90 caractères au plus }')
  if (spec.story && typeof spec.story === 'object' && spec.story.frames !== undefined) errs.push(...checkFrames(spec.story.frames, 3, exists).map(e => `story : ${e}`))
  const legende = String(spec.legende ?? '')
  if (legende.length < 40) errs.push('légende trop courte')
  if (legende.length > 1800) errs.push('légende trop longue (1 800 caractères)')
  const all = JSON.stringify(spec)
  if (all.includes('—')) errs.push('tiret cadratin interdit')
  if (EMOJI.test(all)) errs.push('emoji interdit')
  // Jason travaille seul (06/12/2026) : « réponds-moi », jamais « réponds-nous »
  if (/(^|[^\p{L}])(réponds|écris|contacte|rejoins|suis|dis)-nous(?![\p{L}])/iu.test(all)) errs.push('« -nous » interdit : Jason parle en « je » (réponds-moi, écris-moi)')
  if (spec.lien && !/^https:\/\/(app\.)?guidhote\.fr(\/|$)/.test(spec.lien)) errs.push('le lien doit pointer vers guidhote.fr')
  // Thème visuel (19/12/2026) : editorial par défaut, carte ou magazine pour varier
  if (spec.theme !== undefined && !['editorial', 'carte', 'magazine'].includes(spec.theme)) errs.push('theme : editorial, carte ou magazine')
  // Post validé par Jason à publier tout de suite (posts épinglés du 01/11/2026), hors calendrier
  if (spec.maintenant !== undefined && spec.maintenant !== true) errs.push('maintenant : true ou absent')
  // Musique du Reel (render.mjs, musiqueDuReel) : une piste de data/social/musique ou false
  if (spec.musique !== undefined && spec.musique !== false && !MUSIQUES.includes(ANCIENNES_MUSIQUES[spec.musique] ?? spec.musique)) errs.push(`musique : ${MUSIQUES.join(', ')} ou false`)
  if (!photoOk(spec.photo, exists)) errs.push('photo introuvable (img/… ou pexels:…)')
  const tags = spec.hashtags ?? []
  // Instagram limite à 5 hashtags par post depuis le 19/12/2025 (annonce d'Adam Mosseri)
  if (!Array.isArray(tags) || tags.length > 5 || tags.some(t => !/^#[\p{L}\p{N}_]{2,40}$/u.test(t))) errs.push('hashtags : 5 au plus (limite Instagram), de la forme #mot')
  return errs
}

/** Lien du site avec les paramètres de suivi de la campagne. */
export function trackedLink(lien, slug, network) {
  if (!lien) return ''
  const u = new URL(lien)
  u.searchParams.set('utm_source', network)
  u.searchParams.set('utm_medium', 'social')
  u.searchParams.set('utm_campaign', slug)
  return u.toString()
}

/**
 * Threads (22/12/2026) : posts propres à Threads, pas une copie d'Instagram
 * (Meta : le contenu pensé pour Threads marche mieux que le contenu repris
 * d'un autre réseau, et ce qui lance une conversation est le plus recommandé).
 * Texte d'abord : une idée, une question ou un avis, 500 caractères au plus
 * lien compris. Un post par jour ouvré, à 8 h 30 (heure d'hiver de Paris).
 */
export const THREADS_MAX = 500
export const THREADS_DAYS = [1, 2, 3, 4, 5]
export const THREADS_HOUR_UTC = 7
export const THREADS_MINUTE = 30

/** Prochain créneau Threads libre, à au moins 2 h d'ici. */
export function threadsSlot(now, takenDays = []) {
  const taken = new Set(takenDays)
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), THREADS_HOUR_UTC, THREADS_MINUTE))
  if (d.getTime() - now.getTime() < 2 * 3600_000) d.setUTCDate(d.getUTCDate() + 1)
  while (taken.has(d.toISOString().slice(0, 10)) || !THREADS_DAYS.includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1)
  return d
}

/** Réglages Threads de la cible : sujet et sondage. */
export function threadsOptions(spec) {
  const o = {}
  if (spec?.sujet) o.topic_tag = String(spec.sujet).trim()
  if (Array.isArray(spec?.sondage)) o.poll = spec.sondage.map(x => String(x).trim())
  return Object.keys(o).length ? o : null
}

/** Texte publié : le texte de la routine, puis le lien suivi s'il y en a un. */
export function threadsText(spec) {
  const link = spec.lien ? trackedLink(spec.lien, spec.slug, 'threads') : ''
  return [String(spec.texte ?? '').trim(), link].filter(Boolean).join('\n\n')
}

/** Spécification du visuel d'un post Threads : une image au format des photos (4:5), thème éditorial. */
export function threadsVisualSpec(spec) {
  if (!spec?.visuel) return null
  return { slug: spec.slug, format: 'photo', theme: 'editorial', ...(spec.photo ? { photo: spec.photo } : {}), legende: spec.texte, story: false,
    slides: [{ type: 'couverture', kicker: spec.visuel.kicker, titre: spec.visuel.titre, sous_titre: spec.visuel.sous_titre }] }
}

/** Vérification d'un post Threads. */
export function checkThreads(spec) {
  const errs = []
  if (spec?.reseau !== 'threads') errs.push('reseau : "threads"')
  if (!/^[a-z0-9-]{3,80}$/.test(spec?.slug ?? '')) errs.push('slug : minuscules, chiffres et tirets')
  const texte = String(spec?.texte ?? '').trim()
  if (texte.length < 40) errs.push('texte trop court (40 caractères au moins)')
  if (threadsText(spec).length > THREADS_MAX) errs.push(`texte trop long : ${THREADS_MAX} caractères au plus, lien compris`)
  if ((texte.match(/#[\p{L}\p{N}_]+/gu) ?? []).length > 1) errs.push('un seul sujet (#) au plus sur Threads')
  const all = JSON.stringify(spec)
  if (all.includes('—')) errs.push('tiret cadratin interdit')
  if (EMOJI.test(all)) errs.push('emoji interdit')
  if (/(^|[^\p{L}])(réponds|écris|contacte|rejoins|suis|dis)-nous(?![\p{L}])/iu.test(all)) errs.push('« -nous » interdit : Jason parle en « je »')
  if (spec?.lien && !/^https:\/\/(app\.)?guidhote\.fr(\/|$)/.test(spec.lien)) errs.push('le lien doit pointer vers guidhote.fr')
  // Visuel facultatif (22/12/2026) : les posts avec image font plus réagir que le texte seul sur Threads (Buffer)
  if (spec?.visuel !== undefined) {
    const v = spec.visuel
    if (!v || typeof v !== 'object' || !String(v.titre ?? '').trim()) errs.push('visuel : { "titre": …, "kicker"?: …, "sous_titre"?: … }')
    else if (String(v.titre).replace(/\*/g, '').length > 70) errs.push('visuel : titre de 70 caractères au plus')
    if (spec.photo !== undefined && !/^(pexels:.{3,80}|img\/.+\.(jpe?g|png|webp))$/.test(String(spec.photo))) errs.push('photo : pexels:<recherche> ou img/…')
  } else if (spec?.photo !== undefined) errs.push('photo seulement avec un visuel')
  // Sujet (un par post) et sondage natif (22/12/2026, audit Threads)
  if (spec?.sujet !== undefined && !/^[^#.&]{2,50}$/.test(String(spec.sujet))) errs.push('sujet : 2 à 50 caractères, sans # . ni &')
  if (spec?.sondage !== undefined) {
    const o = spec.sondage
    if (!Array.isArray(o) || o.length < 2 || o.length > 4 || o.some(x => typeof x !== 'string' || !x.trim() || x.length > 25)) errs.push('sondage : 2 à 4 choix de 25 caractères au plus')
    if (spec.visuel) errs.push('sondage : seulement sur un post sans visuel')
  }
  const extra = Object.keys(spec ?? {}).filter(k => !['reseau', 'slug', 'texte', 'lien', 'pilier', 'maintenant', 'visuel', 'photo', 'sujet', 'sondage'].includes(k))
  if (extra.length) errs.push(`champs inconnus : ${extra.join(', ')}`)
  return errs
}

/** Légendes : Facebook avec le lien cliquable, Instagram avec « lien en bio ». */
export function captions(spec) {
  const tags = (spec.hashtags ?? []).join(' ')
  const fbBase = String(spec.legende_facebook || spec.legende).trim()
  const igBase = String(spec.legende_instagram || spec.legende).trim()
  // 22/12/2026 (audit) : sur Facebook, le lien part en premier commentaire, pas dans la légende
  const fb = [fbBase, spec.lien ? 'Le lien est en commentaire.' : '', tags].filter(Boolean).join('\n\n')
  const ig = [igBase, spec.lien ? 'Le lien est dans la bio : guidhote.fr' : '', tags].filter(Boolean).join('\n\n')
  const fbComment = spec.lien ? `À lire : ${trackedLink(spec.lien, spec.slug, 'facebook')}` : null
  return { facebook: fb, instagram: ig, fbComment }
}

/**
 * Créneau : le prochain 17 h UTC à au moins 2 h d'ici, un jour de post
 * (POST_DAYS), sans autre post programmé (dates déjà prises : AAAA-MM-JJ).
 */
export function nextSlot(now, takenDays = []) {
  const taken = new Set(takenDays)
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), PUBLISH_HOUR_UTC))
  if (d.getTime() - now.getTime() < 2 * 3600_000) d.setUTCDate(d.getUTCDate() + 1)
  while (taken.has(d.toISOString().slice(0, 10)) || !POST_DAYS.includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1)
  return d
}

// ── LinkedIn (20/12/2026, Jason : 3 posts par semaine, tout sourcé) ──────────
// Fichier `"reseau": "linkedin"` : carrousel (images) ou photo, sans story.
// Créneau : mardi, mercredi, jeudi à 8 h UTC (9 h à Paris en hiver).
export const LINKEDIN_DAYS = [2, 3, 4]
export const LINKEDIN_HOUR_UTC = 8

/** Prochain créneau LinkedIn libre, à au moins 2 h d'ici. */
export function linkedinSlot(now, takenDays = []) {
  const taken = new Set(takenDays)
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), LINKEDIN_HOUR_UTC))
  if (d.getTime() - now.getTime() < 2 * 3600_000) d.setUTCDate(d.getUTCDate() + 1)
  while (taken.has(d.toISOString().slice(0, 10)) || !LINKEDIN_DAYS.includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1)
  return d
}

/** Vérification d'un post LinkedIn : règles communes, plus des sources obligatoires. */
export function checkLinkedIn(spec, opts = {}) {
  const errs = checkSpec(spec, opts).filter(e => !e.startsWith('légende trop longue'))
  if (spec.reseau !== 'linkedin') errs.push('reseau : "linkedin"')
  if (!['carrousel', 'photo'].includes(spec.format)) errs.push('LinkedIn : format carrousel ou photo')
  if (spec.story !== undefined && spec.story !== false) errs.push('LinkedIn : pas de story ("story" absent ou false)')
  const legende = String(spec.legende ?? '')
  if (legende.length > 2600) errs.push('légende LinkedIn trop longue (2 600 caractères, sources ajoutées ensuite)')
  const src = spec.sources
  if (!Array.isArray(src) || src.length < 1 || src.length > 6) errs.push('sources : 1 à 6 sources { "titre", "url" } (obligatoires sur LinkedIn)')
  else src.forEach((x, i) => {
    if (!x || typeof x.titre !== 'string' || !x.titre.trim()) errs.push(`source ${i + 1} : titre manquant`)
    if (!x || !/^https:\/\/[^\s]+$/.test(String(x.url ?? ''))) errs.push(`source ${i + 1} : url https manquante`)
  })
  return errs
}

/** Texte publié sur LinkedIn : légende, lien suivi, sources, hashtags. */
export function linkedinCaption(spec) {
  // 22/12/2026 (audit) : aucun lien dans le post (portée), les sources nommées ; liens en premier commentaire
  const names = (spec.sources ?? []).map(x => x.titre.trim().replace(/\s*:\s*$/, ''))
  return [
    String(spec.legende).trim(),
    names.length ? `Sources : ${names.join(' ; ')} (liens en commentaire).` : '',
    (spec.hashtags ?? []).slice(0, 3).join(' '),
  ].filter(Boolean).join('\n\n')
}

/** Premier commentaire LinkedIn : le lien suivi vers le site et les liens des sources. */
export function linkedinFirstComment(spec) {
  const sources = (spec.sources ?? []).map(x => `- ${x.titre.trim()} : ${x.url}`).join('\n')
  return [spec.lien ? `À lire : ${trackedLink(spec.lien, spec.slug, 'linkedin')}` : '', sources ? `Sources :\n${sources}` : ''].filter(Boolean).join('\n\n') || null
}
