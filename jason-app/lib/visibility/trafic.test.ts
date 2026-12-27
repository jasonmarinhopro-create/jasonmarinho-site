import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { buildVisibility, type ProRow } from './admin-build'
import { semainesCompletes } from './semaines'
import type { VisitRow } from './rules'
import type { ClickRow } from './partners'
import { buildTrafic, vraiesVisites, ecartNotable, gainDe, rubDeAdresse, rubHref, RUB_NOM, type RubKey, parseVisRub, parseProvRub, nomLettre, nomPage, classement, villesParMetier, voisines, type Ligne, type TraficInput } from './trafic'

const O = 'https://guidhote.fr'
const P = semainesCompletes('semaine', '2026-12-26') // 14 au 20 décembre
const v = (session_id: string, path: string, o: Partial<VisitRow> = {}): VisitRow => ({
  session_id, path, referrer: 'https://www.google.fr/', utm_source: null, utm_medium: null, created_at: '2026-12-15T10:00:00Z', duration_s: 40, ...o,
})
const n = (nb: number, prefixe: string, f: (id: string) => VisitRow) => Array.from({ length: nb }, (_, i) => f(`${prefixe}${i}`))
const pro = (o: Partial<ProRow>): ProRow => ({ id: 'p1', slug: 'marie', full_name: 'Marie Photo', pseudo: null, ville: 'Lyon', status: 'active', is_public: true, tier: 'fondateur', stripe_subscription_status: 'active', ...o })

function entree(o: { cur?: VisitRow[]; prev?: VisitRow[]; clics?: ClickRow[]; over?: Partial<TraficInput>; googleOk?: boolean } = {}): TraficInput {
  const cur = o.cur ?? [], prev = o.prev ?? [], clics = o.clics ?? []
  const lignes = [
    { query: 'menage airbnb nice', page: `${O}/menage-lcd-nice`, clicks: 0, impressions: 90, position: 12 },
    { query: 'taxe de sejour', page: `${O}/blog/taxe`, clicks: 0, impressions: 300, position: 8 },
  ]
  const ok = o.googleOk !== false
  const fail = { ok: false as const, error: 'x', auth: true }
  const vis = buildVisibility({
    periodKey: '7j', tab: 'tout', gscPeriod: P, visitPeriod: P,
    qp: ok ? { ok: true, data: { cur: lignes, prev: [{ ...lignes[0], position: 19 }] } } : fail,
    daily: ok ? { ok: true, data: { days: [], total: { clicks: 0, impressions: 390 }, prevTotal: { clicks: 0, impressions: 0 } } } : fail,
    truth: ok ? { ok: true, data: { cur: new Map(lignes.map(r => [r.page, { clicks: r.clicks, impressions: r.impressions, position: r.position }])), prev: new Map() } } : fail,
    visitsRes: { ok: true, rows: cur }, prevVisitsRes: { ok: true, rows: prev },
    prosRes: { ok: true, photographers: [pro({})], cleaners: [] }, demandes: new Map(), affClicksRes: { ok: true, cur: clics, prev: [] }, affilae: null,
  })
  return {
    periode: P, duree: 'semaine', vis, visites: cur, visitesAvant: prev, visitesOk: true, visitesAvantOk: true, ecartes: 0, clics, clicsAvant: [],
    liens: { members: [], links: [], clicks: [] }, demandes: [], pagesSuivies: [], ...o.over,
  }
}

describe('vraiesVisites', () => {
  it('garde 2 pages, 5 secondes ou un clic partenaire', () => {
    const r = vraiesVisites([
      v('deux', '/', { duration_s: null }), v('deux', '/blog', { duration_s: null }), v('long', '/', { duration_s: 5 }),
      v('clic', '/', { duration_s: 1 }), v('robot', '/', { duration_s: null }), v('court', '/', { duration_s: 2 }),
    ], new Set(['clic']))
    expect(new Set(r.rows.map(x => x.session_id))).toEqual(new Set(['deux', 'long', 'clic']))
    expect(r.ecartes).toBe(2)
  })
  it('écarte une page seule, sans source, depuis un pays lointain', () => {
    const d = { referrer: null, duration_s: 40 }
    const r = vraiesVisites([
      v('robot', '/', { ...d, country: 'DE' }), v('fr', '/', { ...d, country: 'FR' }), v('inconnu', '/', { ...d, country: null }),
      v('google', '/', { country: 'DE' }), v('lecteur', '/', { ...d, country: 'DE' }), v('lecteur', '/blog', { ...d, country: 'DE' }),
    ])
    expect(new Set(r.rows.map(x => x.session_id))).toEqual(new Set(['fr', 'inconnu', 'google', 'lecteur']))
  })
})

