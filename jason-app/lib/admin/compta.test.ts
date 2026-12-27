import { describe, expect, it } from 'vitest'
import { aCompleter, avisStatut, bilanAn, csv, facturesManquantes, lireFacture, lirePiece, mouvements, net, parMoisStripe, plusMois, somme, trimestre, type Mouvement, type Piece } from './compta'
import type { Cout } from './couts'

const t = (jour: string) => Date.parse(`${jour}T12:00:00Z`) / 1000
const cout = (id: string, nom: string, montant: number | null, periode: 'mois' | 'an' = 'mois'): Cout => ({ id, nom, montant, periode, detail: null, conseil: null })
const COUTS = [cout('c', 'Claude Pro', 21.6), cout('s', 'Supabase Pro', 26), cout('v', 'Serveur OVH', 54.86, 'an'), cout('d', 'Noms de domaine', 12.46, 'an')]

describe('mouvements Stripe', () => {
  it('sépare l’argent reçu, les frais et les virements', () => {
    const m = [
      ...mouvements({ created: t('2026-11-03'), amount: 3998, fee: 85, reporting_category: 'charge' }),
      ...mouvements({ created: t('2026-11-04'), amount: -28, fee: 0, reporting_category: 'fee' }),
      ...mouvements({ created: t('2026-11-05'), amount: -3000, fee: 0, reporting_category: 'payout' }),
      ...mouvements({ created: t('2026-12-01'), amount: -1998, fee: 0, reporting_category: 'refund' }),
      ...mouvements({ created: t('2026-12-02'), amount: 500, fee: 0, reporting_category: 'topup' }),
    ]
    expect(somme(m, 'recette')).toBe(20)
    expect(somme(m, 'frais')).toBe(1.13)
    expect(somme(m, 'virement')).toBe(30)
    expect(parMoisStripe(m, '2026-12-27')).toEqual([{ mois: '2026-11', recu: 39.98 }, { mois: '2026-12', recu: -19.98 }])
  })
  it('compte un paiement de fin de mois à l’heure de Paris', () => {
    expect(mouvements({ created: Date.parse('2026-12-31T23:30:00Z') / 1000, amount: 100, fee: 0, reporting_category: 'charge' })[0].jour).toBe('2027-01-01')
  })
  it('aucun mouvement : aucune barre', () => expect(parMoisStripe([], '2026-12-27')).toEqual([]))
})

describe('bilan sur un an', () => {
  const x = { hotes: [{ annuel: 23.76, paiements: 12 }, { annuel: 19.98, paiements: 1 }, { annuel: 19.98, paiements: 1 }], pros: Array.from({ length: 9 }, () => ({ annuel: 39.98, paiements: 1 })), couts: COUTS }
  it('mêle abonnements et partenaires, comme sur la maquette', () => {
    const b = bilanAn({ ...x, partenaires: 130, fraisStripe: 26.22 })
    expect(b.outils).toBeCloseTo(638.52); expect(b.cotisations).toBeCloseTo(121.78); expect(Math.round(b.reste)).toBe(-233)
    expect(b.pct).toBe(70); expect(b.manque).toEqual({ pros: 8, indy: 3, hotes: 16 })
  })
  it('estime les frais si Stripe ne répond pas, et ne manque de rien une fois rentable', () => {
    expect(bilanAn({ ...x, partenaires: 0, fraisStripe: null }).stripe).toBeCloseTo(423.54 * 0.015 + 23 * 0.25)
    expect(bilanAn({ ...x, partenaires: 900, fraisStripe: 0 }).manque).toBeNull()
  })
  it('laisse 30 € d’une fiche pro', () => expect(net(39.98)).toBeCloseTo(30.33))
})

describe('à déclarer', () => {
  const m: Mouvement[] = [{ jour: '2026-10-04', type: 'recette', cents: 16190 }, { jour: '2026-11-16', type: 'recette', cents: 20188 }, { jour: '2026-12-16', type: 'recette', cents: 591 }, { jour: '2026-12-16', type: 'frais', cents: 100 }]
  it('trimestre en cours, avant frais, avec les versements ajoutés', () => {
    const q = trimestre(m, [{ jour: '2026-12-10', montant: 130 }, { jour: null, montant: 5 }], '2026-12-27')
    expect(q).toMatchObject({ nom: 'octobre à décembre 2026', limite: '31 janvier 2027', total: 499.69, ajoutes: 130 })
    expect(q.mois.map(x => x.montant)).toEqual([161.9, 201.88, 135.91])
  })
  it('trimestre précédent en janvier, et mois à venir écartés', () => {
    expect(trimestre(m, [], '2027-01-08', -1).total).toBe(369.69)
    expect(trimestre(m, [], '2027-01-08').mois).toHaveLength(1)
    expect(trimestre([], [], '2027-02-08').limite).toBe('30 avril 2027')
  })
  it('décale les mois', () => { expect(plusMois('2026-12', 1)).toBe('2027-01'); expect(plusMois('2026-01', -2)).toBe('2025-11') })
})

