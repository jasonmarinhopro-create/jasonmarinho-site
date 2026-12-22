import { describe, expect, it } from 'vitest'
import { emailSimple } from './pure'

describe('emailSimple', () => {
  it('reconnaît un e-mail écrit à la main', () => {
    expect(emailSimple('<div style="color:#222">Bonjour,<br><a href="https://x.fr">lien</a></div>')).toBe(true)
  })
  it('garde la feuille blanche pour un e-mail mis en page', () => {
    for (const h of ['<table><tr><td>x</td></tr></table>', '<div style="background-color:#fff">x</div>', '<td bgcolor="#ffffff">x</td>', '<style>p{color:red}</style>']) expect(emailSimple(h)).toBe(false)
  })
})
