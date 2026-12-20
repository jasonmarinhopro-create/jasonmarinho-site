import { describe, it, expect } from 'vitest'
import { badgeHtml, badgeImage, badgeMetier, badgeTexte, isFicheUrl } from './badge'

const FICHE = 'https://guidhote.fr/annuaires/photographes/jean-dupont-lyon'

describe('badge du site des pros', () => {
  it('reconnaît le métier affiché par Ma fiche', () => {
    expect(badgeMetier('photographe')).toBe('photographe')
    expect(badgeMetier('ménage')).toBe('menage')
    expect(badgeMetier('dépannage')).toBe('depannage')
    expect(badgeMetier('autre')).toBeNull()
  })

  it('n’accepte que les fiches publiques de guidhote.fr', () => {
    expect(isFicheUrl(FICHE)).toBe(true)
    expect(isFicheUrl('https://guidhote.fr/annuaires/menage/eclat-paris')).toBe(true)
    expect(isFicheUrl('http://guidhote.fr/annuaires/photographes/x')).toBe(false)
    expect(isFicheUrl('https://evil.com/annuaires/photographes/x')).toBe(false)
    expect(isFicheUrl('https://guidhote.fr/annuaires/photographes/x?y=1"')).toBe(false)
    expect(isFicheUrl('pas une adresse')).toBe(false)
  })

  it('produit un lien vers la fiche avec l’image du métier', () => {
    const html = badgeHtml('photographe', FICHE, 'Jean Dupont')
    expect(html).toContain(`href="${FICHE}"`)
    expect(html).toContain('src="https://guidhote.fr/badge/photographe.svg"')
    expect(html).toContain('width="140" height="44"')
    expect(html).toContain("title=\"Jean Dupont sur l'annuaire Guidhôte\"")
    expect(html).not.toContain('nofollow')
  })

  it('accorde « référencée » pour une équipe de ménage', () => {
    expect(badgeHtml('menage', 'https://guidhote.fr/annuaires/menage/eclat-paris', 'Éclat')).toContain('Équipe de ménage Airbnb référencée')
  })

  it('échappe le nom du pro', () => {
    const html = badgeHtml('depannage', 'https://guidhote.fr/annuaires/depannage/a-b', 'A "B" <C>')
    expect(html).toContain('title="A &quot;B&quot; &lt;C&gt; sur')
    expect(html).not.toContain('<C>')
  })

  it('refuse une adresse qui n’est pas une fiche', () => {
    expect(() => badgeHtml('photographe', 'https://evil.com', 'X')).toThrow()
    expect(() => badgeTexte('https://evil.com')).toThrow()
  })

  it('donne une version texte avec l’adresse de la fiche', () => {
    expect(badgeTexte(FICHE)).toBe(`Retrouve-moi sur l'annuaire Guidhôte : ${FICHE}`)
  })

  it('propose une version sombre et une mini, à leur taille', () => {
    expect(badgeImage('menage', 'sombre')).toBe('https://guidhote.fr/badge/menage-sombre.svg')
    const mini = badgeHtml('photographe', FICHE, 'Jean', 'mini')
    expect(mini).toContain('src="https://guidhote.fr/badge/photographe-mini.svg"')
    expect(mini).toContain('width="132" height="28"')
    expect(badgeHtml('depannage', 'https://guidhote.fr/annuaires/depannage/a-b', 'A', 'sombre')).toContain('width="140" height="44"')
  })

  it('garde un titre par défaut sans nom', () => {
    expect(badgeHtml('photographe', FICHE, '  ')).toContain("title=\"Ma fiche sur l'annuaire Guidhôte\"")
  })
})
