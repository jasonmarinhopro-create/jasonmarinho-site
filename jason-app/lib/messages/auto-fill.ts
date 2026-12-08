// Remplissage automatique des variables [entre crochets] d'un message voyageur
// (adresse, Wi-Fi, code, prénom, dates…). Sorti de GabaritsClient le
// 08/12/2026 pour servir aussi à « Messages à envoyer ».
import { infosPratiquesToFillMap, type InfosPratiques } from '@/lib/logements/infos-pratiques'

/** Champs du logement utiles au remplissage */
export interface FillLogement {
  id?: string
  nom: string
  adresse?: string | null
  code_acces?: string | null
  wifi_nom?: string | null
  wifi_mdp?: string | null
  heure_arrivee?: string | null
  heure_depart?: string | null
  infos_pratiques?: InfosPratiques | null
}

/** Voyageur et dates du séjour */
export interface FillStay {
  locataire_prenom: string | null
  date_arrivee: string
  date_depart: string | null
}

export function extractVariables(text: string): string[] {
  const matches = text.match(/\[[^\]]+\]/g) ?? []
  return [...new Set(matches)]
}

export function extractCityFromAdresse(adresse: string | null | undefined): string | null {
  if (!adresse) return null
  // Pattern le plus simple : dernière partie après une virgule, ou avant un code postal
  const m = adresse.match(/(?:^|,\s*)([A-Za-zÀ-ÿ\s'-]+?)(?:\s+\d{4,5}|$)/)
  if (m) return m[1].trim()
  // Fallback : prend les derniers mots non-numériques
  const tokens = adresse.split(/[,\s]+/).filter(Boolean)
  for (let i = tokens.length - 1; i >= 0; i--) {
    if (!/^\d+$/.test(tokens[i])) return tokens[i]
  }
  return null
}

export function fmtDateFr(iso: string | null | undefined): string | null {
  if (!iso) return null
  try {
    return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch { return null }
}

export function nightsBetween(arr: string | null | undefined, dep: string | null | undefined): number | null {
  if (!arr || !dep) return null
  const a = new Date(arr + 'T12:00:00').getTime()
  const d = new Date(dep + 'T12:00:00').getTime()
  if (!isFinite(a) || !isFinite(d)) return null
  return Math.max(0, Math.round((d - a) / 86400000))
}

export function buildAutoFillMap(
  logement: FillLogement | null,
  nextContract: FillStay | null,
  hostFullName: string | null,
): Record<string, string> {
  const out: Record<string, string> = {}
  const ville = extractCityFromAdresse(logement?.adresse)

  // ── Variables logement ──
  if (logement?.nom) {
    out['[nom du logement]'] = logement.nom
    out['[nom logement]'] = logement.nom
    out['[location]'] = logement.nom
    out['[property name]'] = logement.nom
    out['[location name]'] = logement.nom
    out['[nom de la chambre]'] = logement.nom
  }
  if (logement?.adresse) {
    out['[adresse]'] = logement.adresse
    out['[adresse complète]'] = logement.adresse
    out['[address]'] = logement.adresse
    out['[full address]'] = logement.adresse
    out['[localisation]'] = logement.adresse
    out['[location description]'] = logement.adresse
  }
  if (ville) {
    out['[ville]'] = ville
    out['[city]'] = ville
  }

  // ── Variables prochain voyageur (next contract) ──
  if (nextContract?.locataire_prenom) {
    out['[prénom]'] = nextContract.locataire_prenom
    out['[first name]'] = nextContract.locataire_prenom
    // « [Name] » retiré le 08/12/2026 : dans « Bienvenue Court » (anglais),
    // c'est le nom du réseau Wi-Fi, pas le prénom du voyageur.
  }
  const arr = fmtDateFr(nextContract?.date_arrivee)
  const dep = fmtDateFr(nextContract?.date_depart)
  if (arr) {
    out['[date arrivée]'] = arr
    out['[date début]'] = arr
    out['[date]'] = arr
  }
  if (dep) {
    out['[date départ]'] = dep
    out['[date de départ]'] = dep
    out['[date fin]'] = dep
    out['[checkout date]'] = dep
  }
  const nuits = nightsBetween(nextContract?.date_arrivee, nextContract?.date_depart)
  if (nuits !== null && nuits > 0) {
    out['[x nuits]'] = `${nuits} nuit${nuits > 1 ? 's' : ''}`
    out['[nombre nuits]'] = String(nuits)
    out['[durée]'] = `${nuits} nuit${nuits > 1 ? 's' : ''}`
  }

  // ── Variables hôte (profile) ──
  if (hostFullName) {
    const firstName = hostFullName.split(/\s+/)[0] ?? hostFullName
    out['[prénom propriétaire]'] = firstName
    out['[prénom hôte]'] = firstName
    out['[host name]'] = hostFullName
  }

  // ── Colonnes pratiques DIRECTES déjà saisies sur la fiche logement
  //    (heures, WiFi, code accès). Source de vérité prioritaire.
  if (logement?.wifi_nom) {
    out['[nom réseau]']    = logement.wifi_nom
    out['[nom du réseau]'] = logement.wifi_nom
    out['[wifi]']          = logement.wifi_nom
    out['[wifi name]']     = logement.wifi_nom
    out['[ssid]']          = logement.wifi_nom
  }
  if (logement?.wifi_mdp) {
    out['[mot de passe]']      = logement.wifi_mdp
    out['[mot de passe wifi]'] = logement.wifi_mdp
    out['[password]']          = logement.wifi_mdp
    out['[wifi password]']     = logement.wifi_mdp
  }
  if (logement?.code_acces) {
    out['[code]']        = logement.code_acces
    out['[code accès]']  = logement.code_acces
    out['[code acces]']  = logement.code_acces
    out['[code porte]']  = logement.code_acces
    out['[door code]']   = logement.code_acces
    out['[code à 4 chiffres]'] = logement.code_acces
    out['[code unique]'] = logement.code_acces
    out['[4-digit code]'] = logement.code_acces
    out['[unique code]'] = logement.code_acces
  }
  if (logement?.heure_arrivee) {
    out['[heure arrivée]']   = logement.heure_arrivee
    out['[heure arrivee]']   = logement.heure_arrivee
    out['[check-in time]']   = logement.heure_arrivee
    out['[checkin time]']    = logement.heure_arrivee
    out["[heure d'arrivée]"] = logement.heure_arrivee
  }
  if (logement?.heure_depart) {
    out['[heure départ]']     = logement.heure_depart
    out['[heure depart]']     = logement.heure_depart
    out['[check-out time]']   = logement.heure_depart
    out['[checkout time]']    = logement.heure_depart
    out['[heure check-out]']  = logement.heure_depart
  }

  // ── Infos pratiques ÉTENDUES (JSONB) : poubelles, restos, transports,
  //    urgences, etc. Saisies dans la section "Infos pratiques" de la fiche.
  if (logement?.infos_pratiques) {
    Object.assign(out, infosPratiquesToFillMap(logement.infos_pratiques))
  }

  return out
}

// Applique l'auto-fill sur un texte, retourne le texte modifié + la liste des
// variables qui n'ont PAS pu être auto-remplies (restent à remplir manuellement).
export function applyAutoFill(text: string, fillMap: Record<string, string>): {
  filled: string
  remaining: string[]
} {
  let filled = text
  const allVars = extractVariables(text)
  for (const v of allVars) {
    const key = v.toLowerCase()
    if (fillMap[key]) {
      filled = filled.split(v).join(fillMap[key])
    }
  }
  const remaining = extractVariables(filled)
  return { filled, remaining }
}

/**
 * Variables qui dépendent du moment du message (08/12/2026) : « [Heure] »
 * est l'heure d'arrivée la veille de l'arrivée, l'heure de départ la veille
 * du départ ; « [Plateforme] » est celle de la réservation.
 */
export function momentFillExtras(
  logement: FillLogement | null,
  side: 'arrivee' | 'depart',
  platformLabel: string | null,
): Record<string, string> {
  const out: Record<string, string> = {}
  const heure = side === 'arrivee' ? logement?.heure_arrivee : logement?.heure_depart
  if (heure) { out['[heure]'] = heure; out['[time]'] = heure }
  if (platformLabel) { out['[plateforme]'] = platformLabel; out['[platform]'] = platformLabel }
  return out
}

/**
 * Les modèles français commencent par « Bonjour, » sans prénom : on ajoute
 * la variable pour saluer le voyageur par son prénom (rempli quand il est
 * connu, à compléter sinon).
 */
export function withGreetingName(text: string): string {
  return text.replace(/^(Bonjour|Hello|Salut)\s*,/, '$1 [Prénom],')
}
