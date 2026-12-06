import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import {
  normaliserTelephone, nettoyerSiret, siretCleValide, nomsCorrespondent, activiteCoherente,
  lireSirene, jugerSiret, verifierSiret, interrogerSirene,
} from './identite'

describe('normaliserTelephone', () => {
  it('écrit le même numéro de la même façon, quelle que soit la saisie', () => {
    const attendu = '+33612345678'
    for (const s of ['0612345678', '06 12 34 56 78', '06.12.34.56.78', '06-12-34-56-78', '+33612345678', '+33 6 12 34 56 78',
      '+33 (0)6 12 34 56 78', '+33 06 12 34 56 78', '0033612345678', '0033 6 12 34 56 78', '33612345678']) {
      expect(normaliserTelephone(s), s).toBe(attendu)
    }
  })
  it('garde les numéros étrangers au format international', () => {
    expect(normaliserTelephone('+32 470 12 34 56')).toBe('+32470123456')
    expect(normaliserTelephone('001 514 555 0199')).toBe('+15145550199')
  })
  it('refuse ce qui n’est pas un numéro', () => {
    for (const s of ['', null, 'abc', '0612', '061234567890', '+33 6 12 34', '+0612345678', '0012345']) {
      expect(normaliserTelephone(s as string), String(s)).toBeNull()
    }
  })
  it('donne le même résultat que la migration 205 (jm_tel_fr_e164) pour les numéros français', () => {
    // jm_tel_fr_e164 : chiffres seuls, puis 0X…, 33X…, 0033X…
    const sql = (raw: string) => {
      const d = raw.replace(/[^0-9]/g, '')
      if (/^0[1-9][0-9]{8}$/.test(d)) return '+33' + d.slice(1)
      if (/^33[1-9][0-9]{8}$/.test(d)) return '+' + d
      if (/^0033[1-9][0-9]{8}$/.test(d)) return '+' + d.slice(2)
      return null
    }
    for (const s of ['06 12 34 56 78', '+33 6 12 34 56 78', '0033612345678', '01 23 45 67 89']) {
      expect(normaliserTelephone(s)).toBe(sql(s))
    }
  })
})

describe('SIRET', () => {
  it('nettoie les espaces et les points', () => {
    expect(nettoyerSiret('732 829 320 00074')).toBe('73282932000074')
    expect(nettoyerSiret('732.829.320.00074')).toBe('73282932000074')
    expect(nettoyerSiret('7328293200007')).toBeNull()
    expect(nettoyerSiret('7328293200007A')).toBeNull()
  })
  it('contrôle la clé (Luhn) et l’exception de La Poste', () => {
    expect(siretCleValide('73282932000074')).toBe(true)
    expect(siretCleValide('73282932000075')).toBe(false)
    expect(siretCleValide('35600000000001')).toBe(true) // La Poste : somme des chiffres multiple de 5
    expect(siretCleValide('35600000000002')).toBe(false)
    expect(siretCleValide('12300000000001')).toBe(false) // même somme, mais pas La Poste
  })
})

describe('nomsCorrespondent', () => {
  const registre = { nom: 'DUPONT', nomUsage: 'MARTIN', prenoms: ['JEAN-PIERRE', 'LUC'] }
  it('ignore la casse, les accents et les tirets', () => {
    expect(nomsCorrespondent({ prenom: 'Jean-Pierre', nom: 'Dupont' }, registre)).toBe(true)
    expect(nomsCorrespondent({ prenom: 'jean pierre', nom: 'DUPONT' }, registre)).toBe(true)
    expect(nomsCorrespondent({ prenom: 'Luc', nom: 'Martin' }, registre)).toBe(true) // nom d'usage, 2e prénom
    expect(nomsCorrespondent({ prenom: 'Élodie', nom: 'Dupont' }, { nom: 'DUPONT', prenoms: ['ELODIE'] })).toBe(true)
  })
  it('refuse un autre nom ou un autre prénom', () => {
    expect(nomsCorrespondent({ prenom: 'Paul', nom: 'Dupont' }, registre)).toBe(false)
    expect(nomsCorrespondent({ prenom: 'Jean', nom: 'Durand' }, registre)).toBe(false)
    expect(nomsCorrespondent({ prenom: '', nom: 'Dupont' }, registre)).toBe(false)
  })
})

describe('activiteCoherente', () => {
  it('reconnaît les activités habituelles de chaque métier', () => {
    expect(activiteCoherente('photographer', '74.20Z')).toBe(true)
    expect(activiteCoherente('photographer', '59.11B')).toBe(true)
    expect(activiteCoherente('cleaner', '81.21Z')).toBe(true)
    expect(activiteCoherente('cleaner', '68.32A')).toBe(true)
    expect(activiteCoherente('depannage', '43.22A')).toBe(true)
    expect(activiteCoherente('depannage', '95.22Z')).toBe(true)
  })
  it('signale une activité inattendue, sans refuser', () => {
    expect(activiteCoherente('photographer', '81.21Z')).toBe(false)
    expect(activiteCoherente('cleaner', '62.01Z')).toBe(false)
    expect(activiteCoherente('cleaner', null)).toBeNull()
  })
})