it('conseille selon les recettes', () => expect([554, 12_000, 35_000, 80_000].map(avisStatut)).toEqual(['rester', 'revoir', 'tva', 'limite']))

describe('lecture des factures', () => {
  it('OVH, serveur et domaines', () => {
    expect(lireFacture('Référence\nDate d\'émission : 10 Décembre 2026\nTotal du duplicata HT 45,72 €\nTVA (20%) 9,14 €\nTotal du duplicata TTC 54,86 €\nRubrique VPS\nvps-x.vps.ovh.net', COUTS)).toEqual({ libelle: 'OVH, serveur', jour: '2026-12-10', montant: 54.86, cout_id: 'v', devise: 'EUR' })
    expect(lireFacture('Date d’émission : 09 Décembre 2026\nTotal du duplicata TTC 37,39 €\nRubrique Noms de domaine\nOVH - 2 rue Kellermann', COUTS)).toMatchObject({ jour: '2026-12-09', montant: 37.39, cout_id: 'd' })
  })
  it('Claude en euros, Supabase en dollars sans inventer le montant', () => {
    expect(lireFacture('Invoice\nDate of issue December 18, 2026\nAnthropic Ireland, Limited\nSubtotal €18.00\nTotal €21.60\nAmount due €21.60', COUTS)).toMatchObject({ libelle: 'Claude', jour: '2026-12-18', montant: 21.6, cout_id: 'c' })
    expect(lireFacture('INVOICE\nSupabase Pte. Ltd.\nInvoice date Dec 5, 2026\nAmount due $30.00', COUTS)).toMatchObject({ jour: '2026-12-05', montant: null, cout_id: 's', devise: 'USD' })
  })
  it('autre fournisseur, milliers et date en chiffres', () => {
    expect(lireFacture('Dupont SARL\nFacture du 03/02/2027\nNet à payer : 1 234,50 €', COUTS)).toEqual({ libelle: '', jour: '2027-02-03', montant: 1234.5, cout_id: null, devise: 'EUR' })
  })
  it('photo sans texte : tout reste à compléter', () => expect(lireFacture('', COUTS)).toEqual({ libelle: '', jour: null, montant: null, cout_id: null, devise: null }))
})

describe('factures manquantes', () => {
  const p = (cout_id: string, jour: string): Piece => ({ id: jour + cout_id, sens: 'depense', libelle: 'x', jour, montant: 1, cout_id, fichier: true })
  it('réclame les mois tenus, le mois en cours à partir du 25', () => {
    expect(facturesManquantes(COUTS.slice(0, 1), [], '2026-12-20')).toEqual([])
    expect(facturesManquantes(COUTS.slice(0, 1), [], '2026-12-27')).toEqual([{ cout: 'c', nom: 'Claude Pro', mois: '2026-12' }])
    expect(facturesManquantes(COUTS.slice(0, 1), [p('c', '2026-12-18')], '2027-01-27').map(x => x.mois)).toEqual(['2027-01'])
  })
  it('une facture annuelle vaut un an, trois ans si c’est indiqué', () => {
    expect(facturesManquantes([COUTS[2]], [p('v', '2026-12-10')], '2027-11-27')).toEqual([])
    expect(facturesManquantes([COUTS[2]], [p('v', '2026-12-10')], '2028-01-05')).toHaveLength(1)
    expect(facturesManquantes([{ ...COUTS[3], facture_mois: 36 }], [p('d', '2026-12-09')], '2028-01-05')).toEqual([])
  })
})

it('vérifie la saisie', () => {
  expect(lirePiece({ libelle: 'Indy', jour: '2026-12-10', montant: '130 €' })).toEqual({ ok: true, piece: { libelle: 'Indy', jour: '2026-12-10', montant: 130, cout_id: null } })
  expect(lirePiece({ libelle: '', jour: '2026-12-10', montant: '1' }).ok).toBe(false)
  expect(lirePiece({ libelle: 'x', jour: 'hier', montant: '1' }).ok).toBe(false)
  expect(lirePiece({ libelle: 'x', jour: '2026-12-10', montant: '' }).ok).toBe(false)
  expect(aCompleter({ id: '1', sens: 'depense', libelle: 'x', jour: null, montant: 1, cout_id: null, fichier: true })).toBe(true)
})

it('écrit un CSV pour Excel, sans formule possible', () => expect(csv([['Date', 'Client'], ['2026-12-10', '=1+1'], ['a;b', 12.5]])).toBe("\ufeffDate;Client\r\n2026-12-10;'=1+1\r\n\"a;b\";12,50"))
