import { describe, expect, it } from 'vitest'
import { composer, modelePour, type MessageSources } from './compose'

const src: MessageSources = {
  templates: [
    { id: 'a', title: 'Check-in Boîte à clés', content: 'Bonjour,\nAdresse : [Adresse complète], code [Code à 4 chiffres], dès [Heure]. [Téléphone]', corps_en: 'Hi [First name], code [4-digit code]' },
    { id: 'b', title: 'Check-in Accueil physique', content: 'Bonjour, je vous attends.', corps_en: null },
  ],
  customizations: [], settings: [], hostFullName: 'Jean Dupont',
}
const stay = { prenom: 'Léa', logementNom: 'Studio', dateArrivee: '2026-12-26', dateDepart: '2026-12-30', platform: 'direct' as const }
const lg = { nom: 'Studio', adresse: '12 quai du Port, Sète', code_acces: '4825', heure_arrivee: '16:00' }

describe('composer', () => {
  it('remplit ce que l’app connaît et signale le reste', () => {
    const m = composer(src, 'veille-arrivee', stay, lg, 'fr')!
    expect(m.texte).toBe('Bonjour Léa,\nAdresse : 12 quai du Port, Sète, code 4825, dès 16:00. [Téléphone]')
    expect(m.trous).toEqual(['[Téléphone]'])
    expect(m.anglais).toBe(true)
    expect(composer(src, 'veille-arrivee', stay, lg, 'en')!.texte).toBe('Hi Léa, code 4825')
  })
  it('respecte le modèle choisi et la version de l’hôte', () => {
    const s = { ...src, settings: [{ moment: 'veille-arrivee', enabled: true, template_id: 'b' }], customizations: [{ template_id: 'b', content: 'Salut, à demain', content_en: null }] }
    expect(modelePour(s, 'veille-arrivee', 'airbnb')?.id).toBe('b')
    const m = composer(s, 'veille-arrivee', stay, null, 'en')!
    expect(m.texte).toBe('Salut Léa, à demain')
    expect(m.anglais).toBe(false)
  })
  it('ne propose rien sans modèle', () => expect(composer(src, 'avis', stay, lg, 'fr')).toBeNull())
})
