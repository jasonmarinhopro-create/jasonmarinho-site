// Identité des pros (06/12/2026, offre gratuite) : téléphone normalisé, SIRET
// contrôlé (clé de Luhn puis API Sirene 3.11 de l'INSEE), nom et prénom
// comparés à ceux du registre pour un entrepreneur individuel.
// Miroir pour le site statique : scripts/lib/pro-identite.cjs (mêmes règles,
// gardées identiques par identite.test.ts). Docs : docs/claude/pros-annuaire.md.

export type Metier = 'photographer' | 'cleaner' | 'depannage'

// ── Téléphone ──────────────────────────────────────────────────────────

/** Numéro au format international (+33612345678), ou null s'il n'est pas valable. */
export function normaliserTelephone(raw: string | null | undefined): string | null {
  let s = String(raw ?? '').trim().replace(/[\s.\-()/]/g, '')
  if (!s) return null
  if (s.startsWith('00')) s = '+' + s.slice(2)
  if (s.startsWith('+')) {
    let d = s.slice(1)
    if (!/^[0-9]+$/.test(d)) return null
    if (d.startsWith('33')) {
      d = '33' + d.slice(2).replace(/^0/, '')
      return /^33[1-9][0-9]{8}$/.test(d) ? '+' + d : null
    }
    return /^[1-9][0-9]{6,14}$/.test(d) ? '+' + d : null
  }
  if (!/^[0-9]+$/.test(s)) return null
  if (/^0[1-9][0-9]{8}$/.test(s)) return '+33' + s.slice(1)
  if (/^33[1-9][0-9]{8}$/.test(s)) return '+' + s
  return null
}

// ── SIRET ──────────────────────────────────────────────────────────────

/** 14 chiffres, espaces et points retirés (null si ce n'est pas 14 chiffres). */
export function nettoyerSiret(raw: string | null | undefined): string | null {
  const s = String(raw ?? '').replace(/[\s.]/g, '')
  return /^[0-9]{14}$/.test(s) ? s : null
}

/** Clé de contrôle du SIRET (Luhn ; exception de La Poste, SIREN 356000000). */
export function siretCleValide(siret: string): boolean {
  if (!/^[0-9]{14}$/.test(siret)) return false
  let sum = 0
  for (let i = 0; i < 14; i++) {
    let n = Number(siret[13 - i])
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9 }
    sum += n
  }
  if (sum % 10 === 0) return true
  // La Poste (SIREN 356000000) : ses établissements suivent une autre règle
  return siret.startsWith('356000000') && siret.split('').reduce((n, c) => n + Number(c), 0) % 5 === 0
}

// ── Noms ───────────────────────────────────────────────────────────────

/** Minuscules sans accents, lettres seulement (« Jean-Pierre » = « JEAN PIERRE »). */
export function nomSimple(s: string | null | undefined): string {
  return String(s ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z]+/g, ' ').trim()
}

const diffuse = (s: string | null | undefined): s is string => !!s && !/\[ND\]/i.test(s)

/** Le nom et le prénom déclarés sont-ils ceux de l'entrepreneur individuel ? */
export function nomsCorrespondent(
  declare: { prenom: string; nom: string },
  registre: { nom?: string | null; nomUsage?: string | null; prenoms?: Array<string | null | undefined> },
): boolean {
  const nom = nomSimple(declare.nom)
  const prenom = nomSimple(declare.prenom).split(' ')[0]
  if (!nom || !prenom) return false
  const noms = [registre.nom, registre.nomUsage].filter(diffuse).map(nomSimple).filter(Boolean)
  const prenoms = (registre.prenoms ?? []).filter(diffuse).map(p => nomSimple(p).split(' ')[0]).filter(Boolean)
  return noms.includes(nom) && prenoms.includes(prenom)
}

// ── Activité (code NAF) : indication seulement, jamais un refus ────────

