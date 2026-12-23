import { describe, expect, it } from 'vitest'
import { avisPublic, cleanSuivi, compteur, dansUnAn, dateRappel, duAu, estDirect, canalDuSejour, groupeOf, invitation, messageManque, phaseOf } from './fiche'

const x = { date_arrivee: '2026-12-26', date_depart: '2026-12-30' }

describe('fiche voyageur', () => {
  it('suit le séjour dans le temps', () => {
    expect(phaseOf(x, '2026-12-23')).toBe('avant')
    expect(phaseOf(x, '2026-12-26')).toBe('place')
    expect(phaseOf(x, '2026-12-30')).toBe('place')
    expect(phaseOf(x, '2026-12-31')).toBe('apres')
    expect(phaseOf(x, '2027-11-30')).toBe('longtemps')
  })
  it('compte les jours, les nuits, les mois', () => {
    expect(compteur(x, '2026-12-23')).toEqual({ n: '3', label: 'jours avant son arrivée' })
    expect(compteur(x, '2026-12-29')).toEqual({ n: '1', label: 'nuit encore chez toi' })
    expect(compteur(x, '2026-12-30').n).toBe('Jour J')
    expect(compteur(x, '2026-12-31')).toEqual({ n: '1', label: 'jour depuis son départ' })
    expect(compteur(x, '2027-11-30')).toEqual({ n: '11', label: 'mois depuis son séjour' })
    expect(compteur(x, '2029-01-15')).toEqual({ n: '2', label: 'ans depuis son séjour' })
  })
  it('compare les voyageurs déclarés et attendus', () => {
    expect(groupeOf(4, null, 0).etat).toBe('vide')
    expect(groupeOf(4, '2026-12-20', 2)).toEqual({ declares: 3, attendus: 4, etat: 'manque' })
    expect(groupeOf(4, '2026-12-20', 3).etat).toBe('ok')
    expect(groupeOf(4, '2026-12-20', 4).etat).toBe('trop')
    expect(groupeOf(null, '2026-12-20', 4).etat).toBe('ok')
  })
  it('garde la plateforme du séjour avant celle du voyageur', () => {
    expect(estDirect(canalDuSejour('direct', 'airbnb'))).toBe(true)
    expect(estDirect(canalDuSejour(null, 'airbnb'))).toBe(false)
    expect(estDirect(canalDuSejour(null, null))).toBe(false)
  })
  it('écrit un avis lisible', () => {
    expect(avisPublic('Léa', 'oui', ['Bon contact', 'Propre'])).toBe('Léa a laissé le logement propre et a été très facile à joindre. Je recommande ce voyageur à tous les hôtes.')
    expect(avisPublic('Léa', 'bof', [])).toBe('Léa a séjourné chez moi. Merci pour ce séjour.')
  })
  it('propose la même période, le même jour de la semaine', () => {
    const y = dansUnAn(x, '2027-01-02')
    expect(y).toEqual({ date_arrivee: '2027-12-25', date_depart: '2027-12-29' })
    expect(dansUnAn(x, '2028-03-01').date_arrivee > '2028-03-01').toBe(true)
    expect(duAu(y)).toBe('du 25 au 29 décembre 2027')
    expect(duAu({ date_arrivee: '2027-12-30', date_depart: '2028-01-02' })).toBe('du 30 décembre 2027 au 2 janvier 2028')
  })
  it('rappelle après le départ, sinon avant la même période', () => {
    expect(dateRappel(x, '2026-12-23')).toBe('2026-12-31')
    expect(dateRappel(x, '2027-01-02')).toBe('2027-09-26')
    expect(dateRappel(x, '2027-11-30')).toBe('2027-12-30')
  })
  it('laisse toujours refuser les prochains messages', () => {
    expect(invitation('Léa', 'Studio', dansUnAn(x, '2027-01-02'), 'depart')).toMatch(/départ tardif[\s\S]*ne vous écrive plus/)
    expect(messageManque('Léa', groupeOf(4, 'x', 2), 'https://u')).toContain('1 voyageur sur 4')
  })
  it('nettoie ce qui vient du navigateur', () => {
    expect(cleanSuivi({ bilans: { a: { avis: 'oui', points: ['Propre', 'Pirate'], le: '2027-01-01' }, b: { avis: 'x' } }, rappel: 'demain', jamais: 'oui', autre: 1 }))
      .toEqual({ bilans: { a: { avis: 'oui', points: ['Propre'], le: '2027-01-01' } }, rappel: null, jamais: false })
    expect(cleanSuivi(null)).toEqual({})
  })
})
