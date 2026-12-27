import { describe, expect, it } from 'vitest'
import { aCompleter, avisStatut, bilanAn, choisirPdf, csv, enEuros, estDouble, estMailFacture, facturesManquantes, lireTaux, motsOutils, rechercheGmail, lireFacture, lirePiece, mouvements, net, parMoisStripe, plusMois, somme, trimestre, type Mouvement, type Piece } from './compta'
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
    expect(lireFacture('Référence\nDate d\'émission : 10 Décembre 2026\nTotal du duplicata HT 45,72 €\nTVA (20%) 9,14 €\nTotal du duplicata TTC 54,86 €\nRubrique VPS\nvps-x.vps.ovh.net', COUTS)).toMatchObject({ libelle: 'OVH, serveur', jour: '2026-12-10', montant: 54.86, cout_id: 'v', devise: 'EUR' })
    expect(lireFacture('Date d’émission : 09 Décembre 2026\nTotal du duplicata TTC 37,39 €\nRubrique Noms de domaine\nOVH - 2 rue Kellermann', COUTS)).toMatchObject({ jour: '2026-12-09', montant: 37.39, cout_id: 'd' })
  })
  it('Claude en euros, Supabase en dollars sans inventer le montant', () => {
    expect(lireFacture('Invoice\nDate of issue December 18, 2026\nAnthropic Ireland, Limited\nSubtotal €18.00\nTotal €21.60\nAmount due €21.60', COUTS)).toMatchObject({ libelle: 'Claude', jour: '2026-12-18', montant: 21.6, cout_id: 'c' })
    expect(lireFacture('INVOICE\nSupabase Pte. Ltd.\nInvoice date Dec 5, 2026\nAmount due $30.00', COUTS)).toMatchObject({ jour: '2026-12-05', montant: null, cout_id: 's', devise: 'USD' })
  })
  it('autre fournisseur, milliers et date en chiffres', () => {
    expect(lireFacture('Dupont SARL\nFacture du 03/02/2027\nNet à payer : 1 234,50 €', COUTS)).toMatchObject({ libelle: '', jour: '2027-02-03', montant: 1234.5, cout_id: null, devise: 'EUR' })
  })
  it('photo sans texte : tout reste à compléter', () => expect(lireFacture('', COUTS)).toMatchObject({ libelle: '', jour: null, montant: null, cout_id: null, devise: null }))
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
  expect(lirePiece({ libelle: 'Indy', jour: '2026-12-10', montant: '130 €' })).toMatchObject({ ok: true, piece: { libelle: 'Indy', jour: '2026-12-10', montant: 130, cout_id: null } })
  expect(lirePiece({ libelle: '', jour: '2026-12-10', montant: '1' }).ok).toBe(false)
  expect(lirePiece({ libelle: 'x', jour: 'hier', montant: '1' }).ok).toBe(false)
  expect(lirePiece({ libelle: 'x', jour: '2026-12-10', montant: '' }).ok).toBe(false)
  expect(aCompleter({ id: '1', sens: 'depense', libelle: 'x', jour: null, montant: 1, cout_id: null, fichier: true })).toBe(true)
})

it('écrit un CSV pour Excel, sans formule possible', () => expect(csv([['Date', 'Client'], ['2026-12-10', '=1+1'], ['a;b', 12.5]])).toBe("\ufeffDate;Client\r\n2026-12-10;'=1+1\r\n\"a;b\";12,50"))

