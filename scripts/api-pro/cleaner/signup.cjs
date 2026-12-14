// Vercel serverless function : inscription équipe ménage LCD self-service.
// Flow : form (email + password + infos) → crée compte Supabase Auth
// + insert pending_payment + détermine tier → crée Stripe Checkout
// session → renvoie l'URL au form qui redirige.
// Activation publique de la fiche au webhook customer.subscription.created.
// Après paiement, l'équipe se connecte sur app.guidhote.fr et gère
// sa fiche depuis /dashboard/ma-fiche-menage.

const { adminEmail } = require('../../lib/pro-contact-email.cjs')
const { findOrCreateCustomer } = require('../../lib/stripe-customer.cjs')
const parrainage = require('../../lib/parrainage.cjs')
const revendication = require('../../lib/revendication.cjs')
const extras = require('../../lib/pro-signup-extras.cjs')
const offre = require('../../lib/pro-offre.cjs')
const KIND = 'cleaner'
// Mêmes clés que scripts/lib/pro-clienteles.mjs et jason-app/lib/pros/clienteles.ts
const CLIENTELE_KEYS = ['lcd', 'hotel', 'conciergerie', 'gite']
const readClienteles = raw => CLIENTELE_KEYS.filter(k => Array.isArray(raw) && raw.includes(k))
const FOUNDER_QUOTA = 20
const FOUNDER_PRICE_ID = process.env.STRIPE_CLEANER_FOUNDER_PRICE_ID || ''
const STANDARD_PRICE_ID = process.env.STRIPE_CLEANER_STANDARD_PRICE_ID || ''
const SITE_URL = 'https://guidhote.fr'

const rateLimitMap = new Map()
function isRateLimited(key, max, windowMs) {
  const now = Date.now()
  const entry = rateLimitMap.get(key)
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs })
    return false
  }
  if (entry.count >= max) return true
  entry.count++
  return false
}
function getClientIp(req) {
  return (req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    || req.headers['x-real-ip'] || 'unknown'
}

const ALLOWED_PRESTATIONS = new Set([
  'menage_standard', 'gestion_linge', 'repassage', 'reapprovisionnement',
  'etat_des_lieux_photo', 'petite_maintenance', 'nettoyage_exterieur', 'gestion_dechets',
])
const ALLOWED_EQUIPE = new Set(['solo', 'duo', 'equipe_3_5', 'equipe_6_plus'])
const ALLOWED_DELAI = new Set(['jour_meme', '24h', '48h', '72h'])
const ALLOWED_LANGUES = new Set(['fr', 'en', 'es', 'it', 'de', 'pt', 'ar', 'zh'])

async function createAuthUser({ supabaseUrl, serviceKey, email, password, fullName }) {
  const res = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, signup_source: 'annuaire_menage' },
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    console.error('[cleaner/signup] auth user create failed', res.status, data)
    return { error: data?.msg || data?.message || 'Erreur création compte', status: res.status }
  }
  return { userId: data?.id || data?.user?.id }
}

// Provenance de l'inscription (10/10/2026) : point d'entrée de la visite envoyé
// par le formulaire (nav.js, sessionStorage jm_acq). Même nettoyage que
// jason-app/lib/acquisition/rules.ts. Écrite seulement si le compte n'en a pas
// déjà une ; sans la migration 126, la requête échoue sans rien bloquer.
function cleanAcq(input) {
  if (!input || typeof input !== 'object') return null
  const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '')
  const out = {}
  const source = s(input.source, 80).toLowerCase()
  const medium = s(input.medium, 80).toLowerCase()
  const campaign = s(input.campaign, 100)
  let ref = s(input.ref, 200).toLowerCase()
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(ref) || /(^|\.)(guidhote\.fr|jasonmarinho\.com)$/.test(ref)) ref = '' // ancien-domaine
  let landing = s(input.landing, 300).split(/[?#]/)[0]
  if (!landing.startsWith('/')) landing = ''
  const at = s(input.at, 40)
  if (source) out.source = source
  if (medium) out.medium = medium
  if (campaign) out.campaign = campaign
  if (ref) out.ref = ref
  if (landing) out.landing = landing
  if (at && !Number.isNaN(Date.parse(at))) out.at = new Date(at).toISOString()
  return Object.keys(out).some(k => k !== 'at') ? out : null
}

async function saveAcquisition({ supabaseUrl, serviceKey, userId, acq }) {
  const clean = cleanAcq(acq)
  if (!clean || !userId) return
  await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userId}&acquisition=is.null`, {
    method: 'PATCH',
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ acquisition: clean }),
  }).catch(() => { /* jamais bloquant */ })
}

async function setProfileRole({ supabaseUrl, serviceKey, userId, role, fullName }) {
  await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userId}`, {
    method: 'PATCH',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ role, full_name: fullName }),
  }).catch(err => console.warn('[cleaner/signup] profile role patch failed', err))
}

