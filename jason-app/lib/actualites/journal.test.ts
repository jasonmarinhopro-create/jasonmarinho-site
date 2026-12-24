import { describe, it, expect } from 'vitest'
import { CLE_COCHE, annoterSujets, cleEtape, codeSujet, composerJournal, datesARetenir, insecables, lireChamps, memeVille, moisDe, premierePhrase, reunirSujets, rubriqueDe, siteDe, titreNet, type ActuBrute } from './journal'

const actu = (id: string, jour: string, plus: Partial<ActuBrute> = {}): ActuBrute => ({
  id, title: `Titre ${id}`, summary: `Fait ${id}. Conseil ${id}.`, source_url: 'https://www.exemple.fr/a', category: 'fiscalite',
  published_at: `${jour}T08:00:00Z`, created_at: `${jour}T08:00:00Z`, ...plus,
})
const opts = { gratuit: false, gardees: new Set<string>(), adresses: ['3 rue de France, 06000 Nice'], maintenant: Date.parse('2026-12-24T12:00:00Z') }

describe('journal de l’hôte', () => {
  it('titres sans « Mise à jour »', () => {
    expect(titreNet('Mise à jour : le Sénat vote')).toBe('Le Sénat vote')
    expect(titreNet('Mise à jour Nice : le plafond')).toBe('Nice : le plafond')
    expect(titreNet('Paris durcit')).toBe('Paris durcit')
  })
  it('rubriques : toute catégorie en a une', () => {
    expect(rubriqueDe('fiscalite')).toBe('Impôts')
    expect(rubriqueDe('communes')).toBe('Règles')
    expect(rubriqueDe('inconnue')).toBe('Marché')
  })
  it('feuilleton : une seule nouvelle, la plus récente, avec son histoire', () => {
    const r = reunirSujets(annoterSujets([actu('c', '2026-12-24', { sujet: 'b27' }), actu('x', '2026-12-20'), actu('b', '2026-12-12', { sujet: 'b27', title: 'Mise à jour : budget en impasse' }), actu('a', '2026-12-01', { sujet: 'b27' })]))
    expect(r.map(a => a.id)).toEqual(['c', 'x'])
    expect(r[0].histoire!.map(e => e.titre)).toEqual(['Budget en impasse', 'Titre a'])
    expect(r[1].histoire).toBeUndefined()
  })
  it('gratuit : 3 en entier, la suite sans son contenu, sauf les nouvelles gardées', () => {
    const l = ['1', '2', '3', '4', '5'].map((id, i) => actu(id, `2026-12-${20 - i}`, { action: 'Agis', fait: `Le fait ${id}. La suite.` }))
    const j = composerJournal(l, { ...opts, gratuit: true, gardees: new Set(['5']) })
    expect(j.map(n => n.ferme)).toEqual([false, false, false, true, false])
    expect(j[3]).toMatchObject({ texte: 'Le fait 4', action: null, source: null, histoire: [] })
    expect(j[0]).toMatchObject({ texte: 'Le fait 1. La suite.', action: 'Agis' })
  })
  it('abonné : une nouvelle récente de sa ville remonte, une ancienne non', () => {
    const l = ['1', '2', '3', '4'].map((id, i) => actu(id, `2026-12-${20 - i}`))
    expect(composerJournal([...l, actu('n', '2026-12-05', { ville: 'Nice' })], opts).map(n => n.id)).toEqual(['1', 'n', '2', '3', '4'])
    expect(composerJournal([...l, actu('n', '2026-10-05', { ville: 'Nice' })], opts).map(n => n.id)).toEqual(['1', '2', '3', '4', 'n'])
  })
  it('abonné : rien ne remonte si sa ville est déjà à la une', () => {
    const l = [actu('1', '2026-12-20'), actu('n1', '2026-12-19', { ville: 'Nice' }), actu('2', '2026-12-18'), actu('n2', '2026-12-04', { ville: 'Nice' })]
    expect(composerJournal(l, opts).map(n => n.id)).toEqual(['1', 'n1', '2', 'n2'])
  })
  it('espaces insécables', () => {
    expect(insecables('1 m² à 16 h, 83 600 € ?')).toBe('1\u00a0m² à 16\u00a0h, 83\u00a0600\u00a0€\u00a0?')
  })
  it('ville : mot entier, accents et tirets ignorés', () => {
    expect(memeVille('Nice', ['06000 NICE'])).toBe(true)
    expect(memeVille('Nice', ['12 rue Nicefor, Sète'])).toBe(false)
    expect(memeVille('Saint-Étienne', ['5 rue X, 42000 saint etienne'])).toBe(true)
    expect(memeVille(null, ['Nice'])).toBe(false)
  })
  it('dates : à venir, dans l’ordre, sans celles d’une autre ville', () => {
    const l = [
      actu('v', '2026-12-18', { deadline_date: '2027-02-01', deadline_texte: 'Relis tes horaires' }),
      actu('p', '2026-12-01', { deadline_date: '2026-12-15' }),
      actu('f', '2026-12-11', { deadline_date: '2026-12-31' }),
      actu('t', '2026-12-08', { deadline_date: '2027-01-01', ville: 'Nantes' }),
    ]
    const d = datesARetenir(l, opts.adresses, '2026-12-24').filter(x => x.actu)
    expect(d.map(x => [x.cle, x.jours, x.texte.replace(/\u00a0/g, ' ')])).toEqual([['date:f', 7, 'Titre f'], ['date:v', 39, 'Relis tes horaires']])
    expect(d[0].detail.pourquoi!.replace(/\u00a0/g, ' ')).toBe('Fait f.')
  })
  it('dates annuelles : complètent la liste, sans doubler une actualité', () => {
    const net = (l: ActuBrute[]) => datesARetenir(l, [], '2026-12-24').map(x => x.texte.replace(/\u00a0/g, ' '))
    expect(net([])).toEqual(['Réunis tes factures 2026', 'Compte tes nuits louées en 2026', 'Mets à jour ta taxe de séjour', 'Déclare tes résultats 2026'])
    expect(net([actu('f', '2026-12-11', { deadline_date: '2026-12-31', deadline_texte: 'Réunis tes factures 2026' })]).filter(t => /factures/.test(t))).toHaveLength(1)
    // En plein été, rien de proche : trois dates au moins
    expect(datesARetenir([], [], '2027-06-01').length).toBeGreaterThanOrEqual(3)
  })
  it('clés des coches', () => {
    expect(CLE_COCHE.test(cleEtape('abefa2fc-090f-4546-9769-9a0181a65632', 2))).toBe(true)
    expect(CLE_COCHE.test('date:nuits-2026')).toBe(true)
    expect(CLE_COCHE.test('date:abefa2fc-090f-4546-9769-9a0181a65632')).toBe(true)
    expect(CLE_COCHE.test('autre')).toBe(false)
  })
  it('gratuit : le détail d’une nouvelle fermée ne part jamais', () => {
    const l = ['1', '2', '3', '4'].map((id, i) => actu(id, `2026-12-${20 - i}`, { detail: { oui: 'Tu loues.' }, deadline_date: '2027-01-01' }))
    const j = composerJournal(l, { ...opts, gratuit: true })
    expect(j[0].detail?.oui).toBeTruthy()
    expect(j[3]).toMatchObject({ detail: null, echeance: null })
  })
  it('première phrase, mois, site, code', () => {
    expect(premierePhrase('Le taux passe à 15.5 % ici. Ensuite, attends.')).toBe('Le taux passe à 15.5 % ici')
    expect(moisDe('2026-11-30T23:30:00Z')).toBe('2026-12')
    expect(siteDe('https://www.paris.fr/x')).toBe('paris.fr')
    expect(siteDe('javascript:alert(1)')).toBeNull()
    expect(codeSujet('Mise à jour : Budget 2027 & LMNP')).toBe('budget-2027-lmnp')
  })
  it('champs de la veille vérifiés', () => {
    expect(lireChamps({ action: ' Relis ', deadline_date: '2027-02-01', deadline_texte: 'Relis', sujet: 'Budget 2027' }))
      .toMatchObject({ action: 'Relis', deadline_date: '2027-02-01', deadline_texte: 'Relis', sujet: 'budget-2027', ville: null })
    expect(lireChamps({ deadline_date: 'bientôt', deadline_texte: 'x' })).toMatchObject({ deadline_date: null, deadline_texte: null })
  })
})