describe('autre monnaie', () => {
  const VERCEL = "Facture\nNuméro de facture X 0003\nDate d'émission 4 décembre 2026\nDate d'échéance 4 décembre 2026\nVercel Inc.\n24,00 $US à régler le 4 décembre 2026\nSous-total 20,00 $US\nTotal hors taxes 20,00 $US\nTotal 24,00 $US\nMontant dû 24,00 $US"
  const AVOIR = "Page 1 sur 2\nRemboursement\nNuméro de facture X 0003\nDate d'émission 14 décembre 2026\nVercel Inc.\n16,26 $US remboursé le 14 décembre 2026\nTotal 24,00 $US\nMontant payé 24,00 $US\nTotal crédité 16,26 $US"
  it('garde le montant de la facture, à convertir', () => {
    expect(lireFacture(VERCEL, COUTS)).toEqual({ libelle: 'Vercel', jour: '2026-12-04', montant: null, cout_id: null, devise: 'USD', montant_devise: 24 })
    expect(lireFacture('INVOICE\nSupabase Pte. Ltd.\nInvoice date Dec 5, 2026\nDue date Dec 5, 2026\nAmount due $30.00\nSubtotal $25.00\nVAT (20%) $5.00\nAmount due $30.00', COUTS)).toMatchObject({ libelle: 'Supabase', jour: '2026-12-05', cout_id: 's', devise: 'USD', montant_devise: 30 })
  })
  it('compte un remboursement en moins, à sa date', () => {
    expect(lireFacture(AVOIR, COUTS)).toMatchObject({ libelle: 'Vercel, remboursement', jour: '2026-12-14', devise: 'USD', montant_devise: -16.26 })
    expect(lireFacture('Refund\nDate of issue December 14, 2026\nAnthropic\n€21.60 refunded on December 14, 2026\nAmount paid €21.60', COUTS)).toMatchObject({ libelle: 'Claude, remboursement', montant: -21.6 })
  })
  it('un remboursement ne remplace pas la facture du mois', () => {
    const p = (montant: number): Piece => ({ id: '1', sens: 'depense', libelle: 'Claude', jour: '2026-12-18', montant, cout_id: 'c', fichier: true })
    expect(facturesManquantes([COUTS[0]], [p(-21.6)], '2026-12-27')).toHaveLength(1)
    expect(facturesManquantes([COUTS[0]], [p(21.6)], '2026-12-27')).toHaveLength(0)
  })
  it('lit les deux formats de la Banque centrale européenne', () => {
    const csvBce = 'KEY,FREQ,CURRENCY,CURRENCY_DENOM,EXR_TYPE,EXR_SUFFIX,TIME_PERIOD,OBS_VALUE,OBS_STATUS\r\nEXR.D.USD.EUR.SP00.A,D,USD,EUR,SP00,A,2026-12-03,1.2,A\r\nEXR.D.USD.EUR.SP00.A,D,USD,EUR,SP00,A,2026-12-04,1.25,A\r\n'
    const xml = "<?xml version='1.0'?><gesmes:Envelope><Cube><Cube time='2026-12-04'><Cube currency='USD' rate='1.25'/><Cube currency='JPY' rate='180'/></Cube><Cube time='2026-12-03'><Cube currency='USD' rate='1.2'/></Cube></Cube></gesmes:Envelope>"
    expect(lireTaux(csvBce, 'USD')).toEqual({ '2026-12-03': 1.2, '2026-12-04': 1.25 })
    expect(lireTaux(xml, 'USD')).toEqual({ '2026-12-03': 1.2, '2026-12-04': 1.25 })
    expect(lireTaux('<html>panne</html>', 'USD')).toEqual({})
  })
  it('prend le taux du jour, ou celui de la veille du week-end', () => {
    const taux = { '2026-12-03': 1.2, '2026-12-04': 1.25 }
    expect(enEuros(30, taux, '2026-12-05')).toBe(24); expect(enEuros(24, taux, '2026-12-03')).toBe(20)
    expect(enEuros(30, taux, '2026-12-01')).toBeNull(); expect(enEuros(30, taux, '2026-12-27')).toBeNull(); expect(enEuros(30, {}, '2026-12-05')).toBeNull()
  })
})

describe('relève de Gmail', () => {
  const mots = motsOutils([...COUTS, { nom: 'Notion Plus' }])
  const mail = (adresse: string, nom: string, objet: string) => estMailFacture({ adresse, nom, objet }, mots)
  it('reconnaît les factures de ses outils', () => {
    expect(mots).toEqual(['anthropic', 'claude', 'supabase', 'notion'])
    expect(mail('invoice+statements+acct_1@stripe.com', 'Anthropic Ireland, Limited', 'Your receipt from Anthropic Ireland, Limited #2182')).toBe(true)
    expect(mail('invoice+statements@supabase.com', 'Supabase Pte. Ltd.', 'New invoice from Supabase Pte. Ltd. (#1)')).toBe(true)
    expect(mail('invoice+statements@vercel.com', 'Vercel Inc.', 'Votre reçu nº 2114 de Vercel Inc.')).toBe(true)
    expect(mail('invoice+statements@vercel.com', 'Vercel Inc.', 'Votre remboursement nº 3895 de Vercel Inc.')).toBe(true)
    expect(mail('team@makenotion.com', 'Notion', 'Your invoice')).toBe(true)
  })
  it('n’ouvre pas le reste', () => {
    expect(mail('no_reply@leroymerlin.fr', 'Leroy Merlin', 'Votre facture 610701')).toBe(false)
    expect(mail('noreply@booking.com', 'Booking.com', 'Booking.com Invoice 1660761084')).toBe(false)
    expect(mail('ant.wilson@supabase.com', 'Ant at Supabase', 'Supa Update March 2026')).toBe(false)
    expect(mail('x@fauxvercel.com', 'Fournisseur', 'Votre facture')).toBe(false)
    expect(rechercheGmail(mots)).toContain('filename:pdf {from:anthropic.com')
  })
  it('choisit l’avoir, puis la facture, puis le reçu', () => {
    const f = (filename: string, mimeType = 'application/pdf') => ({ filename, mimeType })
    expect(choisirPdf([f('Invoice-1.pdf'), f('Refund-2.pdf')])?.filename).toBe('Refund-2.pdf')
    expect(choisirPdf([f('Receipt-1.pdf'), f('Invoice-2.pdf', 'application/octet-stream')])?.filename).toBe('Invoice-2.pdf')
    expect(choisirPdf([f('logo.png', 'image/png')])).toBeNull()
  })
  it('ne range pas deux fois la même facture', () => {
    const lu = { montant: 24, devise: 'USD', montant_devise: 30 }
    expect(estDouble([], lu)).toBe(false)
    expect(estDouble([{ montant: null }], lu)).toBe(true)
    expect(estDouble([{ montant: 25.1 }], lu)).toBe(true)
    expect(estDouble([{ montant: 24, devise: 'USD', montant_devise: 30 }], lu)).toBe(true)
    expect(estDouble([{ montant: 80, devise: 'USD', montant_devise: 100 }], lu)).toBe(false)
    expect(estDouble([{ montant: 21.6 }], { montant: 5, devise: 'EUR', montant_devise: 5 })).toBe(false)
  })
})