// Réponse type de /api-sirene/3.11/siret/{siret} (champs utiles seulement)
const reponse = (o: { etat?: string; cat?: string; nom?: string; prenom?: string; naf?: string; diff?: string } = {}) => ({
  header: { statut: 200, message: 'ok' },
  etablissement: {
    siret: '73282932000074',
    statutDiffusionEtablissement: o.diff ?? 'O',
    uniteLegale: {
      etatAdministratifUniteLegale: 'A', statutDiffusionUniteLegale: o.diff ?? 'O',
      categorieJuridiqueUniteLegale: o.cat ?? '1000', denominationUniteLegale: null,
      nomUniteLegale: o.nom ?? 'DUPONT', nomUsageUniteLegale: null, prenom1UniteLegale: o.prenom ?? 'CLAIRE', prenomUsuelUniteLegale: o.prenom ?? 'CLAIRE',
      activitePrincipaleUniteLegale: o.naf ?? '81.21Z',
    },
    adresseEtablissement: { codePostalEtablissement: '69003', libelleCommuneEtablissement: 'LYON 3EME' },
    periodesEtablissement: [{ dateFin: null, etatAdministratifEtablissement: o.etat ?? 'A', activitePrincipaleEtablissement: o.naf ?? '81.21Z' }],
  },
})

describe('lireSirene et jugerSiret', () => {
  const claire = { prenom: 'Claire', nom: 'Dupont' }
  it('accepte un entrepreneur individuel actif au bon nom', () => {
    const v = jugerSiret('cleaner', claire, lireSirene(reponse())!)
    expect(v.ok).toBe(true)
    if (v.ok) { expect(v.activiteCoherente).toBe(true); expect(v.aRevoir).toEqual([]) }
  })
  it('refuse un établissement fermé', () => {
    expect(jugerSiret('cleaner', claire, lireSirene(reponse({ etat: 'F' }))!)).toEqual({ ok: false, refus: 'ferme' })
  })
  it('refuse un entrepreneur individuel dont le nom ne correspond pas', () => {
    expect(jugerSiret('cleaner', { prenom: 'Paul', nom: 'Durand' }, lireSirene(reponse())!)).toEqual({ ok: false, refus: 'nom' })
  })
  it('société : pas de comparaison du nom (on enregistre le responsable)', () => {
    expect(jugerSiret('cleaner', { prenom: 'Paul', nom: 'Durand' }, lireSirene(reponse({ cat: '5499' }))!).ok).toBe(true)
  })
  it('noms masqués par l’INSEE (diffusion partielle) : accepté, signalé à revoir', () => {
    const v = jugerSiret('cleaner', claire, lireSirene(reponse({ nom: '[ND]', prenom: '[ND]', diff: 'P' }))!)
    expect(v.ok).toBe(true)
    if (v.ok) expect(v.aRevoir).toContain('noms non diffusés par l’INSEE')
  })
  it('activité inattendue : accepté, signalé à revoir', () => {
    const v = jugerSiret('photographer', claire, lireSirene(reponse())!)
    expect(v.ok).toBe(true)
    if (v.ok) expect(v.aRevoir).toEqual(['activité 81.21Z'])
  })
})

describe('verifierSiret (appel de l’INSEE simulé)', () => {
  const claire = { prenom: 'Claire', nom: 'Dupont' }
  const rep = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status })
  it('refuse sans appeler l’INSEE si le format ou la clé est faux', async () => {
    const f = vi.fn()
    expect(await verifierSiret('cleaner', '123', claire, 'k', f as unknown as typeof fetch)).toEqual({ ok: false, refus: 'format' })
    expect(await verifierSiret('cleaner', '73282932000075', claire, 'k', f as unknown as typeof fetch)).toEqual({ ok: false, refus: 'cle' })
    expect(f).not.toHaveBeenCalled()
  })
  it('envoie la clé dans l’en-tête de l’INSEE et lit la réponse', async () => {
    const f = vi.fn(async () => rep(200, reponse()))
    const v = await verifierSiret('cleaner', '732 829 320 00074', claire, 'ma-cle', f as unknown as typeof fetch)
    expect(v.ok).toBe(true)
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.insee.fr/api-sirene/3.11/siret/73282932000074')
    expect((init.headers as Record<string, string>)['X-INSEE-Api-Key-Integration']).toBe('ma-cle')
  })
  it('404 = introuvable', async () => {
    expect(await verifierSiret('cleaner', '73282932000074', claire, 'k', (async () => rep(404)) as unknown as typeof fetch)).toEqual({ ok: false, refus: 'introuvable' })
  })
  it('réessaie sur 5xx puis abandonne (« indisponible »)', async () => {
    const f = vi.fn(async () => rep(503))
    expect(await interrogerSirene('73282932000074', 'k', f as unknown as typeof fetch)).toEqual({ statut: 'indisponible' })
    expect(f).toHaveBeenCalledTimes(3)
  }, 10_000)
  it('sans clé INSEE configurée : indisponible, jamais accepté', async () => {
    expect(await verifierSiret('cleaner', '73282932000074', claire, undefined)).toEqual({ ok: false, refus: 'indisponible' })
  })
})

describe('miroir du site', () => {
  it('scripts/lib/pro-identite.cjs est à jour (node scripts/gen-pro-identite.mjs)', async () => {
    const { generer, OUT } = await import('../../scripts/gen-pro-identite.mjs')
    expect(readFileSync(OUT, 'utf8')).toBe(generer())
  })
  it('le miroir se charge et applique les mêmes règles', () => {
    const site = createRequire(import.meta.url)('../../../scripts/lib/pro-identite.cjs')
    expect(site.normaliserTelephone('06 12 34 56 78')).toBe(normaliserTelephone('06 12 34 56 78'))
    expect(site.siretCleValide('73282932000074')).toBe(true)
  })
})
