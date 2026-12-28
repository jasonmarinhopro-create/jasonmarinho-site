// Fiche non revendiquée (14/12/2026) : une inscription de pro la marque
// « revendiquée » et elle quitte la page de ville (la vraie fiche prend le
// relais). Preuve : le jeton reçu par e-mail à l'adresse publiée sur le site du
// pro, ou le même SIRET (déjà vérifié auprès de l'INSEE par l'inscription).
// Jamais bloquant : table absente ou erreur = inscription normale.
// Partagé par scripts/api-pro/<métier>/signup.cjs (hors de api/).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Filtre PostgREST de la fiche à marquer, ou null si rien ne permet de la retrouver */
function filtreRevendication({ token, siret, kind }) {
  const t = String(token || '').toLowerCase()
  const s = String(siret || '').replace(/\s+/g, '')
  const ors = []
  if (UUID.test(t)) ors.push(`claim_token.eq.${t}`)
  // Même entreprise, autre établissement (28/12/2026) : le SIREN suffit
  if (/^[0-9]{14}$/.test(s)) ors.push(`siret.like.${s.slice(0, 9)}*`)
  if (!ors.length || !['photographer', 'cleaner', 'depannage'].includes(kind)) return null
  // Fiche retirée faute de réponse (« expire ») : une inscription tardive compte aussi
  return `metier=eq.${kind}&and=(or(statut.eq.visible,retrait_origine.eq.expire),or(${ors.join(',')}))`
}

async function marquerRevendiquee({ supabaseUrl, serviceKey, token, siret, kind, ficheId }) {
  const filtre = filtreRevendication({ token, siret, kind })
  if (!filtre || !supabaseUrl || !serviceKey) return 0
  try {
    const now = new Date().toISOString()
    const res = await fetch(`${supabaseUrl}/rest/v1/pros_non_revendiques?${filtre}`, {
      method: 'PATCH',
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ statut: 'revendique', fiche_id: ficheId || null, revendique_at: now, retire_at: null, retrait_origine: null, updated_at: now }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return 0
    const rows = await res.json().catch(() => [])
    return Array.isArray(rows) ? rows.length : 0
  } catch {
    return 0
  }
}

module.exports = { filtreRevendication, marquerRevendiquee }
