import { expect, it } from 'vitest'
import { partenaireDe } from './partenaires'

it('reconnaît un partenaire à son domaine, sous-domaine compris', () => {
  expect(partenaireDe('Lea@indy.fr')).toBe('Indy')
  expect(partenaireDe('x@mail.affilae.com')).toBe('Affilae')
  expect(partenaireDe('x@findy.fr')).toBeNull()
  expect(partenaireDe('contact@blog-lcd.fr', [{ nom: 'Blog LCD', domaine: 'https://www.blog-lcd.fr/' }])).toBe('Blog LCD')
  expect(partenaireDe('x@gmail.com', [{ nom: 'Vide', domaine: '' }])).toBeNull()
})
