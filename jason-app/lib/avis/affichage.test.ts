import { describe, it, expect } from 'vitest'
import { brouillonReponse, textePartage, titreAvis } from './affichage'

describe('avis : textes de la page', () => {
  it('propose un début de réponse selon la note', () => {
    expect(brouillonReponse('Camille R.', 5)).toMatch(/^Merci Camille, ça me fait très plaisir/)
    expect(brouillonReponse('Paul F.', 2)).toMatch(/^Merci Paul pour ce retour/)
    expect(brouillonReponse('Un hôte', 5)).toMatch(/^Merci, ça/)
  })
  it('prépare le partage avec ou sans commentaire', () => {
    expect(textePartage({ note: 5, commentaire: ' Impeccable. ', auteur: 'Camille R.' }, 'https://x.fr/f')).toBe('« Impeccable. »\nCamille R., 5 sur 5. Avis vérifié : mission obtenue via guidhote.fr.\nMa fiche : https://x.fr/f#avis')
    expect(textePartage({ note: 4, commentaire: null, auteur: 'Un hôte' }, 'u')).toContain("Un hôte m'a donné 4 sur 5.")
  })
  it('ne parle de recommandation qu\'à partir de 4', () => {
    expect(titreAvis(4)).toContain('recommandent')
    expect(titreAvis(3.9)).not.toContain('recommandent')
  })
})
