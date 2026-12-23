import { describe, it, expect } from 'vitest'
import { messagesToSend, groupByDay, enabledMoments, stayKey, stayStatus, defaultTitleFor, type StayForMessages } from './sequence'

const stay = (arr: string, dep: string, extra: Partial<StayForMessages> = {}): StayForMessages => ({
  key: stayKey('Studio Thabor', arr), prenom: 'Camille', logementNom: 'Studio Thabor',
  dateArrivee: arr, dateDepart: dep, platform: 'airbnb', ...extra,
})
const ALL = enabledMoments([])
const today = '2026-12-08'

describe('messagesToSend', () => {
  it('propose les 5 moments dans la fenêtre', () => {
    const items = messagesToSend([stay('2026-12-10', '2026-12-13')], ALL, new Set(), today, 7)
    expect(items.map(i => [i.moment, i.date])).toEqual([
      ['avant-arrivee', '2026-12-07'],
      ['veille-arrivee', '2026-12-09'],
      ['arrivee', '2026-12-10'],
      ['veille-depart', '2026-12-12'],
      ['avis', '2026-12-14'],
    ])
  })
  it('ne propose plus les messages avant l’arrivée une fois le voyageur arrivé', () => {
    const items = messagesToSend([stay('2026-12-07', '2026-12-12')], ALL, new Set(), today)
    expect(items.map(i => i.moment)).toEqual(['arrivee', 'veille-depart', 'avis'])
  })
  it('saute les consignes de départ pour une seule nuit', () => {
    const items = messagesToSend([stay('2026-12-09', '2026-12-10')], ALL, new Set(), today)
    expect(items.map(i => i.moment)).toEqual(['veille-arrivee', 'arrivee', 'avis'])
  })
  it('retire les messages envoyés et les moments coupés', () => {
    const s = stay('2026-12-10', '2026-12-13')
    const items = messagesToSend([s], enabledMoments([{ moment: 'arrivee', enabled: false, template_id: null }]), new Set([`${s.key}|veille-arrivee`]), today)
    expect(items.map(i => i.moment)).toEqual(['avant-arrivee', 'veille-depart', 'avis'])
  })
  it('garde une demande d’avis en retard de 2 jours, pas plus', () => {
    expect(messagesToSend([stay('2026-12-01', '2026-12-05')], ALL, new Set(), today).map(i => i.moment)).toEqual(['avis'])
    expect(messagesToSend([stay('2026-12-01', '2026-12-04')], ALL, new Set(), today)).toEqual([])
  })
})

describe('messages ajoutés', () => {
  const s = stay('2026-12-10', '2026-12-13'), ids = (x: StayForMessages, from: 'arrivee' | 'depart', offset: number) => messagesToSend([x], [], new Set(), today, 7, 2, [{ key: 'perso-a', from, offset }]).map(i => i.date)
  it('arrivent le jour choisi', () => {
    expect(ids(s, 'arrivee', 1)).toEqual(['2026-12-11'])
    expect(ids(stay('2026-11-28', '2026-12-02'), 'depart', 7)).toEqual(['2026-12-09'])
  })
  it('pas de « lendemain de l’arrivée » pour une seule nuit', () => expect(ids(stay('2026-12-10', '2026-12-11'), 'arrivee', 1)).toEqual([]))
})

describe('groupByDay', () => {
  it('range les retards dans aujourd’hui', () => {
    const items = messagesToSend([stay('2026-12-10', '2026-12-13')], ALL, new Set(), today, 2)
    expect(groupByDay(items, today).map(g => [g.date, g.items.length])).toEqual([['2026-12-08', 1], ['2026-12-09', 1], ['2026-12-10', 1]])
  })
})

describe('divers', () => {
  it('clé stable quel que soit l’espacement ou la casse', () => {
    expect(stayKey(' Studio  Thabor ', '2026-12-10')).toBe(stayKey('studio thabor', '2026-12-10'))
  })
  it('modèle de la demande d’avis selon la plateforme', () => {
    expect(defaultTitleFor('avis', 'booking')).toBe('Demande d\'avis Booking')
    expect(defaultTitleFor('avis', 'vrbo')).toBe('Demande d\'avis J+1')
    expect(defaultTitleFor('arrivee', 'direct')).toBe('Bienvenue Court')
  })
  it('statut du séjour', () => {
    expect(stayStatus(stay('2026-12-09', '2026-12-12'), today)).toBe('arrive demain')
    expect(stayStatus(stay('2026-12-05', '2026-12-08'), today)).toBe('part aujourd’hui')
    expect(stayStatus(stay('2026-12-03', '2026-12-07'), today)).toBe('départ hier')
  })
})
