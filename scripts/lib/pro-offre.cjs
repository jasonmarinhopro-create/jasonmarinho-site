// Offre des pros (06/12/2026) : partie commune aux 3 inscriptions du site
// (scripts/api-pro/<métier>/signup.cjs). Hors de api/ : pas une fonction de plus.
//
// - Identité obligatoire : prénom, nom, téléphone, SIRET contrôlé auprès de
//   l'INSEE (règles dans pro-identite.cjs, généré depuis l'app).
// - Registre pro_identifiants : un SIRET = un compte, un téléphone = un compte,
//   tous métiers confondus (migration 205).
// - Formule : Fondateur (paiement d'abord, tant qu'il reste des places) ou
//   Gratuit (compte créé sans paiement, première demande offerte).
// Docs : docs/claude/pros-annuaire.md, « Offre gratuite ».

const crypto = require('crypto')
const id = require('./pro-identite.cjs')

const TABLES = { photographer: 'photographers', cleaner: 'cleaners', depannage: 'depannage_pros' }
const APP = 'https://app.jasonmarinho.com'

const rest = (supabaseUrl, serviceKey) => async (path, init = {}) => {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  })
  const txt = await res.text()
  let data = null
  try { data = txt ? JSON.parse(txt) : null } catch { data = txt }
  return { ok: res.ok, status: res.status, data }
}

/** Champs d'identité lus dans le formulaire (prénom, nom, téléphone, SIRET). */
function lireIdentite(body) {
  const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n)
  return {
    prenom: s(body.prenom, 60),
    nom: s(body.nom, 80),
    telephone: s(body.telephone, 30),
    siretBrut: s(body.siret, 20),
  }
}

const MESSAGES = {
  prenom: 'Indique ton prénom.',
  nom: 'Indique ton nom.',
  telephone: 'Ce numéro de téléphone n’est pas valable. Exemple : 06 12 34 56 78.',
  telephonePris: 'Ce numéro de téléphone est déjà utilisé par un autre compte. Un numéro ne peut servir qu’à un seul compte : connecte-toi sur app.jasonmarinho.com si c’est le tien.',
  siretPris: 'Ce SIRET est déjà utilisé par un autre compte. Un SIRET ne peut servir qu’à un seul compte : connecte-toi sur app.jasonmarinho.com si c’est le tien.',
}

/**
 * L'identifiant est-il libre pour ce candidat ? Libre si personne ne l'a, si
 * c'est déjà le sien (même compte, ou fiche au même e-mail : inscription reprise),
 * ou si la fiche qui le tenait n'existe plus.
 * Renvoie { libre, ligne } (ligne = ce que dit le registre, pour la reprise de
 * la demande offerte déjà utilisée).
 */
async function identifiantLibre(db, type, valeur, { userId, email }) {
  const r = await db(`pro_identifiants?type=eq.${type}&valeur=eq.${encodeURIComponent(valeur)}&select=user_id,fiche_kind,fiche_id,offre_utilisee_at`)
  if (!r.ok) throw new Error(`registre ${r.status}`)
  const ligne = Array.isArray(r.data) ? r.data[0] : null
  if (!ligne) return { libre: true, ligne: null }
  if (userId && ligne.user_id === userId) return { libre: true, ligne }
  if (!ligne.fiche_kind || !ligne.fiche_id || !TABLES[ligne.fiche_kind]) return { libre: !ligne.user_id, ligne }
  const f = await db(`${TABLES[ligne.fiche_kind]}?id=eq.${ligne.fiche_id}&select=id,email,user_id`)
  if (!f.ok) throw new Error(`fiche ${f.status}`)
  const fiche = Array.isArray(f.data) ? f.data[0] : null
  if (!fiche) return { libre: !ligne.user_id || ligne.user_id === userId, ligne }
  if (email && fiche.email && fiche.email.toLowerCase() === email.toLowerCase()) return { libre: true, ligne }
  if (userId && fiche.user_id === userId) return { libre: true, ligne }
  return { libre: false, ligne }
}

