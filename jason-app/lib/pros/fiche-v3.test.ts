import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { v3Formules, v3Prix, telHref, ficheV3Html, FICHE_V3_CSS } from '../../../scripts/lib/fiche-v3.mjs'
import { zoneFact } from '../../../scripts/lib/fiche-signature.mjs'

const base = {
  name: 'Sandrine Morel', firstName: 'Sandrine', initials: 'SM', logoUrl: null, role: 'Équipe de ménage à Nantes', sub: 'Ménage · Nantes',
  crumbs: [{ href: '/', label: 'Accueil' }], badges: [], photos: [], videoHtml: '', facts: [{ v: 'Nantes', l: 'ville principale' }],
  formules: [], tarifMin: null, tarifMax: null, unite: 'le ménage', bio: '', offerTitle: 'Ce que l’équipe propose', offers: [],
  zoneHtml: '', links: [], reseauxHtml: '', telHtml: '', telHref: '', besoins: ['Un grand ménage'], placeholder: '',
  reco: null, guide: null, annuaire: { href: '/annuaires/menage', label: 'Toutes les équipes' }, disclaimer: 'x',
}

describe('fiche v3', () => {
  it('garde 3 formules nommées et ignore les prix vides', () => {
    expect(v3Formules([{ nom: ' A ', prix: 0 }, { nom: '' }, { nom: 'B', prix: 90 }, { nom: 'C' }, { nom: 'D' }])).toEqual([
      { nom: 'A', prix: null, detail: '', vedette: false }, { nom: 'B', prix: 90, detail: '', vedette: false }, { nom: 'C', prix: null, detail: '', vedette: false },
    ])
  })
  it('une seule formule « La plus demandée »', () => {
    expect(v3Formules([{ nom: 'A', vedette: true }, { nom: 'B', vedette: true }, { nom: 'C', vedette: 'oui' }]).map(f => f.vedette)).toEqual([true, false, false])
  })
  it('affiche le plus petit prix, sinon « Sur devis »', () => {
    expect(v3Prix([{ nom: 'A', prix: 1200 }], 900, null)).toEqual({ v: 'dès 900 €', devis: false })
    expect(v3Prix([{ nom: 'A', prix: 1200 }], null, null).v).toBe('dès 1 200 €')
    expect(v3Prix([], null, 300).v).toBe('jusqu’à 300 €')
    expect(v3Prix(null, null, null)).toEqual({ v: 'Sur devis', devis: true })
  })
  it('ne fait un lien tel: qu’avec 8 chiffres au moins', () => {
    expect(telHref('06 12')).toBe('')
    expect(telHref('+33 6 12 34 56 78')).toBe('tel:+33612345678')
  })
  it('reste propre quand presque tout manque', () => {
    const h = ficheV3Html(base)
    expect(h).toContain('fx no-ph')
    expect(h).toContain('Sur devis')
    expect(h).not.toContain('id="formules"')
    expect(h).not.toContain('Présentation')
    expect(h).not.toContain('fx-bar-tel')
    expect(h).not.toContain('undefined')
  })
  it('lit « Paris + 30 kms » comme un rayon', () => {
    expect(zoneFact('Paris', 'Paris + 30 kms')).toEqual({ v: '30 km', l: 'autour de Paris' })
  })
  it('échappe les textes du pro', () => {
    expect(ficheV3Html({ ...base, name: '<b>X</b>' })).not.toContain('<b>X</b>')
  })
})

// Jason, 27/12/2026 : fiches et listes alignées sur le menu, sans exception.
// Le cadre vient de /mise-en-page.css (docs/claude/design-site.md).
describe('cadre commun des annuaires', () => {
  const lire = (f: string) => readFileSync(resolve(__dirname, '../../../scripts', f), 'utf8')
  const regle = (css: string, sel: string) => css.split('\n').find(l => l.startsWith(`${sel}{`)) ?? ''

  it('la fiche prend la largeur et les marges du site', () => {
    expect(regle(FICHE_V3_CSS, '.fx-wrap')).toContain('max-width:var(--pg-max)')
    expect(regle(FICHE_V3_CSS, '.fx-wrap')).toContain('padding-left:var(--pg-px);padding-right:var(--pg-px)')
    expect(FICHE_V3_CSS).not.toMatch(/[{;]max-width:(9|1\d)\d\dpx/)
  })

  it.each([
    ['build-photographers.mjs', '.tools-row'], ['build-photographers.mjs', '.f-active'],
    ['build-cleaners.mjs', '.tools-row'], ['build-depannage.mjs', '.tools-row'],
    ['lib/annuaire-hote.mjs', '.city-picks'], ['lib/annuaire-hote.mjs', '.dem-band'],
    ['build-inscription-pros.mjs', '.faq'], ['build-exemples-fiches.mjs', '.cta-bottom'],
  ])('%s : %s suit le cadre commun', (fichier, sel) => {
    expect(regle(lire(fichier), sel)).toContain('var(--pg-max)')
  })
})
