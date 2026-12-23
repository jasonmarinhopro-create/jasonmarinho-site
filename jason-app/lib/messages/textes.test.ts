import { describe, expect, it } from 'vitest'
import { champDe, lireHeure } from './champs'
import { IDEES, INFOS, QUANDS, TEXTES, estPerso, lireQuand, nettoyer, quandDe } from './textes'

describe('textes', () => {
  it('nettoie emojis et tirets longs', () => {
    expect(nettoyer('Bonjour 👋,\r\n🔑 Clé — boîte  \n❤️ Merci 👨‍👩‍👧 !')).toBe('Bonjour ,\nClé, boîte\nMerci !'.replace('Bonjour ,', 'Bonjour ,'))
    expect(nettoyer('1. Code 24 # *')).toBe('1. Code 24 # *')
  })
  it('jour d’envoi : aller-retour', () => {
    for (const q of QUANDS) expect(quandDe(lireQuand(q.v))).toBe(q.v)
    expect(lireQuand('depart:99')).toEqual({ ancrage: null, decalage: null })
    for (const i of IDEES) expect(QUANDS.some(q => q.v === i.quand)).toBe(true)
  })
  it('clé d’un message ajouté', () => {
    expect(estPerso('perso-1b4e28ba-2fa1-41d2-883f-0016d3cca427')).toBe(true)
    expect(estPerso('perso-x')).toBe(false)
  })
  it('chaque info des textes a un nom clair', () => {
    const connus = new Set([...INFOS.map(i => i.tag), '[Où laisser un avis]'])
    for (const t of [...Object.values(TEXTES).flatMap(x => [x.fr, x.en]), ...IDEES.map(i => i.texte)]) for (const tag of t.match(/\[[^\]]+\]/g) ?? []) expect(connus.has(tag), tag).toBe(true)
  })
})
describe('champs du logement', () => {
  it('reconnaît ce qui se garde, pas le reste', () => {
    expect([champDe('[Mot de passe]'), champDe('[4-digit code]'), champDe("[Heure d'arrivée]"), champDe('[Comment on entre]'), champDe('[Prénom]'), champDe('[Objet oublié]')])
      .toEqual(['wifi_mdp', 'code_acces', 'heure_arrivee', 'acces_instructions', null, null])
  })
  it('lit une heure', () => expect([lireHeure('16h'), lireHeure('9 h 30'), lireHeure('16:00'), lireHeure('après 16h'), lireHeure('25h')]).toEqual(['16:00', '09:30', '16:00', null, null]))
})
