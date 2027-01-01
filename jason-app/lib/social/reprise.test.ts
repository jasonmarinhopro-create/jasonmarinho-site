import { describe, it, expect } from 'vitest'
import { dejaEnLigne, erreurPassagere, prochainEssai, suiteCible, MAX_ESSAIS } from './reprise'

const prevu = '2027-01-01T17:00:00Z'
const t = (h: string) => new Date(`2027-01-01T${h}Z`).getTime()

describe('reprise des publications Instagram', () => {
  it('reconnaît les pannes passagères vues en production', () => {
    for (const message of ['Fatal', 'The requested resource does not exist', 'fetch failed', 'Media ID is not available']) expect(erreurPassagere({ message }), message).toBe(true)
    expect(erreurPassagere({ message: 'x', status: 500 })).toBe(true)
    expect(erreurPassagere({ message: 'x', status: 400, transient: true })).toBe(true)
  })
  it('ne réessaie pas un accès expiré, un quota ou une image refusée', () => {
    expect(erreurPassagere({ message: 'Error validating access token', status: 400, code: 190 })).toBe(false)
    expect(erreurPassagere({ message: 'Fatal', status: 400, code: 9 })).toBe(false)
    expect(erreurPassagere({ message: 'Le traitement du média par Instagram a échoué (image invalide ou inaccessible).' })).toBe(false)
  })
  it('4 essais au plus, jamais plus de 2 h après l’heure prévue', () => {
    expect(MAX_ESSAIS).toBe(4)
    const e = { message: 'Fatal' }
    expect(prochainEssai('instagram', e, 1, prevu, t('17:00:10'))).toBe('2027-01-01T17:04:10.000Z')
    expect(prochainEssai('instagram', e, 3, prevu, t('17:20:00'))).toBe('2027-01-01T18:00:00.000Z')
    expect(prochainEssai('instagram', e, 4, prevu, t('18:00:10'))).toBeNull()
    expect(prochainEssai('instagram', e, 1, prevu, t('22:00:00'))).toBeNull()
    expect(prochainEssai('instagram', e, 1, null, t('17:00:10'))).toBeNull()
  })
  it('pas de nouvel essai là où un doublon ne peut pas être exclu', () => {
    for (const p of ['facebook', 'facebook_story', 'threads', 'linkedin', 'youtube']) expect(prochainEssai(p, { message: 'Fatal' }, 1, prevu, t('17:00:10'))).toBeNull()
  })
})

it('LinkedIn : nouvel essai seulement si rien n’a pu être publié', () => {
  const e = { message: 'LinkedIn : envoi du document refusé : 503 ' }
  expect(prochainEssai('linkedin', { ...e, rienEnLigne: true }, 1, prevu, t('17:00:10'))).not.toBeNull()
  expect(prochainEssai('linkedin', e, 1, prevu, t('17:00:10'))).toBeNull()
  expect(prochainEssai('linkedin', { message: 'LinkedIn POST /documents : 403 ', rienEnLigne: true }, 1, prevu, t('17:00:10'))).toBeNull()
})

describe('suite donnée à chaque cible', () => {
  const now = t('17:05:00')
  it('cas du 01/01 : le post attend son nouvel essai, la story attend le post, puis part', () => {
    expect(suiteCible({ status: 'pending', repriseApres: '2027-01-01T17:04:10Z' }, null, false, now)).toBe('publier')
    expect(suiteCible({ status: 'pending' }, 'pending', false, now)).toBe('attendre')
    expect(suiteCible({ status: 'pending' }, 'published', false, now)).toBe('publier')
  })
  it('un échec définitif ne repart jamais tout seul', () => {
    expect(suiteCible({ status: 'failed' }, null, false, now)).toBe('echec')
    expect(suiteCible({ status: 'pending' }, 'failed', false, now)).toBe('retenue')
  })
  it('bouton Réessayer : le post repart, la story attend son résultat, le publié ne bouge pas', () => {
    expect(suiteCible({ status: 'failed' }, null, true, now)).toBe('publier')
    expect(suiteCible({ status: 'failed' }, 'failed', true, now)).toBe('attendre')
    expect(suiteCible({ status: 'failed' }, 'published', true, now)).toBe('publier')
    expect(suiteCible({ status: 'published' }, 'published', true, now)).toBe('passer')
  })
  it('pas avant l’heure du nouvel essai', () => {
    expect(suiteCible({ status: 'pending', repriseApres: '2027-01-01T17:14:00Z' }, null, false, now)).toBe('attendre')
  })
})

it('retrouve un média déjà en ligne par sa légende', () => {
  const m = [{ id: '1', caption: 'Autre', timestamp: '2027-01-01T17:00:03+0000' }, { id: '2', caption: 'Dégâts\n\nAprès ', timestamp: '2027-01-01T17:00:03+0000' }]
  expect(dejaEnLigne(m, 'Dégâts Après', t('16:00:00'))).toBe('2')
  expect(dejaEnLigne(m, 'Dégâts Après', t('18:00:00'))).toBeNull()
  expect(dejaEnLigne(m, '', 0)).toBeNull()
})