describe('écarts', () => {
  const l = (o: Partial<Ligne>): Ligne => ({ id: 'x', nom: 'x', sous: '', n: 0, avant: 0, ...o })
  it('une place qui baisse en nombre est une hausse', () => expect(gainDe(l({ n: 12, avant: 19, place: true }))).toBe(7))
  it('ignore le hasard', () => {
    expect(ecartNotable(l({ n: 2, avant: 3 }), 'semaine')).toBe(false)
    expect(ecartNotable(l({ n: 103, avant: 100 }), 'semaine')).toBe(false)
    expect(ecartNotable(l({ n: 9, avant: 4 }), 'semaine')).toBe(true)
    expect(ecartNotable(l({ n: 12, avant: 19, place: true, poids: 3 }), 'semaine')).toBe(false)
    expect(ecartNotable(l({ n: 12, avant: null }), 'semaine')).toBe(false)
  })
})

describe('buildTrafic', () => {
  const cur = [...n(8, 'a', id => v(id, '/menage-lcd-nice')), v('a0', '/photographe-lcd-nice'), v('f', '/', { referrer: 'https://www.facebook.com/' })]
  const prev = [...n(2, 'b', id => v(id, '/menage-lcd-nice')), ...n(9, 'c', id => v(id, '/blog/taxe'))]
  const d = buildTrafic(entree({ cur, prev, clics: [{ session_id: 'a1', path: '/menage-lcd-nice', partner: 'indy', created_at: '2026-12-15T10:05:00Z' }] }))

  it('compte des personnes, pas des pages', () => {
    expect(d.chiffres[0]).toMatchObject({ key: 'visiteurs', n: 9, avant: 11 })
    expect(d.rubriques.villes!.lignes.find(x => x.id === 'nice')).toMatchObject({ n: 8, avant: 2 }) // a0 a vu 2 pages de Nice
  })
  it('sources avec leurs résultats', () => {
    const g = d.rubriques.visiteurs!.lignes.find(x => x.id === 'google')!
    expect(g).toMatchObject({ n: 8, avant: 11, sous: '1 clic partenaire' })
    expect(d.rubriques.visiteurs!.lignes.find(x => x.id === 'reseaux')).toMatchObject({ n: 1, sous: 'aucun résultat' })
  })
  it('ça monte, ça descend, sans doublon ville et page de ville', () => {
    expect(d.monte.map(m => m.rub)).toContain('villes')
    expect(d.monte.map(m => m.rub)).toContain('recherches')
    expect([...d.monte, ...d.descend].some(m => m.rub === 'pagespros' || m.tags?.includes('departement') || m.tags?.includes('region'))).toBe(false)
    expect(d.descend.map(m => m.id)).toContain('/blog/taxe')
  })
  it('conseils tirés des chiffres', () => {
    const ids = d.conseils.map(c => c.id)
    expect(ids).toEqual(expect.arrayContaining(['titre', 'chute', 'presque', 'ville', 'fiche']))
    expect(d.conseils.find(c => c.id === 'titre')!.href).toBe(`${O}/blog/taxe`)
    expect(d.conseils.find(c => c.id === 'ville')!.titre).toBe('Trouve un pro à Nice')
  })
  it('Google en panne : pas de faux conseil, les visites restent', () => {
    const e = buildTrafic(entree({ cur, prev, googleOk: false }))
    expect(e.alertes.google).toMatchObject({ reconnecter: true })
    expect(e.rubriques.recherches).toBeUndefined()
    expect(e.rubriques.visiteurs!.lignes.length).toBeGreaterThan(0)
    expect(e.conseils.map(c => c.id)).not.toContain('fiche')
  })
  it('sans période d’avant lisible, aucune flèche inventée', () => {
    const e = buildTrafic(entree({ cur, over: { visitesAvantOk: false } }))
    expect(e.chiffres[0].avant).toBeNull()
    expect(e.monte.filter(m => m.rub !== 'recherches' && m.rub !== 'partenaires')).toEqual([])
  })
  it('inscrits, liens et pages suivies', () => {
    const e = buildTrafic(entree({ over: {
      liens: {
        members: [{ id: '1', name: 'x', created_at: '2026-12-16T10:00:00Z', acquisition: null, spaces: [] }, { id: '2', name: 'y', created_at: '2026-12-08T10:00:00Z', acquisition: null, spaces: [] }],
        links: [{ id: 'l', code: 'qr', label: 'QR', channel: 'autre', destination: O, archived: false, created_at: '2026-10-01T00:00:00Z' }, { id: 'g', code: 'g', label: 'G', channel: 'groupe_sortie', destination: 'https://facebook.com', archived: false, created_at: '2026-10-01T00:00:00Z' }],
        clicks: [{ code: 'qr', created_at: '2026-12-16T10:00:00Z' }, { code: 'g', created_at: '2026-12-16T10:00:00Z' }],
      },
      pagesSuivies: [{ path: '/', indexee: true, aDemander: false }, { path: '/formations-obligatoires/lyon', indexee: false, aDemander: true }],
    } }))
    expect(e.rubriques.inscrits!.lignes).toMatchObject([{ id: 'inconnue', n: 1, avant: 1 }])
    expect(e.rubriques.liens!.lignes.map(x => x.id)).toEqual(['qr'])
    expect(e.rubriques.controle!.menu.texte).toBe('1 sur 2')
    expect(e.conseils.find(c => c.id === 'controle')!.titre).toBe('1 page à montrer à Google')
  })
})

