import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { signatureHtml, signatureTexte } from './signature'
import { corpsEmail } from './pure'

describe('signature', () => {
  it('suit l\'adresse choisie', () => {
    expect(signatureTexte('guidhote', 'contact@guidhote.fr')).toBe('Jason Marinho\nFondateur de Guidhôte\ncontact@guidhote.fr\nhttps://guidhote.fr')
    expect(signatureHtml('contact_jm', 'jason@jasonmarinho.com')).toContain('href="tel:+33630212592"')
    expect(signatureHtml('guidhote', 'contact@guidhote.fr')).not.toContain('tel:')
  })
})

describe('corps de l\'e-mail envoyé', () => {
  it('message, puis signature, puis message précédent, texte échappé', () => {
    const c = corpsEmail({ message: 'Bonjour <b>', signature: { texte: 'SIG', html: '<table>SIG</table>' }, quote: 'Le 3 mai, Paul a écrit :\n> Oui\n> <i>non</i>' })
    expect(c.text).toBe('Bonjour <b>\n\n-- \nSIG\n\nLe 3 mai, Paul a écrit :\n> Oui\n> <i>non</i>')
    expect(c.html.indexOf('Bonjour &lt;b&gt;')).toBeLessThan(c.html.indexOf('<table>SIG'))
    expect(c.html.indexOf('<table>SIG')).toBeLessThan(c.html.indexOf('gmail_quote'))
    expect(c.html).toContain('Oui<br>&lt;i&gt;non&lt;/i&gt;</blockquote>')
  })
  it('sans signature ni citation : le message seul', () => {
    expect(corpsEmail({ message: 'Oui ', signature: null, quote: null }).text).toBe('Oui')
  })
})

describe('liseré des champs', () => {
  it('jamais d\'anneau vert autour d\'un champ de saisie (Jason, 22/12/2026)', () => {
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8')
    expect(css).toContain(':where(input:not([type="checkbox"], [type="radio"], [type="range"]), textarea):focus-visible { box-shadow: none; }')
    for (const bloc of ['.input-field:focus', '.form-input-wrap:focus-within', '.filter-search-wrap:focus-within', '.amount-box:focus-within']) {
      const i = css.indexOf(`\n${bloc} {`)
      expect(i, bloc).toBeGreaterThan(0)
      expect(css.slice(i, css.indexOf('}', i)), bloc).not.toContain('box-shadow')
    }
  })
})
