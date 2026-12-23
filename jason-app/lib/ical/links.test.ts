import { describe, it, expect } from 'vitest'
import { feedsToUnplug, icalColumnOf, icalUrlError, linkOwner } from './links'

describe('icalUrlError', () => {
  it('accepte les liens des plateformes', () => {
    expect(icalUrlError(' https://www.airbnb.fr/calendar/ical/1.ics?s=x ')).toBeNull()
    expect(icalUrlError('webcal://ical.booking.com/v1/export?t=x')).toBeNull()
  })
  it('refuse le reste, dont les adresses internes', () => {
    for (const u of ['airbnb.fr/1.ics', 'ftp://a.fr/x', 'http://localhost/x', 'http://127.0.0.1/x', 'http://169.254.169.254/latest', 'http://[::1]/x', 'http://2130706433/', 'https://db.internal/x']) {
      expect(icalUrlError(u), u).toBeTruthy()
    }
  })
})

describe('icalColumnOf', () => {
  it("range le lien d'après son adresse", () => {
    expect(icalColumnOf('https://www.airbnb.fr/calendar/ical/1.ics')).toBe('ical_airbnb')
    expect(icalColumnOf('webcal://ical.booking.com/v1/export?t=x')).toBe('ical_booking')
    expect(icalColumnOf('https://www.abritel.fr/icalendar/1.ics')).toBe('ical_vrbo')
    expect(icalColumnOf('https://api.driing.co/1.ics')).toBe('ical_autre')
  })
})

describe('linkOwner et feedsToUnplug', () => {
  const l = [{ id: 'a', nom: 'A', ical_airbnb: 'https://airbnb.fr/1.ics' }, { id: 'b', nom: 'B', ical_booking: 'https://booking.com/2' }]
  it('trouve le logement qui a déjà le lien', () => {
    expect(linkOwner('webcal://airbnb.fr/1.ics', l, 'b')?.id).toBe('a')
    expect(linkOwner('https://airbnb.fr/1.ics', l, 'a')).toBeNull()
  })
  it('débranche seulement un lien retiré qui ne sert plus nulle part', () => {
    const feeds = [{ id: '1', url: 'https://airbnb.fr/1.ics' }, { id: '2', url: 'https://booking.com/2' }, { id: '3', url: 'https://orphelin.fr' }]
    expect(feedsToUnplug(feeds, ['https://airbnb.fr/1.ics', null], [l[1]]).map(f => f.id)).toEqual(['1'])
    expect(feedsToUnplug(feeds, ['https://airbnb.fr/1.ics'], l)).toEqual([])
    expect(feedsToUnplug(feeds, [], [])).toEqual([])
  })
})