describe('rubriques dessinées', () => {
  it('chaque rubrique a son grand chiffre, une ville dit quels pros manquent', () => {
    const d = buildTrafic(entree({ cur: n(6, 'a', id => v(id, '/photographe-lcd-lyon')), prev: n(2, 'b', id => v(id, '/photographe-lcd-lyon')) }))
    for (const r of Object.values(d.rubriques)) expect(r!.tete.mot, r!.key).toBeTruthy()
    expect(d.rubriques.visiteurs!.tete).toMatchObject({ n: 6, avant: 2 })
    const lyon = d.rubriques.villes!.lignes.find(l => l.nom === 'Lyon')!
    expect(lyon.metiers!.find(m => m.cle === 'Photographe')).toMatchObject({ n: 6, pro: true })
    expect(lyon.metiers!.find(m => m.cle === 'Ménage')!.pro).toBe(false)
  })
  // Le 27/12/2026, `apercu` (jsonb) était testé comme un booléen : lecture en échec, panneau jaune et tout relu à chaque clic
  it('apercu est un jsonb : jamais de test booléen dans une lecture', () => {
    const src = readFileSync(join(__dirname, 'trafic-load.ts'), 'utf8')
    expect(src).not.toMatch(/apercu'\s*,\s*('is'\s*,\s*)?(true|false)/)
  })
})

describe('adresses et noms', () => {
  it('retrouve la rubrique de chaque adresse', () => {
    for (const k of Object.keys(RUB_NOM) as RubKey[]) for (const d of ['semaine', 'mois'] as const) expect(rubDeAdresse(rubHref(k, d))!.rub).toBe(k)
    expect(rubDeAdresse('/dashboard/admin/prospection')).toBeNull()
    expect(rubDeAdresse('https://guidhote.fr/tarifs')).toBeNull()
  })
  it('garde les anciennes adresses', () => {
    expect(rubHref('partenaires', 'semaine')).toBe('/dashboard/admin/visibilite?onglet=partenaires')
    expect(rubHref('liens', 'mois')).toBe('/dashboard/admin/provenance?onglet=liens&periode=mois')
    expect(rubHref('controle', 'semaine')).toBe('/dashboard/admin/indexation')
    expect([parseVisRub('fiches'), parseVisRub('x'), parseProvRub('inscriptions'), parseProvRub(undefined)]).toEqual(['fiches', 'ensemble', 'inscrits', 'direct'])
  })
  it('noms lisibles', () => {
    expect(nomLettre('lettre-2026-10')).toBe('Lettre d’octobre 2026')
    expect(nomPage('/menage-lcd-nice')).toBe('Ménage à Nice')
  })
})

describe('accueil en cartes et classement', () => {
  const l = (id: string, n: number, avant: number | null, o: Partial<Ligne> = {}): Ligne => ({ id, nom: id, sous: '', n, avant, ...o })
  it('ce qui monte et ce qui descend, du plus grand écart au plus petit', () => {
    const r = { lignes: [l('a', 9, 4), l('b', 7, 7), l('c', 5, 9), l('d', 4, 3), l('e', 1, 8), l('f', 1, null)] }
    expect(classement(r, '', 'tout').map(x => x.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
    expect(classement(r, '', 'monte').map(x => x.id)).toEqual(['a', 'd'])
    expect(classement(r, '', 'descend').map(x => x.id)).toEqual(['e', 'c'])
    expect(r.lignes.map(x => x.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']) // données d'origine intactes
  })
  it('recherches : meilleure place d’abord, sans mon nom ni les sauts au hasard', () => {
    const p = (id: string, n: number, avant: number, poids: number, tags: string[] = []) => l(id, n, avant, { place: true, poids, tags })
    const r = { lignes: [p('loin', 31, 40, 2), p('moi', 1, 1, 90, ['marque']), p('nice', 12, 19, 90), p('lyon', 6, 5, 41)] }
    expect(classement(r, '', 'tout').map(x => x.id)).toEqual(['lyon', 'nice', 'loin'])
    expect(classement(r, '', 'monte').map(x => x.id)).toEqual(['nice'])
    expect(classement(r, 'marque', 'tout').map(x => x.id)).toEqual(['moi'])
  })
  it('pages pros regroupées par ville', () => {
    const r = villesParMetier([l('1', 6, 0, { nom: 'Photographe à Nice', tags: ['photographe'] }), l('2', 3, 0, { nom: 'Ménage à Nice', tags: ['menage'] }), l('3', 5, 0, { nom: 'Photographe à La Rochelle', tags: ['photographe'] })], 4)
    expect(r.map(x => [x.nom, x.t])).toEqual([['Nice', 9], ['La Rochelle', 5]])
    expect(r[0].c.menage.n).toBe(3)
  })
  it('rubriques voisines', () => {
    expect(voisines('villes')).toContain('pages')
    expect(voisines('partenaires')).toEqual([])
    expect(voisines('ensemble')).toEqual([])
  })
})
