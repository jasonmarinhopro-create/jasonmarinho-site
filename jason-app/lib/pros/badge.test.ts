import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { badgeHtml, badgeImage, badgeMailto, badgeMetier, badgePng, badgeTexte, isFicheUrl } from './badge'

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
    expect(html).toContain('alt="Jean Dupont sur Guidhôte"')
    // Pas de mots-clés dans le texte du lien (règles de Google sur les badges)
    expect(html).not.toMatch(/airbnb|photographe et|annuaire Guid/i)
    expect(html).not.toContain('nofollow')
  })

  it('accorde « référencée » pour une équipe de ménage, dans l’image', () => {
    expect(readFileSync('../badge/menage.svg', 'utf8')).toContain('aria-label="Référencée sur Guidhôte"')
    expect(readFileSync('../badge/photographe.svg', 'utf8')).toContain('aria-label="Référencé sur Guidhôte"')
  })

  it('a une image PNG à télécharger pour chaque version', () => {
    for (const m of ['photographe', 'menage', 'depannage'] as const)
      for (const v of ['clair', 'sombre', 'mini'] as const) expect(existsSync(`public${badgePng(m, v)}`)).toBe(true)
  })

  it('prépare l’e-mail pour la personne qui gère le site', () => {
    const html = badgeHtml('photographe', FICHE, 'Jean Dupont')
    const lien = badgeMailto(html)
    expect(lien.startsWith('mailto:?subject=')).toBe(true)
    expect(decodeURIComponent(lien)).toContain(html)
  })

  it('échappe le nom du pro', () => {
    const html = badgeHtml('depannage', 'https://guidhote.fr/annuaires/depannage/a-b', 'A "B" <C>')
    expect(html).toContain('alt="A &quot;B&quot; &lt;C&gt; sur')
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

  it('garde un texte par défaut sans nom', () => {
    expect(badgeHtml('photographe', FICHE, '  ')).toContain('alt="Ma fiche sur Guidhôte"')
  })
})
