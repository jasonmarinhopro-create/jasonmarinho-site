import { describe, it, expect } from 'vitest'
import { aVoirHote, aVoirInvestisseur, aVoirPro, bonjour, estRegle, groupeHote, messageGroupe, trierAVoir, type HoteFaits, type ProFaits } from './a-voir'

const now = new Date('2026-12-27T12:00:00Z')
const il = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString()
const h = (p: Partial<HoteFaits>): HoteFaits => ({ id: 'a', nom: 'Paul Ribière', creeLe: il(90), vuLe: il(1), logement: true, standard: false, statutStripe: null, finLe: null, blocage: null, ...p })
const p = (x: Partial<ProFaits>): ProFaits => ({ id: 'b', kind: 'cleaner', nom: 'Azur Net', prenomNom: null, etat: 'active', creeLe: il(10), vuLe: il(1), paye: true, statutStripe: 'active', finLe: null, manques: [], attente: [], demandes: 0, ...x })

describe('groupeHote', () => {
  it('dit où chacun s’est arrêté', () => {
    expect(groupeHote(h({}), now)).toBe('utilise')
    expect(groupeHote(h({ vuLe: il(40) }), now)).toBe('arrete')
    expect(groupeHote(h({ logement: false, creeLe: il(60), vuLe: il(60) }), now)).toBe('une_fois')
    expect(groupeHote(h({ logement: false, creeLe: il(60), vuLe: il(50) }), now)).toBe('revenu')
    expect(groupeHote(h({ logement: false, vuLe: null }), now)).toBe('jamais')
    expect(groupeHote(h({ logement: undefined }), now)).toBeNull()
  })
})

describe('aVoirHote', () => {
  it('donne la raison la plus importante', () => {
    expect(aVoirHote(h({}), now)).toBeNull()
    expect(aVoirHote(h({ statutStripe: 'past_due', finLe: il(-5) }), now)?.raison).toBe('bloque')
    expect(aVoirHote(h({ finLe: '2027-01-01T00:00:00Z' }), now)?.texte).toContain('1er janvier')
    expect(aVoirHote(h({ standard: true, vuLe: il(34) }), now)?.texte).toContain('34 jours')
    expect(aVoirHote(h({ standard: true, vuLe: il(20) }), now)).toBeNull()
    expect(aVoirHote(h({ logement: false, creeLe: il(6) }), now)?.raison).toBe('nouveau')
    expect(aVoirHote(h({ logement: false, creeLe: il(60) }), now)).toBeNull()
    expect(aVoirHote(h({ logement: undefined, creeLe: il(6) }), now)).toBeNull()
  })
})

describe('aVoirPro', () => {
  it('signale les demandes en attente, la fiche incomplète et le pro sans demande', () => {
    expect(aVoirPro(p({}), now)).toBeNull()
    expect(aVoirPro(p({ attente: [il(5), il(9)] }), now)?.texte).toContain('2 demandes pas encore ouvertes')
    expect(aVoirPro(p({ attente: [il(0)] }), now)).toBeNull()
    // Demande trop ancienne : l'hôte a trouvé ailleurs, pas de relance
    expect(aVoirPro(p({ attente: [il(43)] }), now)).toBeNull()
    expect(aVoirPro(p({ attente: [il(5), il(43)] }), now)?.message).toContain('Une demande d’hôte du 22 décembre')
    expect(aVoirPro(p({ attente: [il(5)] }), now)?.message).toContain('/dashboard/ma-fiche-menage/demandes')
    expect(aVoirPro(p({ etat: 'incomplete', manques: ['une photo'] }), now)?.texte).toContain('une photo')
    expect(aVoirPro(p({ creeLe: il(90) }), now)?.raison).toBe('depart')
    for (const f of [{ attente: [il(5)] }, { etat: 'incomplete' }, { creeLe: il(90) }, { statutStripe: 'past_due' }]) expect(aVoirPro(p(f), now)?.objet).toMatch(/^Guidhôte - \S/)
    expect(aVoirPro(p({ creeLe: il(90), demandes: null }), now)).toBeNull()
    expect(aVoirPro(p({ creeLe: il(90), paye: false }), now)).toBeNull()
    expect(aVoirPro(p({ etat: 'pending_payment', attente: [il(9)] }), now)).toBeNull()
  })
})

describe('liste à voir', () => {
  it('range par importance et retire ce qui est réglé pendant 14 jours', () => {
    const a = aVoirHote(h({ id: '1', logement: false, creeLe: il(6) }), now)
    const b = aVoirHote(h({ id: '2', statutStripe: 'past_due' }), now)
    expect(trierAVoir([a, null, b], {}, now).map(x => x.id)).toEqual(['2', '1'])
    expect(trierAVoir([a, b], { 'hote:2': il(3) }, now).map(x => x.id)).toEqual(['1'])
    expect(estRegle('hote:2', { 'hote:2': il(15) }, now)).toBe(false)
  })
  it('investisseurs : projet en pause ou aucun bien', () => {
    const base = { id: 'i', nom: null, creeLe: il(5), vuLe: il(1), projets: 0, dernierProjet: null }
    expect(aVoirInvestisseur(base, now)?.raison).toBe('nouveau')
    expect(aVoirInvestisseur({ ...base, projets: 1, vuLe: il(15) }, now)?.raison).toBe('depart')
    expect(aVoirInvestisseur({ ...base, projets: 1 }, now)).toBeNull()
    for (const f of [base, { ...base, projets: 1, vuLe: il(15) }]) expect(aVoirInvestisseur(f, now)?.objet).toMatch(/^Guidhôte - \S/)
  })
  it('messages : prénom seulement s’il est sûr, jamais de tiret cadratin', () => {
    expect(bonjour('paul Ribière')).toBe('Bonjour Paul,')
    expect(bonjour('azurnet')).toBe('Bonjour,')
    for (const g of ['une_fois', 'revenu', 'arrete', 'jamais'] as const) expect(messageGroupe(g, 'Paul Ribière')?.message).not.toMatch(/—/)
    for (const g of ['une_fois', 'revenu', 'arrete', 'jamais'] as const) expect(messageGroupe(g, null)?.objet).toMatch(/^Guidhôte - \S/)
    expect(messageGroupe('utilise', null)).toBeNull()
  })
})