async function createCheckoutSession({ stripeKey, priceId, email, metadata, name }) {
  const params = new URLSearchParams()
  params.append('mode', 'subscription')
  // Un seul client Stripe par adresse : celui de sa fiche précédente s'il existe
  const customerId = await findOrCreateCustomer(stripeKey, email, name)
  if (customerId) params.append('customer', customerId)
  else params.append('customer_email', email)
  params.append('line_items[0][price]', priceId)
  params.append('line_items[0][quantity]', '1')
  // Retour du paiement : connecté directement à Ma fiche (24/10/2026)
  params.append('success_url', extras.successUrl('menage'))
  params.append('cancel_url', `${SITE_URL}/annuaires/menage/inscription/confirmation?status=cancel`)
  params.append('locale', 'fr')
  params.append('allow_promotion_codes', 'true')
  for (const [k, v] of Object.entries(metadata)) {
    params.append(`metadata[${k}]`, String(v))
    params.append(`subscription_data[metadata][${k}]`, String(v))
  }
  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params,
  })
  if (!res.ok) {
    const txt = await res.text()
    console.error('[cleaner/signup] stripe checkout failed', res.status, txt)
    let detail = 'Stripe a refusé la création de la session.'
    try {
      const j = JSON.parse(txt)
      if (j?.error?.message) detail = j.error.message
    } catch {}
    return { error: `Stripe ${res.status} : ${detail}` }
  }
  const data = await res.json()
  return { url: data.url || null }
}

// Rollback : supprime le compte Auth + la row cleaner créés avant que
// Stripe ne plante, pour éviter les orphelins qui empêcheraient un
// nouvel essai avec le même email (UNIQUE constraint).
async function rollback({ supabaseUrl, serviceKey, userId, cleanerId }) {
  if (cleanerId) {
    await fetch(`${supabaseUrl}/rest/v1/cleaners?id=eq.${cleanerId}`, {
      method: 'DELETE',
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    }).catch(() => {})
  }
  if (userId) {
    await fetch(`${supabaseUrl}/auth/v1/admin/users/${userId}`, {
      method: 'DELETE',
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    }).catch(() => {})
  }
}

// Places Fondateur : une inscription non payée ne garde sa place que 7 jours
// (même règle que jason-app/lib/pros/founder-seats.ts, garder identiques).
function founderSeatOr() {
  const cutoff = new Date(Date.now() - 7 * 86400000).toISOString().replace(/\.\d{3}Z$/, 'Z')
  return `or=(status.in.(active,approved_pending_payment),and(status.eq.pending_payment,created_at.gte.${cutoff}))`
}

// Inscription reprise avec le même e-mail : le mot de passe saisi est-il celui
// du compte déjà créé ? (avant : le compte était supprimé puis recréé, ce qui
// aurait effacé un compte hôte qui avait commencé sa fiche depuis l'app).
async function passwordUserId({ supabaseUrl, serviceKey, email, password }) {
  try {
    const r = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: serviceKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!r.ok) return null
    const j = await r.json()
    return j && j.user && j.user.id ? j.user.id : null
  } catch {
    return null
  }
}

