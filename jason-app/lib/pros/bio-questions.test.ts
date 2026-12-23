import { describe, it, expect } from 'vitest'
import { phrasesBio, questionsBio } from './bio-questions'
import { bioReperes } from './bio-aide'
import { BIO_MIN } from './completude'
import type { ProMetier } from './fiche-vitrine'

const TITRES: Record<ProMetier, string> = { photographe: 'Photographe', menage: 'Équipe de ménage', depannage: 'Dépannage et maintenance' }
const METIERS = Object.keys(TITRES) as ProMetier[]

describe('présentation en quatre questions', () => {
  it('quatre questions par métier, clés uniques', () => {
    for (const m of METIERS) {
      const q = questionsBio(m)
      expect(q).toHaveLength(4)
      expect(new Set(q.map(x => x.id)).size).toBe(4)
    }
  })

  it('chaque réponse change le texte, qui reste propre et assez long', () => {
    for (const metier of METIERS) {
      const qs = questionsBio(metier)
      for (const q of qs) {
        const vus = new Set<string>()
        for (const o of q.options) {
          const reponses = { ...Object.fromEntries(qs.map(x => [x.id, x.options[0].k])), [q.id]: o.k }
          const t = phrasesBio({ metier, titre: TITRES[metier], ville: 'Lyon', reponses }).join(' ')
          vus.add(t)
          expect(t.length).toBeGreaterThanOrEqual(BIO_MIN)
          expect(t.length).toBeLessThanOrEqual(600)
          expect(t).not.toMatch(/undefined|—| {2}/)
        }
        expect(vus.size).toBe(q.options.length)
      }
    }
  })

  it('avec toutes les réponses, les quatre repères sont trouvés', () => {
    const cas: Array<[ProMetier, Record<string, string>]> = [
      ['photographe', { depuis: 'moyen', clients: 'deux', plus: 'prepare', delai: '48' }],
      ['menage', { qui: 'equipe', depuis: 'long', plus: 'photos', delai: 'jour' }],
      ['depannage', { depuis: 'debut', clients: 'part', plus: 'devis', delai: 'sem' }],
    ]
    for (const [metier, reponses] of cas) {
      const t = phrasesBio({ metier, titre: TITRES[metier], ville: 'Lyon', reponses }).join(' ')
      expect(bioReperes(t, 'Lyon').filter(r => !r.ok)).toEqual([])
    }
  })

  it('questions passées et ville absente : rien d’inventé', () => {
    expect(phrasesBio({ metier: 'photographe', titre: 'Vidéaste', ville: '', reponses: {} })).toEqual([])
    expect(phrasesBio({ metier: 'photographe', titre: 'Vidéaste', ville: ' ', reponses: { delai: '24' } }))
      .toEqual(['Vidéaste, je travaille avec les hôtes de locations courte durée.', 'Vous recevez votre vidéo sous 24 h.'])
  })
})
