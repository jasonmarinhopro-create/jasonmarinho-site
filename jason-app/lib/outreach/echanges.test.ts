import { describe, expect, it } from 'vitest'
import { dureeCourte, estRappel, statsEchanges, type EchangeRow } from './echanges'

const e = (contact_id: string, sens: EchangeRow['sens'], at: string): EchangeRow => ({ contact_id, sens, at: `2026-12-${at}:00Z` })
const c = (id: string, stage: 'a_repondu' | 'client' | 'inscrit' = 'a_repondu', audience: 'photographe' | 'menage' = 'photographe') => ({ id, stage, audience })

describe('statsEchanges', () => {
  it('délai depuis le premier message en attente, médiane et part sous 24 h', () => {
    const s = statsEchanges([c('a'), c('b')], [
      e('a', 'recu', '01T08:00'), e('a', 'recu', '01T09:00'), e('a', 'envoye', '01T10:00'),
      e('b', 'recu', '01T08:00'), e('b', 'envoye', '03T08:00'),
    ], ['photographe'])
    expect(s).toMatchObject({ pros: 2, reponses: 2, sous24: 1, delaiH: 25, repondus: 2, reecrit: 0, relances: 0 })
  })
  it('compte une relance, le retour et la fiche', () => {
    const s = statsEchanges([c('a', 'client'), c('b')], [
      e('a', 'recu', '01T08:00'), e('a', 'envoye', '01T10:00'), e('a', 'envoye', '08T10:00'), e('a', 'recu', '09T10:00'),
      e('b', 'recu', '01T08:00'), e('b', 'envoye', '01T10:00'), e('b', 'envoye', '08T10:00'),
    ], ['photographe'])
    expect(s).toMatchObject({ relances: 2, revenus: 1, relancesGagnes: 1, reecrit: 1, inscrits: 1, messagesParInscrit: 4 })
  })
  it('le même message noté deux fois ou un complément le même jour ne sont pas des relances', () => {
    const s = statsEchanges([c('a')], [e('a', 'envoye', '01T10:01'), e('a', 'recu', '01T08:00'), e('a', 'envoye', '01T10:00'), e('a', 'envoye', '01T15:00')], ['photographe'])
    expect(s).toMatchObject({ relances: 0, reponses: 1 })
  })
  it('ignore les autres métiers et sépare les inscrits qui n’ont jamais écrit', () => {
    const s = statsEchanges([c('a', 'inscrit'), c('m', 'a_repondu', 'menage')], [e('m', 'recu', '01T08:00')], ['photographe'])
    expect(s).toMatchObject({ pros: 0, inscrits: 0, inscritsSansEcrire: 1, delaiH: null, messagesParInscrit: null })
  })
})

it('dureeCourte', () => {
  expect([dureeCourte(null), dureeCourte(0.5), dureeCourte(6.6), dureeCourte(60)]).toEqual(['–', '30 min', '7 h', '3 jours'])
})

it('estRappel : seulement si Jason avait déjà le dernier mot', () => {
  expect(estRappel({ my_reply_at: null, replied_at: '2026-12-01T00:00:00Z' })).toBe(false)
  expect(estRappel({ my_reply_at: '2026-12-02T00:00:00Z', last_reply_at: '2026-12-01T00:00:00+00:00' })).toBe(true)
  expect(estRappel({ my_reply_at: '2026-12-02T00:00:00Z', last_reply_at: '2026-12-03T00:00:00Z' })).toBe(false)
})