/**
 * Contrôle complet de l'identité avant toute création (compte, fiche, paiement).
 * Renvoie { ok: true, identite } ou { ok: false, champ, error, status }.
 */
async function verifierIdentite({ kind, body, supabaseUrl, serviceKey, email, userId = null, inseeKey = process.env.INSEE_API_KEY }) {
  const db = rest(supabaseUrl, serviceKey)
  const i = lireIdentite(body)
  if (!i.prenom) return { ok: false, champ: 'prenom', error: MESSAGES.prenom, status: 400 }
  if (!i.nom) return { ok: false, champ: 'nom', error: MESSAGES.nom, status: 400 }
  const telephoneE164 = id.normaliserTelephone(i.telephone)
  if (!telephoneE164) return { ok: false, champ: 'telephone', error: MESSAGES.telephone, status: 400 }
  const siret = id.nettoyerSiret(i.siretBrut)
  if (!siret) return { ok: false, champ: 'siret', error: id.MESSAGES_SIRET.format, status: 400 }
  if (!id.siretCleValide(siret)) return { ok: false, champ: 'siret', error: id.MESSAGES_SIRET.cle, status: 400 }

  // Registre avant l'INSEE : pas d'appel inutile pour un doublon
  let tel, sir
  try {
    tel = await identifiantLibre(db, 'telephone', telephoneE164, { userId, email })
    sir = await identifiantLibre(db, 'siret', siret, { userId, email })
  } catch (e) {
    console.error('[pro-offre] registre', e && e.message)
    return { ok: false, champ: null, error: 'Service indisponible, réessaie dans un instant.', status: 503 }
  }
  if (!tel.libre) return { ok: false, champ: 'telephone', error: MESSAGES.telephonePris, status: 409 }
  if (!sir.libre) return { ok: false, champ: 'siret', error: MESSAGES.siretPris, status: 409 }

  const v = await id.verifierSiret(kind, siret, { prenom: i.prenom, nom: i.nom }, inseeKey)
  if (!v.ok) {
    return { ok: false, champ: v.refus === 'nom' ? 'nom' : 'siret', error: id.MESSAGES_SIRET[v.refus], status: v.refus === 'indisponible' ? 503 : 400 }
  }
  // Demande offerte déjà utilisée sous ce SIRET ou ce téléphone (compte supprimé puis recréé)
  const offreUtilisee = [tel.ligne, sir.ligne].map(l => l && l.offre_utilisee_at).filter(Boolean).sort()[0] || null
  return {
    ok: true,
    identite: {
      prenom: i.prenom, nom: i.nom, telephone: i.telephone, telephoneE164, siret,
      siretInfos: { ...v.infos, activiteCoherente: v.activiteCoherente, aRevoir: v.aRevoir },
      offreUtilisee,
    },
  }
}

/** Colonnes d'identité à écrire dans la fiche (la fiche est créée par le serveur). */
function colonnesIdentite(identite) {
  return {
    prenom: identite.prenom, nom: identite.nom,
    telephone: identite.telephone, telephone_e164: identite.telephoneE164,
    siret: identite.siret, siret_verifie_at: new Date().toISOString(), siret_infos: identite.siretInfos,
    ...(identite.offreUtilisee ? { demande_offerte_at: identite.offreUtilisee } : {}),
  }
}

/**
 * Inscrit le SIRET et le téléphone au registre au nom de cette fiche. Deux
 * inscriptions simultanées avec le même numéro : la clé primaire en garde une,
 * l'autre reçoit { ok: false } et doit tout annuler.
 */
