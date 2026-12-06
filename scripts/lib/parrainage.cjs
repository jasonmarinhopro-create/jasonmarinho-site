// Parrainage entre pros (06/12/2026), côté site : inscription arrivée par le
// lien d'un pro payant (?parrain=<code>). La base fait tous les contrôles
// (fonction enregistrer_filleul, migration 209 : même compte, e-mail, SIREN ou
// téléphone refusés). Jamais bloquant : une erreur ne gêne pas l'inscription.
async function enregistrerFilleul({ supabaseUrl, serviceKey, code, kind, ficheId }) {
  const c = String(code || '').trim().toLowerCase()
  if (!/^[a-z0-9]{6,12}$/.test(c) || !ficheId) return null
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/enregistrer_filleul`, {
      method: 'POST',
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: c, p_kind: kind, p_fiche: ficheId }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) { console.error('[parrainage] enregistrement', res.status); return null }
    return await res.json()
  } catch (e) {
    console.error('[parrainage] enregistrement', e && e.message)
    return null
  }
}
module.exports = { enregistrerFilleul }
