import { describe, it, expect } from 'vitest'
import { eventIsFor, feedsInScope, importAlreadyEntered, inScope, logementOfText, scopeOf, titleNames, voyageursInScope } from './scope'

const A = { id: 'a', nom: 'Studio' }, B = { id: 'b', nom: 'Studio 2' }

describe('scopeOf', () => {
  it('aucun filtre pour « Tous » ou un seul logement', () => {
    expect(scopeOf({ propertyId: 'all', property: null, allProperties: [A, B] })).toBeNull()
    expect(scopeOf({ propertyId: 'a', property: A, allProperties: [A] })).toBeNull()
  })
  it('logement choisi, avec ou sans fiche', () => {
    expect(scopeOf({ propertyId: 'a', property: A, allProperties: [A, B] })).toEqual({ id: 'a', nom: 'Studio' })
    expect(scopeOf({ propertyId: 'virtual:Villa', property: { nom: 'Villa' }, allProperties: [A, B] })).toEqual({ id: null, nom: 'Villa' })
  })
})

describe('inScope', () => {
  it("l'identifiant passe avant le nom", () => {
    expect(inScope(A, { logement_id: 'a', nom: 'Ancien nom' })).toBe(true)
    expect(inScope(A, { logement_id: 'b', nom: 'Studio' })).toBe(false)
  })
  it('sinon le nom exact, sans tenir compte de la casse', () => {
    expect(inScope(A, { nom: ' STUDIO ' })).toBe(true)
    expect(inScope(A, { nom: 'Studio 2' })).toBe(false)
    expect(inScope(A, { nom: null })).toBe(false)
    expect(inScope(null, { nom: null })).toBe(true)
  })
})

describe('feedsInScope', () => {
  const logements = [{ nom: 'Studio', ical_airbnb: 'webcal://airbnb.fr/1.ics' }, { nom: 'Studio 2', ical_booking: 'https://booking.com/2' }]
  const feeds = [{ id: '1', url: 'https://airbnb.fr/1.ics' }, { id: '2', url: 'https://booking.com/2/' }, { id: '3', url: 'https://orphelin.fr/3' }]
  it('rend les flux dont le lien est sur la fiche', () => {
    expect(feedsInScope(A, logements, feeds).map(f => f.id)).toEqual(['1'])
    expect(feedsInScope(B, logements, feeds).map(f => f.id)).toEqual(['2'])
    expect(feedsInScope(null, logements, feeds)).toHaveLength(3)
  })
})

describe('titleNames et eventIsFor', () => {
  const noms = ['Studio', 'Studio 2', 'Gîte (haut)']
  it('ne confond pas « Studio » et « Studio 2 »', () => {
    expect(titleNames('Ménage · Studio 2', 'Studio', noms)).toBe(false)
    expect(titleNames('Ménage · Studio 2', 'Studio 2', noms)).toBe(true)
    expect(titleNames('Ménage · Studio', 'Studio', noms)).toBe(true)
    expect(titleNames('Ménage · Studio', 'Studio 2', noms)).toBe(false)
    expect(titleNames('Ménage Studio et Studio 2', 'Studio', noms)).toBe(true)
  })
  it('texte libre, accents et caractères spéciaux', () => {
    expect(titleNames('ménage du studio à 10h', 'Studio', noms)).toBe(true)
    expect(titleNames('Ménage · Gîte (haut)', 'Gîte (haut)', noms)).toBe(true)
    expect(titleNames('Ménage · T23', 'T2', ['T2'])).toBe(false)
    expect(titleNames('Ménage', '', noms)).toBe(false)
  })
  it("l'identifiant enregistré passe avant le titre", () => {
    expect(eventIsFor({ title: 'Plombier', logement_id: 'a' }, A, noms)).toBe(true)
    expect(eventIsFor({ title: 'Plombier Studio', logement_id: 'b' }, A, noms)).toBe(false)
    expect(eventIsFor({ title: 'Plombier' }, A, noms)).toBe(false)
  })
  it('retrouve le logement cité, sinon rien', () => {
    expect(logementOfText('ménage studio 2 demain', [A, B])).toBe(B)
    expect(logementOfText('RDV plombier', [A, B])).toBeNull()
    expect(logementOfText('Studio et Studio 2', [A, B])).toBeNull()
  })
})

describe('importAlreadyEntered', () => {
  const noms = ['Studio', 'Studio 2']
  const entered = [{ date: '2027-01-05', logement: 'Studio' }]
  it('deux arrivées le même jour dans deux logements restent deux', () => {
    expect(importAlreadyEntered({ date: '2027-01-05', logement: 'Studio 2' }, entered, noms)).toBe(false)
    expect(importAlreadyEntered({ date: '2027-01-05', logement: 'studio' }, entered, noms)).toBe(true)
    expect(importAlreadyEntered({ date: '2027-01-06', logement: 'Studio' }, entered, noms)).toBe(false)
  })
  it('logement inconnu : la date suffit', () => {
    expect(importAlreadyEntered({ date: '2027-01-05', logement: null }, entered, noms)).toBe(true)
    expect(importAlreadyEntered({ date: '2027-01-05', logement: 'Studio 2' }, [{ date: '2027-01-05', logement: null }], noms)).toBe(true)
  })
})

describe('voyageursInScope', () => {
  const list = [
    { id: 1, sejours: [{ logement: 'Studio' }, { logement: 'Studio 2' }] },
    { id: 2, sejours: [{ logement: 'Studio 2' }] },
    { id: 3, sejours: [] },
  ]
  it('garde ceux du logement avec tout leur historique, et les voyageurs sans séjour', () => {
    const r = voyageursInScope(A, list)
    expect(r.map(v => v.id)).toEqual([1, 3])
    expect(r[0].sejours).toHaveLength(2)
    expect(voyageursInScope(null, list)).toBe(list)
  })
})
