// Grandes familles de risques d'une commune, lues dans la réponse de Géorisques
// (codes à deux chiffres ; les codes plus longs en sont le détail).
export function lireRisques(j: unknown): string[] | null {
  const d = (j as { data?: Array<{ risques_detail?: Array<{ num_risque?: string; libelle_risque_long?: string }> }> } | null)?.data
  if (!Array.isArray(d)) return null
  const noms = (d[0]?.risques_detail ?? []).filter(r => r.num_risque?.length === 2 && r.libelle_risque_long).map(r => r.libelle_risque_long!.replace(/^Eruption/, 'Éruption'))
  return [...new Set(noms)]
}
