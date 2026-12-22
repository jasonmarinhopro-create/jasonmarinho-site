import { describe, it, expect } from 'vitest'
import { completudeDeFiche, viewsWindow, agendaPos, heureFr } from './accueil'
import { completude } from './completude'

describe('completudeDeFiche', () => {
  it('fiche vide : presque rien de fait', () => {
    expect(completude(completudeDeFiche('menage', {}), 'menage').pct).toBe(0)
  })
  it('reprend les champs propres à chaque métier', () => {
    expect(completudeDeFiche('photographe', { tarif_min: 90 }).prixMin).toBe(90)
    expect(completudeDeFiche('menage', { tarif_forfait_min: 40, prestations: ['a', 'b'] })).toMatchObject({ prixMin: 40, prestations: 2 })
    expect(completudeDeFiche('depannage', { tarif_heure: 35, disponibilites: ['soir'] })).toMatchObject({ prixMin: 35, capacite: true })
  })
})

describe('viewsWindow', () => {
  it('compare les 7 derniers jours aux 7 précédents', () => {
    const daily = Array.from({ length: 30 }, (_, i) => ({ day: String(i), views: i >= 23 ? 2 : i >= 16 ? 1 : 9 }))
    expect(viewsWindow(daily)).toMatchObject({ last7: 14, prev7: 7 })
  })
})

describe('agenda', () => {
  it('place un ménage entre 8 h et 20 h', () => {
    expect(agendaPos('11:00', '14:00')).toEqual({ top: 25, height: 25 })
    expect(agendaPos('06:00', '07:00').top).toBe(0)
  })
  it('écrit l’heure en français', () => {
    expect(heureFr('09:00')).toBe('9 h')
    expect(heureFr('16:30')).toBe('16 h 30')
  })
})
