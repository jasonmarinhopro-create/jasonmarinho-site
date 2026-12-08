import { describe, it, expect } from 'vitest'
import { buildAutoFillMap, applyAutoFill, extractVariables, momentFillExtras, withGreetingName } from './auto-fill'

describe('auto-fill', () => {
  const logement = { nom: 'Studio Thabor', adresse: '12 rue de Paris, Rennes 35000', code_acces: '4521', wifi_nom: 'Thabor', wifi_mdp: 'bienvenue35' }
  it('remplit logement, accès et voyageur', () => {
    const map = buildAutoFillMap(logement, { locataire_prenom: 'Camille', date_arrivee: '2026-12-10', date_depart: '2026-12-13' }, 'Jason Marinho')
    const { filled, remaining } = applyAutoFill('Bonjour [Prénom], code [Code], Wi-Fi [Mot de passe], [Autre]', map)
    expect(filled).toBe('Bonjour Camille, code 4521, Wi-Fi bienvenue35, [Autre]')
    expect(remaining).toEqual(['[Autre]'])
    expect(map['[x nuits]']).toBe('3 nuits')
  })
  it('laisse le prénom à compléter quand il est inconnu', () => {
    const { remaining } = applyAutoFill('Bonjour [Prénom]', buildAutoFillMap(logement, { locataire_prenom: null, date_arrivee: '2026-12-10', date_depart: null }, null))
    expect(remaining).toEqual(['[Prénom]'])
  })
  it('liste chaque variable une fois', () => {
    expect(extractVariables('[A] [B] [A]')).toEqual(['[A]', '[B]'])
  })
  it('salue par le prénom et choisit l’heure selon le moment', () => {
    expect(withGreetingName('Bonjour,\n\nMerci')).toBe('Bonjour [Prénom],\n\nMerci')
    expect(withGreetingName('Bonjour Camille,')).toBe('Bonjour Camille,')
    const l = { nom: 'X', heure_arrivee: '16h', heure_depart: '11h' }
    expect(momentFillExtras(l, 'arrivee', null)['[heure]']).toBe('16h')
    expect(momentFillExtras(l, 'depart', 'Airbnb')).toMatchObject({ '[heure]': '11h', '[plateforme]': 'Airbnb' })
  })
})
