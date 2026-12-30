import { describe, expect, it } from 'vitest'
import { composerRecu, erreurRecu, messageRecu, langueRecu, refRecu, type RecuDonnees } from './recu'
import { construireRecuPdf } from './recu-pdf'

const D: RecuDonnees = { sejourId: 'ab12-cd', langue: 'fr', voyageur: 'Claire Dumont', entreprise: '', logement: 'La Maison du Port', adresse: 'Honfleur', arrivee: '2027-03-05', depart: '2027-03-08', montant: 435, menage: 45, taxe: 9, paye: true, moyen: 'virement', hote: 'Paul Martin', numero: '' }
const plat = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ')

describe('reçu de séjour', () => {
  it('sépare le ménage et ajoute la taxe', () => {
    const r = composerRecu(D)
    expect(r.lignes.map(([a, b]) => `${a} ${plat(b)}`)).toEqual(['Voyageur Claire Dumont', 'Hébergement 390,00 €', 'Ménage 45,00 €', 'Taxe de séjour 9,00 €'])
    expect(plat(r.total)).toBe('444,00 €')
    expect(r.nuits).toBe('3 nuits')
    expect(r.pied).toBe("Réglé par virement. Hôte : Paul Martin. Ce document n'est pas une facture.")
  })
  it('centimes justes', () => expect(plat(composerRecu({ ...D, montant: 100.1, menage: 0.2, taxe: 0.7 }).total)).toBe('100,80 €'))
  it('sans détail : une seule ligne de séjour', () => expect(composerRecu({ ...D, menage: null, taxe: null }).lignes.map(l => l[0])).toEqual(['Voyageur', 'Séjour']))
  it('pas payé : jamais écrit « reçu » ni un moyen de paiement', () => {
    const r = composerRecu({ ...D, paye: false })
    expect([r.titre, r.etat, r.totalNom]).toEqual(['Récapitulatif de séjour', 'À payer', 'Total à payer'])
    expect(r.pied).not.toContain('Réglé')
    expect(messageRecu({ ...D, paye: false }, 'Claire')).toContain('récapitulatif')
  })
  it('une nuit, changement d\'heure, autres langues', () => {
    expect(composerRecu({ ...D, langue: 'en', arrivee: '2027-03-27', depart: '2027-03-28' }).nuits).toBe('1 night')
    expect(messageRecu({ ...D, langue: 'pt' }, 'Ana')).toContain('Olá Ana')
  })
  it('refuse un reçu faux', () => {
    expect(erreurRecu({ ...D, montant: 0 }, false)).toBe('montant')
    expect(erreurRecu({ ...D, menage: 500 }, false)).toBe('menage')
    expect(erreurRecu(D, true)).toBe('entreprise')
    expect(erreurRecu(D, false)).toBeNull()
  })
  it('langue de départ', () => expect([null, 'FR', 'PT', 'US'].map(langueRecu)).toEqual(['fr', 'fr', 'pt', 'en']))
  it('référence stable', () => expect(refRecu(D.sejourId, D.arrivee)).toBe('20270305-AB12'))
  it('tient sur une page', () => {
    for (const langue of ['fr', 'en', 'pt'] as const) expect(construireRecuPdf(composerRecu({ ...D, langue, entreprise: 'Atelier Nord SAS '.repeat(8), logement: 'Une très longue maison '.repeat(4) })).getNumberOfPages()).toBe(1)
  })
})
