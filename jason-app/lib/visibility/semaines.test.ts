import { describe, it, expect } from 'vitest'
import { semainesCompletes, parseDuree, periodeEnClair, debutJourParis, finJourParis } from './semaines'

describe('semainesCompletes', () => {
  it('ne montre une semaine que quand Google la connaît (mardi)', () => {
    expect(semainesCompletes('semaine', '2026-12-21')).toMatchObject({ start: '2026-12-07', end: '2026-12-13' }) // lundi
    expect(semainesCompletes('semaine', '2026-12-22')).toMatchObject({ start: '2026-12-14', end: '2026-12-20', prevStart: '2026-12-07', prevEnd: '2026-12-13' })
    expect(semainesCompletes('semaine', '2026-12-28').end).toBe('2026-12-20')
  })
  it('4 semaines pleines, comparées aux 4 d’avant', () => {
    expect(semainesCompletes('mois', '2026-12-27')).toMatchObject({ days: 28, start: '2026-11-23', end: '2026-12-20', prevStart: '2026-10-26', prevEnd: '2026-11-22' })
  })
  it('anciennes adresses', () => {
    expect(['7j', '28j', '90j', 'tout', undefined].map(parseDuree)).toEqual(['semaine', 'mois', 'mois', 'mois', 'semaine'])
  })
  it('texte et heure de Paris, été comme hiver', () => {
    expect(periodeEnClair({ start: '2026-12-14', end: '2026-12-20' })).toBe('du 14 au 20 décembre')
    expect(periodeEnClair({ start: '2026-11-23', end: '2026-12-20' })).toBe('du 23 novembre au 20 décembre')
    expect(debutJourParis('2026-12-14')).toBe('2026-12-14T00:00:00+01:00')
    expect(finJourParis('2026-07-14')).toBe('2026-07-14T23:59:59+02:00')
  })
})
