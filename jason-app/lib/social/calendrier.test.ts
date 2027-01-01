import { describe, it, expect } from 'vitest'
import { CRENEAUX, creneauxAttendus, creneauxManquants, texteManquant } from './calendrier'
import { POST_DAYS, PUBLISH_HOUR_UTC, STORY_HOUR_UTC, THREADS_DAYS, THREADS_HOUR_UTC, THREADS_MINUTE, LINKEDIN_DAYS, LINKEDIN_HOUR_UTC } from '../../../scripts/social/spec.mjs'

const post = (scheduled_at: string, ...platforms: string[]) => ({ status: 'scheduled', scheduled_at, platforms, targets: [] })

it('mêmes créneaux que les scripts de publication', () => {
  const c = (type: string) => { const x = CRENEAUX.find(k => k.type === type)!; return [x.jours, x.heure, x.minute] }
  expect(c('post')).toEqual([POST_DAYS, PUBLISH_HOUR_UTC, 0])
  expect(c('threads')).toEqual([THREADS_DAYS, THREADS_HOUR_UTC, THREADS_MINUTE])
  expect(c('linkedin')).toEqual([LINKEDIN_DAYS, LINKEDIN_HOUR_UTC, 0])
  expect(c('story').slice(1)).toEqual([STORY_HOUR_UTC, 0])
})

describe('créneaux manqués', () => {
  const lundi = post('2027-01-04T07:30:00Z', 'threads')
  const vendredi = [post('2027-01-01T07:30:00Z', 'threads'), post('2027-01-01T17:00:00Z', 'facebook', 'instagram')]
  it('nuit du vendredi au samedi : rien le samedi, dimanche pas encore déposé, calendrier respecté', () => {
    expect(creneauxManquants([...vendredi, lundi], new Date('2027-01-01T23:20:00Z'))).toEqual([])
  })
  it('samedi après-midi sans le post du dimanche : signalé, avec le jour et l’heure de Paris', () => {
    const now = new Date('2027-01-02T14:00:00Z')
    const m = creneauxManquants([...vendredi, lundi], now)
    expect(m.map(x => texteManquant(x, now))).toEqual(['Il manque le post Facebook et Instagram prévu dimanche 3 à 18 h'])
    expect(creneauxManquants([...vendredi, lundi, post('2027-01-03T17:00:00Z', 'facebook')], now)).toEqual([])
  })
  it('un créneau passé sans rien reste signalé pendant 24 h', () => {
    const now = new Date('2027-01-03T20:00:00Z')
    const m = creneauxManquants([lundi, post('2027-01-04T17:00:00Z', 'instagram')], now)
    expect(m.map(x => texteManquant(x, now))).toEqual(['Il manque le post Facebook et Instagram qui devait partir dimanche 3 à 18 h'])
  })
  it('une story de demande ne remplace pas la story du mardi', () => {
    const now = new Date('2027-01-04T14:00:00Z')
    const posts = [lundi, post('2027-01-04T17:00:00Z', 'facebook'), post('2027-01-03T17:00:00Z', 'facebook'), post('2027-01-05T07:30:00Z', 'threads'), post('2027-01-05T08:00:00Z', 'linkedin'), post('2027-01-05T15:00:00Z', 'instagram_story')]
    expect(creneauxManquants(posts, now).map(x => texteManquant(x, now))).toEqual(['Il manque la story prévue mardi 5 à 12 h'])
  })
  it('rien n’est attendu avant l’heure limite de dépôt', () => {
    expect(creneauxAttendus(new Date('2027-01-02T12:59:00Z')).some(c => c.quand.getUTCDay() === 0)).toBe(false)
  })
})