const NAF_METIER: Record<Metier, RegExp> = {
  // Photo, vidéo, création artistique, design, communication
  photographer: /^(74\.20|74\.10|59\.1[1-4]|90\.0[1-3]|73\.1[1-2]|18\.1[1-4]|63\.12)/,
  // Nettoyage, blanchisserie, services aux ménages, conciergerie, gestion de biens
  cleaner: /^(81\.[1-3]|96\.0[1-9]|97\.00|68\.3[1-2]|82\.99|55\.[1-9]|88\.10|88\.99)/,
  // Bâtiment, réparation, installation, entretien des espaces verts
  depannage: /^(43\.|42\.|41\.20|33\.|95\.|81\.30|81\.10|80\.20)/,
}

export function activiteCoherente(metier: Metier, naf: string | null | undefined): boolean | null {
  if (!naf || !/^[0-9]{2}\.[0-9]{2}[A-Z]$/.test(naf)) return null
  return NAF_METIER[metier].test(naf)
}

// ── Lecture de la réponse de l'API Sirene 3.11 (/siret/{siret}) ────────

export interface SireneInfos {
  siret: string
  actif: boolean
  entrepreneurIndividuel: boolean
  /** Diffusion partielle : nom, prénom ou adresse masqués par l'INSEE ([ND]) */
  diffusionPartielle: boolean
  denomination: string | null
  nom: string | null
  nomUsage: string | null
  prenoms: string[]
  naf: string | null
  commune: string | null
  codePostal: string | null
}

type Obj = Record<string, unknown>
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)

export function lireSirene(json: unknown): SireneInfos | null {
  const e = (json as Obj | null)?.etablissement as Obj | undefined
  if (!e || typeof e.siret !== 'string') return null
  const ul = (e.uniteLegale ?? {}) as Obj
  const periodes = Array.isArray(e.periodesEtablissement) ? (e.periodesEtablissement as Obj[]) : []
  const courante = periodes.find(p => p.dateFin == null) ?? periodes[0] ?? {}
  const adr = (e.adresseEtablissement ?? {}) as Obj
  const prenoms = ['prenomUsuelUniteLegale', 'prenom1UniteLegale', 'prenom2UniteLegale', 'prenom3UniteLegale', 'prenom4UniteLegale']
    .map(k => str(ul[k])).filter((p): p is string => !!p)
  const etatEtab = str(courante.etatAdministratifEtablissement)
  const etatUl = str(ul.etatAdministratifUniteLegale)
  const valeurs = [ul.nomUniteLegale, ul.prenom1UniteLegale, ul.denominationUniteLegale, adr.libelleCommuneEtablissement]
  return {
    siret: e.siret,
    actif: etatEtab === 'A' && etatUl !== 'C',
    entrepreneurIndividuel: str(ul.categorieJuridiqueUniteLegale) === '1000',
    diffusionPartielle: str(ul.statutDiffusionUniteLegale) === 'P' || str(e.statutDiffusionEtablissement) === 'P'
      || valeurs.some(v => typeof v === 'string' && /\[ND\]/i.test(v)),
    denomination: str(ul.denominationUniteLegale),
    nom: str(ul.nomUniteLegale),
    nomUsage: str(ul.nomUsageUniteLegale),
    prenoms,
    naf: str(courante.activitePrincipaleEtablissement) ?? str(ul.activitePrincipaleUniteLegale),
    commune: str(adr.libelleCommuneEtablissement),
    codePostal: str(adr.codePostalEtablissement),
  }
}

// ── Décision ───────────────────────────────────────────────────────────

export type SiretRefus = 'format' | 'cle' | 'introuvable' | 'ferme' | 'nom' | 'indisponible'

export type SiretVerdict =
  | { ok: true; infos: SireneInfos; activiteCoherente: boolean | null; aRevoir: string[] }
  | { ok: false; refus: SiretRefus }

/** Applique les règles de Jason à la réponse de l'INSEE. */
export function jugerSiret(
  metier: Metier,
  declare: { prenom: string; nom: string },
  infos: SireneInfos,
): SiretVerdict {
  if (!infos.actif) return { ok: false, refus: 'ferme' }
  const aRevoir: string[] = []
  if (infos.entrepreneurIndividuel) {
    const nomsLisibles = diffuse(infos.nom) && infos.prenoms.some(diffuse)
    if (nomsLisibles) {
      if (!nomsCorrespondent(declare, { nom: infos.nom, nomUsage: infos.nomUsage, prenoms: infos.prenoms })) return { ok: false, refus: 'nom' }
    } else {
      aRevoir.push('noms non diffusés par l’INSEE')
    }
  }
  const coherente = activiteCoherente(metier, infos.naf)
  if (coherente === false) aRevoir.push(`activité ${infos.naf}`)
  return { ok: true, infos, activiteCoherente: coherente, aRevoir }
}

