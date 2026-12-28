// Fiches non revendiquées (14/12/2026) : règles pures, testées.
// Cadre légal et décisions de Jason : docs/claude/fiches-non-revendiquees.md.
import { siretCleValide } from '@/lib/pros/identite'
import type { ProKind } from '@/lib/pros/metiers'

const APP = 'https://app.guidhote.fr'

/** Villes du premier essai (Jason, 14/12/2026 : « commence par 2 ou 3 villes ») */
export const VILLES_PILOTES = ['paris', 'lyon', 'nice'] as const

/** Audience de la prospection → métier de l'annuaire */
export const METIER_AUDIENCE: Record<string, ProKind> = { photographe: 'photographer', menage: 'cleaner', depannage: 'depannage' }

export type StatutFiche = 'visible' | 'retire' | 'revendique'

/** Lien « revendiquer » reçu par e-mail (le jeton prouve l'accès à la boîte publiée sur le site du pro) */
export const lienRevendication = (claimToken: string) => `${APP}/fiche-pro/${claimToken}`
/** Lien « retirer », même page, ouverte directement sur la confirmation du retrait */
export const lienRetrait = (claimToken: string) => `${APP}/fiche-pro/${claimToken}?retirer=1`

/** Identifiant reçu dans l'adresse : jeton d'e-mail (uuid) ou identifiant court de la page de ville */
export function lireIdentifiant(raw: string): { kind: 'jeton'; value: string } | { kind: 'public'; value: string } | null {
  const s = String(raw ?? '').trim().toLowerCase()
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s)) return { kind: 'jeton', value: s }
  if (/^[0-9a-f]{12}$/.test(s)) return { kind: 'public', value: s }
  return null
}

/**
 * SIRET publiés sur une page (mentions légales le plus souvent) :
 * 14 chiffres, groupés ou non (« 123 456 789 00012 »), clé de Luhn valide.
 * Un SIREN seul (9 chiffres) ne suffit pas : l'INSEE se consulte par SIRET.
 */
export function extraireSirets(html: string): string[] {
  const texte = String(html ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ')
  const found = new Set<string>()
  for (const m of texte.matchAll(/(?<![0-9])([0-9](?:[ . ]?[0-9]){13})(?![0-9])/g)) {
    const s = m[1].replace(/[ . ]/g, '')
    if (s.length === 14 && !/^0+$/.test(s) && siretCleValide(s)) found.add(s)
  }
  return Array.from(found)
}

/** Nom affiché : nom commercial publié par le pro, nettoyé (pas de mention juridique, 80 caractères) */
export function nomAffiche(entreprise: string | null | undefined, nom: string | null | undefined): string | null {
  const brut = String(entreprise || nom || '').replace(/\s+/g, ' ').trim()
  if (brut.length < 2) return null
  const sans = brut.replace(/\s*[,(-]?\s*\b(sarl|sas|sasu|eurl|ei|eirl|sa|sci|snc)\b\.?\)?\s*$/i, '').trim()
  return (sans || brut).slice(0, 80)
}

/**
 * Le contact peut-il recevoir une fiche ? Contacts déjà sortis, inscrits ou
 * sans site exclus ; l'adresse doit être celle du site du pro (règle de la
 * prospection : « autre » = 23 % de rebonds).
 */
export function contactEligible(c: { stage: string; site_web: string | null; email: string | null }, bloque: boolean): boolean {
  if (bloque || !c.email || !c.site_web) return false
  return !['desinscrit', 'pas_interesse', 'invalide', 'inscrit', 'client'].includes(c.stage)
}

/** Libellés du bloc des pages de ville */
export const LIBELLES_BLOC: Record<ProKind, { titre: string; ligne: string }> = {
  photographer: { titre: 'Autres photographes et vidéastes', ligne: 'Photographe ou vidéaste' },
  cleaner: { titre: 'Autres équipes de ménage', ligne: 'Ménage et entretien' },
  depannage: { titre: 'Autres pros du dépannage', ligne: 'Dépannage et maintenance' },
}

/**
 * Lien du bouton « Compléter ma fiche » (28/12/2026). Le nom ouvre le formulaire
 * en mode « ta fiche » (formule gratuite). SIRET et e-mail dans le # : jamais
 * envoyés au serveur ni aux statistiques, et seulement pour un pro venu de son
 * e-mail (`jeton`), qui a prouvé que la boîte est la sienne.
 */
export function lienInscription(base: string, f: { nom: string; ville: string }, prive?: { jeton: string; siret: string; email: string | null } | null): string {
  const q = `${base}?ville=${encodeURIComponent(f.ville)}&nom=${encodeURIComponent(f.nom)}`
  if (!prive) return q
  const h = [/^[0-9]{14}$/.test(prive.siret) ? `siret=${prive.siret}` : '', prive.email ? `email=${encodeURIComponent(prive.email)}` : ''].filter(Boolean).join('&')
  return `${q}&revendication=${prive.jeton}${h ? `#${h}` : ''}`
}

/** Séquence d'e-mails de revendication (clés `revendication_*` de playbook.ts) */
export const isRevendicationSequence = (playbookKey: string | null | undefined) => !!playbookKey?.startsWith('revendication_')

/**
 * Test de deux e-mails (27/12/2026) : clé de la séquence du n-ième nouveau pro
 * d'un métier, une fois sur deux version A, une fois sur deux version B.
 */
export const sequenceDuTest = (audience: string, n: number) => `revendication_${audience}_${n % 2 ? 'b' : 'a'}`
export type VersionEmail = 'avant' | 'a' | 'b'
export const versionDe = (playbookKey: string): VersionEmail => playbookKey.endsWith('_a') ? 'a' : playbookKey.endsWith('_b') ? 'b' : 'avant'

/** Variables d'un e-mail pour un contact qui a une fiche : nom affiché et liens */
export function ficheVars(fiche: { nom: string; claim_token: string } | null | undefined): Record<string, string> {
  if (!fiche) return {}
  return { entreprise: fiche.nom, lien_fiche: lienRevendication(fiche.claim_token), lien_retrait: lienRetrait(fiche.claim_token) }
}
