import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { composerJournalPro, listePro, versionPro } from './journal-pro'
import { datesPro, datesUrssaf } from './dates-pro'
import { lireDetail, METIERS_JOURNAL } from './detail'
import { CLE_COCHE, composerJournal, datesARetenir, type ActuBrute } from './journal'

const actu = (id: string, jour: string, audience: string[], plus: Partial<ActuBrute> = {}) => ({
  id, title: `Titre ${id}`, summary: `Fait ${id}.`, source_url: null, category: 'entreprise',
  published_at: `${jour}T08:00:00Z`, created_at: `${jour}T08:00:00Z`, audience, ...plus,
})
const maintenant = Date.parse('2026-12-25T12:00:00Z')
const opts = { gardees: new Set<string>(), maintenant }

describe('journal d’un métier', () => {
  const partagee = actu('v', '2026-12-18', ['hote', 'menage'], { category: 'plateformes', deadline_date: '2027-02-01', deadline_texte: 'Relis tes horaires', action: 'Relis ton annonce', detail: { oui: 'Tu loues', etapes: ['Relis'], points: [{ titre: 'A', texte: 'b' }], pros: { menage: { titre: 'Pour le ménage', message: 'Bonjour', date_texte: 'Abritel change' } } } })
  it('nouvelle partagée : racontée au métier, avec sa date', () => {
    expect(versionPro(partagee, 'menage')).toMatchObject({ title: 'Pour le ménage', action: null, rubrique: 'Ton métier', deadline_date: '2027-02-01', deadline_texte: 'Abritel change' })
  })
  it('sans version pour lui : lue comme une nouvelle des clients, sans conseil d’hôte ni date', () => {
    const v = versionPro(partagee, 'photographe')!
    expect(v).toMatchObject({ rubrique: 'Chez tes clients', pourHotes: true, action: null, deadline_date: null })
    expect(v.detail).toMatchObject({ oui: null, etapes: [], pros: null, points: [{ titre: 'A' }] })
  })
  it('jamais les impôts, les règles ni la ville d’un hôte', () => {
    expect(versionPro(actu('a', '2026-12-01', ['hote'], { category: 'fiscalite' }), 'menage')).toBeNull()
    expect(versionPro(actu('a', '2026-12-01', ['hote'], { category: 'reglementation' }), 'menage')).toBeNull()
    expect(versionPro(actu('a', '2026-12-01', ['hote'], { category: 'marche', ville: 'Nice' }), 'menage')).toBeNull()
    expect(versionPro(actu('a', '2026-12-01', ['depannage']), 'menage')).toBeNull()
  })
  it('la une vient du métier, rien n’est perdu ni montré deux fois', () => {
    const l = listePro([actu('e', '2026-12-25', ['menage', 'depannage']), partagee, actu('c', '2026-12-20', ['hote'], { category: 'marche' }), actu('m', '2026-12-23', ['menage'])], 'menage')
    const n = composerJournalPro(l, opts)
    expect(n.map(x => x.id)).toEqual(['v', 'm', 'c', 'e'])
    expect(n[0].detail).not.toHaveProperty('pros')
  })
  it('à côté de la une : d’abord ce qui est écrit pour lui', () => {
    const l = listePro([actu('h', '2026-12-24', ['hote'], { category: 'marche' }), actu('b', '2026-12-06', ['hote', 'menage'], { category: 'plateformes', detail: { pros: { menage: { titre: 'Pour lui', accroche: 'Pour lui.' } } } }), actu('e', '2026-12-20', ['menage', 'depannage']), actu('m', '2026-12-23', ['menage'])], 'menage')
    expect(composerJournalPro(l, opts).map(x => x.id)).toEqual(['m', 'b', 'e', 'h'])
  })
  it('sans nouvelle du métier : la plus récente ; vide : rien', () => {
    expect(composerJournalPro(listePro([actu('e', '2026-12-25', ['menage', 'depannage'])], 'menage'), opts)[0].id).toBe('e')
    expect(composerJournalPro([], opts)).toEqual([])
  })
  it('les hôtes ne reçoivent jamais les textes des pros', () => {
    const n = composerJournal([partagee], { ...opts, gratuit: false, adresses: [] })
    expect(JSON.stringify(n)).not.toContain('Pour le ménage')
    expect(n[0]).toMatchObject({ titre: 'Titre v', action: 'Relis ton annonce', pourHotes: false })
  })
  it('les textes de la migration sont lus en entier', () => {
    const sql = readFileSync(join(__dirname, '../../supabase/migrations/20261225_242_journal_pros.sql'), 'utf8')
    const lignes = [...sql.matchAll(/'::uuid, '(.*)'::jsonb/g)].map(m => JSON.parse(m[1].replace(/''/g, "'")))
    expect(lignes).toHaveLength(8)
    for (const l of lignes) expect(lireDetail(l)!.pros).toMatchObject(l.pros)
    expect(JSON.stringify(lignes)).not.toContain('—')
  })
})

describe('dates des pros', () => {
  it('au mois : novembre avant le 31 décembre, décembre avant le 31 janvier (dimanche)', () => {
    const [a, b] = datesUrssaf('2026-12-25', false)
    expect([a.date, a.texte, b.date, b.texte]).toEqual(['2026-12-31', 'Déclare ton mois de novembre', '2027-01-31', 'Déclare ton mois de décembre'])
    expect(b.detail.aide).toBe('Le 31 janvier est un dimanche : fais-le dès le vendredi 29.')
  })
  it('au trimestre : 31 janvier, 30 avril, 31 juillet, 31 octobre', () => {
    const l = [...datesUrssaf('2026-12-25', true), ...datesUrssaf('2027-05-01', true)]
    expect(l.map(d => d.date)).toEqual(['2027-01-31', '2027-04-30', '2027-07-31', '2027-10-31'])
    expect(l[0].texte).toBe('Déclare ton argent reçu d’octobre à décembre')
    expect(l[0].cle).toBe('urssaf-t-2026-12')
  })
  it.each(METIERS_JOURNAL)('%s : triées, à venir, clés uniques et permises', m => {
    for (const j of ['2026-12-25', '2027-02-28', '2028-02-29', '2027-12-31']) for (const t of [true, false]) {
      const l = datesPro(m, j, t)
      expect(l.length).toBeGreaterThan(2)
      expect(l.every(d => d.date >= j && CLE_COCHE.test(`date:${d.cle}`) && d.source.startsWith('https://'))).toBe(true)
      expect(new Set(l.map(d => d.cle)).size).toBe(l.length)
      expect(l.map(d => d.date)).toEqual(l.map(d => d.date).sort())
    }
  })
  it('jamais les dates d’un hôte', () => {
    const l = datesARetenir([], [], '2026-12-25', datesPro('photographe', '2026-12-25', false))
    expect(l.map(d => d.cle)).toEqual(['date:urssaf-m-2026-11', 'date:mention-tva-2027', 'date:drone-2027', 'date:urssaf-m-2026-12'])
    expect(CLE_COCHE.test('urssaf-trimestre')).toBe(true)
  })
})