async function reserverIdentifiants({ supabaseUrl, serviceKey, kind, ficheId, userId, email, identite }) {
  const db = rest(supabaseUrl, serviceKey)
  for (const [type, valeur] of [['siret', identite.siret], ['telephone', identite.telephoneE164]]) {
    const ins = await db('pro_identifiants', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ type, valeur, user_id: userId, fiche_kind: kind, fiche_id: ficheId }),
    })
    if (!ins.ok) return { ok: false, type }
    const lu = await db(`pro_identifiants?type=eq.${type}&valeur=eq.${encodeURIComponent(valeur)}&select=user_id,fiche_kind,fiche_id`)
    const l = lu.ok && Array.isArray(lu.data) ? lu.data[0] : null
    if (!l) return { ok: false, type }
    if (l.fiche_id === ficheId && l.fiche_kind === kind) continue
    // Ligne existante : la reprendre seulement si elle reste libre pour ce candidat
    const libre = await identifiantLibre(db, type, valeur, { userId, email }).catch(() => ({ libre: false }))
    if (!libre.libre) return { ok: false, type }
    // Même compte, autre métier : la ligne reste à la première fiche (le compte est le même)
    if (l.user_id && l.user_id === userId) continue
    const maj = await db(`pro_identifiants?type=eq.${type}&valeur=eq.${encodeURIComponent(valeur)}&fiche_id=${l.fiche_id ? 'eq.' + l.fiche_id : 'is.null'}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ user_id: userId, fiche_kind: kind, fiche_id: ficheId }),
    })
    if (!maj.ok || !Array.isArray(maj.data) || !maj.data.length) return { ok: false, type }
  }
  return { ok: true }
}

/** Retire du registre ce que cette fiche avait réservé (inscription annulée). */
async function libererIdentifiants({ supabaseUrl, serviceKey, kind, ficheId }) {
  const db = rest(supabaseUrl, serviceKey)
  await db(`pro_identifiants?fiche_kind=eq.${kind}&fiche_id=eq.${ficheId}&offre_utilisee_at=is.null`, { method: 'DELETE' }).catch(() => {})
}

// Adresse de la fiche (même règle que jason-app/lib/pros/activate.ts) : une fiche
// gratuite est en ligne sans passer par le paiement, elle reçoit son adresse ici.
const slugBase = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

async function slugLibre({ supabaseUrl, serviceKey, kind, nom, ville }) {
  const db = rest(supabaseUrl, serviceKey)
  const base = slugBase(`${nom}-${ville}`) || 'pro'
  const r = await db(`${TABLES[kind]}?slug=eq.${encodeURIComponent(base)}&select=id&limit=1`)
  const pris = !r.ok || (Array.isArray(r.data) && r.data.length > 0)
  return pris ? `${base}-${crypto.randomBytes(3).toString('hex')}` : base
}

/** Formule demandée : 'gratuit' ou 'fondateur' (ancien formulaire sans choix : fondateur). */
function formuleDemandee(body) {
  return body && body.formule === 'gratuit' ? 'gratuit' : 'fondateur'
}

// ── Connexion directe après une inscription gratuite ──────────────────
// Jeton signé (même secret que les photos : clé serveur) valable 15 minutes,
// vérifié par app.jasonmarinho.com/apres-inscription.
const JETON_MINUTES = 15

function jetonConnexion({ userId, kind, secret, now = Date.now() }) {
  const exp = Math.floor(now / 1000) + JETON_MINUTES * 60
  const charge = `${userId}.${kind}.${exp}`
  const sig = crypto.createHmac('sha256', secret).update('apres-inscription:' + charge).digest('base64url')
  return `${charge}.${sig}`
}

function lienConnexion({ userId, kind, secret }) {
  return `${APP}/apres-inscription?t=${encodeURIComponent(jetonConnexion({ userId, kind, secret }))}`
}

module.exports = {
  TABLES, lireIdentite, verifierIdentite, colonnesIdentite, reserverIdentifiants, libererIdentifiants,
  identifiantLibre, formuleDemandee, slugLibre, slugBase, jetonConnexion, lienConnexion, JETON_MINUTES, MESSAGES,
}
