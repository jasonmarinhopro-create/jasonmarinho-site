// Provenance côté navigateur, sur les pages d'inscription et de connexion de
// l'app (10/10/2026). Les liens du site ajoutent acq_* (nav.js) ; un lien
// suivi qui mène directement ici apporte utm_* ; sinon on garde le site
// d'origine. Gardée 30 jours dans le navigateur (22/12/2026 : avant, le temps
// de l'onglet), avec les mêmes règles que nav.js (shouldReplaceAcquisition).
import { acquisitionFromParams, cleanAcquisition, freshAcquisition, shouldReplaceAcquisition, type Acquisition } from './rules'

const KEY = 'jm_acq'

function read(): Acquisition | null {
  try {
    const raw = localStorage.getItem(KEY) || sessionStorage.getItem(KEY)
    return freshAcquisition(cleanAcquisition(JSON.parse(raw || 'null')), new Date())
  } catch { return null }
}

export function captureAcquisition(params: { get(name: string): string | null } | null): void {
  try {
    const now = new Date()
    let next = params ? acquisitionFromParams(params) : null
    if (!next) {
      let ref = ''
      try { ref = document.referrer ? new URL(document.referrer).hostname : '' } catch { ref = '' }
      next = cleanAcquisition({ ref, landing: window.location.pathname })
    }
    if (!next || !shouldReplaceAcquisition(read(), next, now)) return
    localStorage.setItem(KEY, JSON.stringify({ ...next, at: next.at ?? now.toISOString() }))
  } catch { /* stockage refusé : pas de provenance */ }
}

export function storedAcquisition(): Acquisition | null {
  return read()
}

/** Paramètres acq_* à ajouter à un lien vers le site (inscription des pros, autre origine) */
export function acquisitionParams(): string {
  const a = storedAcquisition()
  if (!a) return ''
  const q = new URLSearchParams()
  const pairs: Array<[string, string | undefined]> = [['acq_s', a.source], ['acq_m', a.medium], ['acq_c', a.campaign], ['acq_r', a.ref], ['acq_l', a.landing], ['acq_t', a.at ?? new Date().toISOString()]]
  for (const [k, v] of pairs) if (v) q.set(k, v)
  return q.toString()
}