export const MESSAGES_SIRET: Record<SiretRefus, string> = {
  format: 'Le SIRET doit faire 14 chiffres.',
  cle: 'Ce SIRET n’existe pas : vérifie les 14 chiffres (ils figurent sur ton avis de situation INSEE ou sur l’annuaire des entreprises).',
  introuvable: 'Ce SIRET est introuvable dans le répertoire de l’INSEE. Vérifie les 14 chiffres.',
  ferme: 'Ce SIRET correspond à un établissement fermé. Indique le SIRET de ton établissement en activité.',
  nom: 'Le nom et le prénom ne correspondent pas à ceux enregistrés pour ce SIRET à l’INSEE. Pour une entreprise individuelle, indique les tiens tels qu’ils figurent au répertoire.',
  indisponible: 'Le répertoire de l’INSEE ne répond pas pour le moment. Réessaie dans quelques minutes.',
}

// ── Appel de l'API (côté serveur seulement) ────────────────────────────

const SIRENE_URL = 'https://api.insee.fr/api-sirene/3.11/siret/'

/**
 * Interroge l'INSEE : délai court, 2 nouveaux essais sur erreur réseau,
 * 429 ou 5xx. 404 = introuvable. 403 = établissement non diffusible : il
 * existe, mais l'INSEE n'en dit rien (traité comme « à revoir » par l'appelant).
 */
export async function interrogerSirene(
  siret: string,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<{ statut: 'ok'; infos: SireneInfos } | { statut: 'introuvable' | 'non_diffusible' | 'indisponible' }> {
  for (let essai = 0; essai < 3; essai++) {
    if (essai) await new Promise(r => setTimeout(r, 700 * essai))
    try {
      const res = await fetchFn(SIRENE_URL + siret, {
        headers: { 'X-INSEE-Api-Key-Integration': apiKey, Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      })
      if (res.status === 404) return { statut: 'introuvable' }
      if (res.status === 403) return { statut: 'non_diffusible' }
      if (res.status === 429 || res.status >= 500) continue
      if (!res.ok) return { statut: 'indisponible' }
      const infos = lireSirene(await res.json())
      return infos ? { statut: 'ok', infos } : { statut: 'indisponible' }
    } catch {
      // réseau ou délai dépassé : nouvel essai
    }
  }
  return { statut: 'indisponible' }
}

/** Tout le contrôle d'un SIRET : format, clé, INSEE, règles. */
export async function verifierSiret(
  metier: Metier,
  rawSiret: string,
  declare: { prenom: string; nom: string },
  apiKey: string | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<SiretVerdict> {
  const siret = nettoyerSiret(rawSiret)
  if (!siret) return { ok: false, refus: 'format' }
  if (!siretCleValide(siret)) return { ok: false, refus: 'cle' }
  if (!apiKey) return { ok: false, refus: 'indisponible' }
  const r = await interrogerSirene(siret, apiKey, fetchFn)
  if (r.statut === 'introuvable') return { ok: false, refus: 'introuvable' }
  if (r.statut === 'indisponible') return { ok: false, refus: 'indisponible' }
  if (r.statut === 'non_diffusible') {
    const infos: SireneInfos = { siret, actif: true, entrepreneurIndividuel: false, diffusionPartielle: true, denomination: null, nom: null, nomUsage: null, prenoms: [], naf: null, commune: null, codePostal: null }
    return { ok: true, infos, activiteCoherente: null, aRevoir: ['établissement non diffusible (INSEE)'] }
  }
  if (r.statut !== 'ok') return { ok: false, refus: 'indisponible' }
  return jugerSiret(metier, declare, r.infos)
}
