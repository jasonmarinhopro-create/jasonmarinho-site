import { describe, expect, it } from 'vitest'
import { composer, entree, textesDe, type MessageSources } from './compose'
import { MOMENTS } from './sequence'

const src: MessageSources = {
  templates: [
    { id: 'a', title: 'Check-in Boîte à clés', content: 'Bonjour 👋,\nCode [Code à 4 chiffres], dès [Heure]. [Téléphone]', corps_en: 'Hi [First name], code [4-digit code]' },
    { id: 'b', title: 'Check-in Accueil physique', content: 'Bonjour, je vous attends.', corps_en: null },
  ],
  customizations: [], settings: [], hostFullName: 'Jean Dupont',
}
const stay = { prenom: 'Léa', logementNom: 'Studio', dateArrivee: '2026-12-26', dateDepart: '2027-01-01', platform: 'direct' as const }
const lg = { nom: 'Studio', adresse: '12 quai du Port, Sète', code_acces: '4825', heure_arrivee: '16:00', heure_depart: '10:30', wifi_nom: 'Port', wifi_mdp: 'mer34', infos_pratiques: { acces_instructions: 'La clé est chez Mme Petit.' } }

describe('composer', () => {
  it('remplit les 5 messages sans rien laisser à compléter quand la fiche est complète', () => {
    for (const m of MOMENTS) for (const l of ['fr', 'en'] as const) {
      const r = composer(src, m.key, stay, lg, l)!
      expect(r.trous, `${m.key} ${l}`).toEqual([])
      expect(r.texte).not.toMatch(/[—[\]\p{Extended_Pictographic}]/u)
    }
    expect(composer(src, 'avant-arrivee', stay, lg, 'fr')!.texte).toContain('samedi 26 décembre, à partir de 16 h.')
    expect(composer(src, 'veille-depart', stay, lg, 'fr')!.texte).toContain('demain avant 10 h 30')
    expect(composer(src, 'veille-arrivee', stay, lg, 'fr')!.texte).toContain("La clé est chez Mme Petit.\nCode d'accès : 4825")
  })
  it('signale ce que la fiche ne sait pas', () => {
    expect(composer(src, 'veille-arrivee', stay, null, 'fr')!.trous).toEqual(['[Adresse]', "[Heure d'arrivée]", '[Comment on entre]', '[Nom réseau]', '[Mot de passe]'])
  })
  it('garde le texte des hôtes qui avaient choisi ou réécrit un modèle', () => {
    const choisi = { ...src, settings: [{ moment: 'veille-arrivee', enabled: true, template_id: 'a' }] }
    expect(composer(choisi, 'veille-arrivee', stay, lg, 'fr')!.texte).toBe('Bonjour Léa,\nCode 4825, dès 16 h. [Téléphone]')
    const reecrit = { ...src, customizations: [{ template_id: 'a', content: 'Salut, à demain', content_en: null }] }
    const m = composer(reecrit, 'veille-arrivee', stay, null, 'en')!
    expect(m.texte).toBe('Salut Léa, à demain')
    expect(m.langues).toEqual(['fr'])
  })
  it('un texte enregistré dans « Mes textes » passe avant tout, langue par langue', () => {
    const ligne = { cle: 'veille-arrivee', titre: null, contenu: 'Mon texte', contenu_en: null, contenu_pt: 'Olá', note: null, ancrage: null, decalage: null, actif: true }
    const t = textesDe({ ...src, textes: [ligne], settings: [{ moment: 'veille-arrivee', enabled: true, template_id: 'b' }] }, 'veille-arrivee', 'airbnb')!
    expect(t).toEqual({ fr: 'Mon texte', en: null, pt: 'Olá' })
  })
  it('compose un message ajouté, et rien pour une clé inconnue', () => {
    const cle = 'perso-1b4e28ba-2fa1-41d2-883f-0016d3cca427'
    const ligne = { cle, titre: 'Panier', contenu: 'Bonjour [Prénom], fin le [Jour de départ]', contenu_en: null, contenu_pt: null, note: null, ancrage: null, decalage: null, actif: true }
    expect(composer({ ...src, textes: [ligne] }, cle, stay, lg, 'fr')!.texte).toBe('Bonjour Léa, fin le vendredi 1er janvier')
    expect(composer(src, cle, stay, lg, 'fr')).toBeNull()
  })
  it('nomme la plateforme pour l’avis', () => {
    expect(composer(src, 'avis', { ...stay, platform: 'airbnb' }, lg, 'fr')!.texte).toContain('pensé sur Airbnb.')
    expect(composer(src, 'avis', stay, lg, 'en')!.texte).toContain('thought by replying to this message.')
  })
})
describe('entree', () => {
  it('n’écrit pas le code deux fois', () => {
    expect(entree({ nom: 'x', code_acces: '4825', infos_pratiques: { acces_instructions: 'Tapez 4825 puis #' } }, 'fr')).toBe('Tapez 4825 puis #')
    expect(entree({ nom: 'x', code_acces: '4825' }, 'en')).toBe('Access code: 4825')
    expect(entree({ nom: 'x' }, 'fr')).toBeNull()
  })
})