// Adresse de site tolérante (15/10/2026) : « monsite.fr » reçoit https://,
// « @compte » devient le lien Instagram. Même règle que le formulaire.
function normUrl(v) {
  v = String(v || '').trim().replace(/\s+/g, '')
  if (!v) return ''
  if (/^@[\w.]{1,30}$/.test(v)) return 'https://www.instagram.com/' + v.slice(1)
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '')
  return v.slice(0, 300)
}
const urlOk = (v) => /^https?:\/\/[^\s\/.]+(\.[^\s\/.]+)+/i.test(v)

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const ip = getClientIp(req)
  let body = req.body
  if (typeof body === 'string') { try { body = JSON.parse(body) } catch { body = {} } }
  body = body || {}

  // Photos envoyées une par une juste après l'inscription (24/10/2026)
  if (body.action === 'photo') {
    if (isRateLimited(`photo:${ip}`, 30, 15 * 60 * 1000)) return res.status(429).json({ error: 'Trop d’envois, réessaie dans quelques minutes.' })
    const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL
    const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!SUPA || !KEY) return res.status(500).json({ error: 'Service indisponible' })
    const out = await extras.handlePhoto({ table: 'cleaners', body, supabaseUrl: SUPA, serviceKey: KEY })
    return res.status(out.status).json(out.body)
  }

  // Vérification en direct dans le formulaire (prénom, nom, téléphone, SIRET) : rien n'est créé
  if (body.action === 'verifier') {
    if (isRateLimited(`verif:${ip}`, 15, 15 * 60 * 1000)) return res.status(429).json({ error: 'Trop de vérifications, réessaie dans quelques minutes.' })
    const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL
    const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!SUPA || !KEY) return res.status(500).json({ error: 'Service indisponible' })
    const v = await offre.verifierIdentite({ kind: KIND, body, supabaseUrl: SUPA, serviceKey: KEY, email: String(body.email || '').trim().toLowerCase() })
    return res.status(v.ok ? 200 : v.status).json(v.ok ? { ok: true } : { error: v.error, champ: v.champ })
  }

  if (isRateLimited(`ip:${ip}`, 3, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Trop de tentatives. Réessaye dans 15 minutes.' })
  }


  if (body.website) return res.status(200).json({ ok: true })
  if (body.t && typeof body.t === 'number' && Date.now() - body.t < 3000) return res.status(200).json({ ok: true })

  // Nom affiché : celui du formulaire, sinon prénom et nom (obligatoires depuis le 06/12/2026)
  const fullName = String(body.fullName || [body.prenom, body.nom].filter(Boolean).join(' ') || '').trim().slice(0, 100)
  const pseudo = String(body.pseudo || '').trim().slice(0, 100)
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200)
  const password = String(body.password || '')
  const ville = extras.villeCasse(String(body.ville || '').slice(0, 80))
  const zoneCouverte = String(body.zoneCouverte || '').trim().slice(0, 200)
  const siteUrl = normUrl(body.siteUrl)
  const instagramHandle = extras.instaHandle(body.instagramHandle)
  const telephone = String(body.telephone || '').trim().slice(0, 30)
  const tarifForfaitMin = parseInt(body.tarifForfaitMin || '0', 10) || null
  const tarifForfaitMax = parseInt(body.tarifForfaitMax || '0', 10) || null
  const tarifHeure = parseInt(body.tarifHeure || '0', 10) || null
  const equipeType = String(body.equipeType || '').trim()
  const logementsGeres = parseInt(body.logementsGeres || '0', 10) || null
  const delaiReservation = String(body.delaiReservation || '').trim()
  const assuranceRcPro = body.assuranceRcPro === true || body.assuranceRcPro === 'true'
  const siret = String(body.siret || '').trim().replace(/\s+/g, '').slice(0, 14)
  const bio = String(body.bio || '').trim().slice(0, 600)

  const prestations = Array.isArray(body.prestations)
    ? body.prestations.filter(p => typeof p === 'string' && ALLOWED_PRESTATIONS.has(p)).slice(0, 12)
    : []
  // Tout en une fois (24/10/2026) : villes couvertes, formules, téléphone affiché, photos à suivre
  const villesCouvertes = extras.cleanVilles(body.villesCouvertes, ville)
  const formules = extras.cleanFormules(body.formules)
  const telephonePublic = body.telephonePublic === true && !!telephone
  const photoCount = Math.max(0, Math.min(extras.PHOTOS_MAX, parseInt(body.photoCount || '0', 10) || 0))
  const langues = Array.isArray(body.langues)
    ? body.langues.filter(l => typeof l === 'string' && ALLOWED_LANGUES.has(l)).slice(0, 8)
    : []

  if (!fullName || !email || !ville || !password) {
    return res.status(400).json({ error: 'Champs obligatoires manquants : nom, email, mot de passe, ville.' })
  }
  if (!email.includes('@') || !email.includes('.')) {
    return res.status(400).json({ error: 'Email invalide.' })
  }
  // 09/12/2026 (Jason) : une photo et une présentation obligatoires, sinon la fiche
  // reste hors de l'annuaire (fiche_complete) et le pro ne comprend pas pourquoi.
  if (photoCount < 1) {
    return res.status(400).json({ error: 'Ajoute au moins une photo : c’est elle qui apparaît sur ta fiche dans l’annuaire.', champ: 'photos' })
  }
  if (bio.length < 20) {
    return res.status(400).json({ error: 'Écris une présentation d’au moins 20 caractères : c’est ce que les hôtes lisent en premier.', champ: 'bio' })
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Le mot de passe doit faire au moins 8 caractères.' })
  }
  if (siteUrl && !urlOk(siteUrl)) {
    return res.status(400).json({ error: 'Ton site : ce lien ne ressemble pas à une adresse de site (exemple : monsite.fr).' })
  }
  if (equipeType && !ALLOWED_EQUIPE.has(equipeType)) {
    return res.status(400).json({ error: 'Type d\'équipe invalide.' })
  }
  if (delaiReservation && !ALLOWED_DELAI.has(delaiReservation)) {
    return res.status(400).json({ error: 'Délai de réservation invalide.' })
  }
  if (siret && !/^[0-9]{14}$/.test(siret)) {
    return res.status(400).json({ error: 'Le SIRET doit faire 14 chiffres (sans espaces).' })
  }

  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
  const STRIPE_KEY = process.env.STRIPE_SECRET_KEY
  if (!SUPABASE_URL || !SERVICE_KEY || !STRIPE_KEY) {
    console.error('[cleaner/signup] env vars manquantes')
    return res.status(500).json({ error: 'Service indisponible' })
  }
  if (!FOUNDER_PRICE_ID || !STANDARD_PRICE_ID) {
    console.error('[cleaner/signup] price_id Stripe manquants')
    return res.status(500).json({ error: 'Service indisponible (config Stripe).' })
  }

  // Offre du 06/12/2026 : formule choisie (Fondateur ou Gratuit), places
  // Fondateur comptées avant de créer quoi que ce soit, identité vérifiée
  // (registre + INSEE) avant le paiement pour éviter les remboursements.
  const formule = offre.formuleDemandee(body)
  let founderCount = 0
  const tierRes = await fetch(`${SUPABASE_URL}/rest/v1/cleaners?tier=eq.fondateur&${founderSeatOr()}&select=id`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  })
  if (tierRes.ok) {
    const rows = await tierRes.json()
    founderCount = Array.isArray(rows) ? rows.length : 0
  } else if (formule === 'fondateur') {
    return res.status(503).json({ error: 'Service indisponible, réessaie dans un instant.' })
  }
  if (formule === 'fondateur' && founderCount >= FOUNDER_QUOTA) {
    return res.status(409).json({ error: 'Les 20 places Fondateur viennent d’être prises. Tu peux t’inscrire gratuitement : ta première demande d’hôte est offerte.', champ: 'formule', placesEpuisees: true })
  }
  const verif = await offre.verifierIdentite({ kind: KIND, body, supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, email })
  if (!verif.ok) return res.status(verif.status).json({ error: verif.error, champ: verif.champ })
  const identite = verif.identite

  // Unicité de l'e-mail. Fiche restée au paiement (pending_payment sans
  // abonnement) : nouvel essai possible avec le même mot de passe (voir plus bas).
  const checkUrl = `${SUPABASE_URL}/rest/v1/cleaners?email=eq.${encodeURIComponent(email)}&select=id,status,stripe_subscription_id,user_id&limit=1`
  const checkRes = await fetch(checkUrl, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  })
  let reuseUserId = null
  if (checkRes.ok) {
    const existing = await checkRes.json()
    if (Array.isArray(existing) && existing.length > 0) {
      const row = existing[0]
      const isOrphan = row.status === 'pending_payment' && !row.stripe_subscription_id
      if (isOrphan) {
        // Paiement abandonné puis nouvel essai : même compte si le mot de passe
        // est le bon (seule la fiche est refaite), sinon renvoi vers l'espace
        // où « Finaliser mon paiement » l'attend. Jamais de compte supprimé.
        const sameUser = await passwordUserId({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, email, password })
        if (!sameUser || sameUser !== row.user_id) {
          return res.status(409).json({ error: 'Tu as déjà commencé ton inscription avec cet e-mail. Connecte-toi sur app.guidhote.fr (« Mot de passe oublié » si besoin) : ta fiche est gardée et le bouton « Finaliser mon paiement » t’attend.' })
        }
        await fetch(`${SUPABASE_URL}/rest/v1/cleaners?id=eq.${row.id}`, {
          method: 'DELETE',
          headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        }).catch(() => {})
        reuseUserId = sameUser
      } else {
        return res.status(409).json({ error: 'Une fiche avec cet email existe déjà. Connecte-toi sur app.guidhote.fr pour la gérer.' })
      }
    }
  }

  // 1. Crée le compte Supabase Auth
  const auth = reuseUserId
    ? { userId: reuseUserId }
    : await createAuthUser({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, email, password, fullName })
  if (auth.error) {
    if (auth.status === 422 || /already.*registered|exists/i.test(auth.error)) {
      return res.status(409).json({ error: 'Cet e-mail a déjà un compte Guidhôte. Connecte-toi sur app.guidhote.fr puis crée ta fiche depuis ton espace (menu du compte, « Ajouter un espace ») : tu n’auras pas à recréer de compte.' })
    }
    return res.status(500).json({ error: 'Création du compte impossible : ' + auth.error })
  }
  const userId = auth.userId

  // 2. Met à jour le nom du profile (pas de role spécial : multi-espaces,
  //    l'accès au dashboard ménage est déterminé par cleaners.user_id).
  await setProfileRole({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, userId, role: 'user', fullName })
  await saveAcquisition({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, userId, acq: body.acq })

  // 3. Formule : places comptées plus haut, avant la création du compte. Plus de
  //    Standard à l'inscription : un compte gratuit passe au Standard depuis son espace.
  const tier = formule === 'gratuit' ? 'gratuit' : 'fondateur'
  const priceId = FOUNDER_PRICE_ID
  const slugGratuit = tier === 'gratuit'
    ? await offre.slugLibre({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, kind: KIND, nom: pseudo || fullName, ville })
    : null

  // 4. Insert pending_payment lié au user_id
  const insertFiche = extra => fetch(`${SUPABASE_URL}/rest/v1/cleaners`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      ...extra,
      user_id: userId,
      email, full_name: fullName,
      pseudo: pseudo || null,
      ville,
      zone_couverte: zoneCouverte || null,
      site_url: siteUrl || null,
      instagram_handle: instagramHandle || null,
      telephone: telephone || null,
      tarif_forfait_min: tarifForfaitMin,
      tarif_forfait_max: tarifForfaitMax,
      tarif_heure: tarifHeure,
      prestations: prestations.length > 0 ? prestations : null,
      equipe_type: equipeType || null,
      logements_geres: logementsGeres,
      delai_reservation: delaiReservation || null,
      langues: langues.length > 0 ? langues : null,
      assurance_rc_pro: assuranceRcPro,
      siret: siret || null,
      bio: bio || null,
      // Identité vérifiée (prénom, nom, téléphone normalisé, SIRET contrôlé à l'INSEE)
      ...offre.colonnesIdentite(identite),
      // Gratuit : en ligne sans paiement (visible dans l'annuaire dès que la fiche est complète),
      // jamais de téléphone affiché ; Fondateur : en attente du paiement, comme avant
      ...(tier === 'gratuit'
        ? { status: 'active', is_public: true, slug: slugGratuit, validated_at: new Date().toISOString(), telephone_public: false }
        : { status: 'pending_payment' }),
      tier,
    }),
  })
  let insertRes = await insertFiche({ villes_couvertes: villesCouvertes, formules, telephone_public: telephonePublic })
  // Migration 153 (téléphone affiché) pas encore passée : sans ce champ
  if (insertRes.status === 400) insertRes = await insertFiche({ villes_couvertes: villesCouvertes, formules })
  if (!insertRes.ok) {
    const txt = await insertRes.text()
    // Doublon refusé par la base (SIRET ou téléphone pris entre-temps) : compte annulé
    if (insertRes.status === 409) {
      await rollback({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, userId: reuseUserId ? null : userId })
      return res.status(409).json({ error: /tel/.test(txt) ? offre.MESSAGES.telephonePris : offre.MESSAGES.siretPris, champ: /tel/.test(txt) ? 'telephone' : 'siret' })
    }
    console.error('[cleaner/signup] INSERT failed', insertRes.status, txt)
    return res.status(500).json({ error: 'Erreur lors de l\'enregistrement.' })
  }
  const inserted = await insertRes.json()
  const cleanerId = Array.isArray(inserted) ? inserted[0]?.id : inserted?.id
  if (!cleanerId) {
    return res.status(500).json({ error: 'Erreur lors de l\'enregistrement.' })
  }

  // Clientèles (hôtels, conciergeries, gîtes ; migration 154) : à part, sans bloquer si la colonne manque
  const clienteles = readClienteles(body.clienteles)
  if (clienteles.length) {
    await fetch(`${SUPABASE_URL}/rest/v1/cleaners?id=eq.${cleanerId}`, {
      method: 'PATCH',
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ clienteles }),
    }).catch(() => {})
  }

  // Registre : un SIRET et un téléphone pour un seul compte (deux inscriptions
  // simultanées avec le même numéro : une seule passe, l'autre est annulée)
  const reserve = await offre.reserverIdentifiants({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, kind: KIND, ficheId: cleanerId, userId, email, identite })
  if (!reserve.ok) {
    await offre.libererIdentifiants({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, kind: KIND, ficheId: cleanerId })
    await rollback({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, userId: reuseUserId ? null : userId, cleanerId })
    return res.status(409).json({ error: reserve.type === 'siret' ? offre.MESSAGES.siretPris : offre.MESSAGES.telephonePris, champ: reserve.type })
  }

  // Parrainage (06/12/2026) : inscription arrivée par le lien d'un pro payant
  if (body.parrain) await parrainage.enregistrerFilleul({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, code: body.parrain, kind: KIND, ficheId: cleanerId })
  // Fiche non revendiquée (14/12/2026) : retirée de la page de ville, la vraie fiche prend le relais
  await revendication.marquerRevendiquee({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, token: body.revendication, siret: body.siret, kind: KIND, ficheId: cleanerId })

  // 5. Crée la session Stripe Checkout (Fondateur seulement)
  const stripeResult = tier === 'gratuit' ? { url: null } : await createCheckoutSession({
    stripeKey: STRIPE_KEY,
    priceId,
    email,
    name: fullName,
    metadata: { cleaner_id: cleanerId, tier, user_id: userId },
  })
  if (tier !== 'gratuit' && !stripeResult.url) {
    await offre.libererIdentifiants({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, kind: KIND, ficheId: cleanerId })
    await rollback({ supabaseUrl: SUPABASE_URL, serviceKey: SERVICE_KEY, userId: reuseUserId ? null : userId, cleanerId })
    return res.status(500).json({
      error: stripeResult.error || 'Erreur Stripe. Réessaye ou contacte contact@guidhote.fr.',
    })
  }

  // 6. Notifie Jason de l'inscription : awaité : la lambda Vercel gèle
  //    après res.json(), un fire-and-forget ne partirait jamais.
  const RESEND_KEY = process.env.RESEND_API_KEY
  if (RESEND_KEY) {
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Guidhôte <notifications@guidhote.fr>',
        to: 'contact@jasonmarinho.com', // ancien-domaine : adresse interne (alertes, réponses, prospection)
        tags: [{ name: 'categorie', value: 'admin' }],
        subject: `Nouvelle inscription Équipe ménage : ${fullName}`,
        html: adminEmail({
          etiquette: 'Nouveau pro',
          title: `${fullName} rejoint l’annuaire`,
          intro: tier === 'gratuit'
            ? 'Inscription gratuite : compte créé sans paiement, première demande offerte. La fiche apparaît dans l’annuaire dès qu’elle est complète.'
            : 'Inscription équipe ménage reçue. Le paiement Stripe est en cours : la fiche s’active au paiement.',
          rows: [['Métier', 'Équipe de ménage LCD'], ['Ville', String(ville || '')], ['E-mail', String(email || '')], ['Formule', String(tier || '')]],
          btn: { href: 'https://app.guidhote.fr/dashboard/admin/pros?metier=menage', label: 'Voir les équipes ménage' },
        }),
      }),
    }).catch(err => console.warn('[cleaner/signup] notify email failed', err))
  }

  return res.status(200).json({
    ok: true, tier,
    // Gratuit : connexion directe à son espace ; Fondateur : paiement
    ...(tier === 'gratuit' ? { loginUrl: offre.lienConnexion({ userId, kind: KIND, secret: SERVICE_KEY }) } : { checkoutUrl: stripeResult.url }),
    // Photos à envoyer avant de partir au paiement
    ...(photoCount ? { ficheId: cleanerId, photoSig: extras.photoSig(cleanerId, userId, SERVICE_KEY) } : {}),
  })
}
