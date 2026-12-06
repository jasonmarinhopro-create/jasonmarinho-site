import { describe, it, expect } from 'vitest'
import { abonnementsEnTrop } from './doublons'

describe('abonnements en trop', () => {
  it('un seul abonnement : rien', () => expect(abonnementsEnTrop([{ id: 'a', created: 1, status: 'active' }])).toEqual([]))
  it('deux vivants : le plus récent est en trop', () => expect(abonnementsEnTrop([{ id: 'b', created: 2, status: 'active' }, { id: 'a', created: 1, status: 'active' }])).toEqual(['b']))
  it('un ancien annulé ne compte pas', () => expect(abonnementsEnTrop([{ id: 'a', created: 1, status: 'canceled' }, { id: 'b', created: 2, status: 'active' }])).toEqual([]))
  it('incomplet ignoré, doublons d’identifiant fusionnés', () => expect(abonnementsEnTrop([{ id: 'a', created: 1, status: 'active' }, { id: 'a', created: 1, status: 'active' }, { id: 'c', created: 3, status: 'incomplete' }])).toEqual([]))
  it('même date : ordre stable par identifiant', () => expect(abonnementsEnTrop([{ id: 'b', created: 1, status: 'active' }, { id: 'a', created: 1, status: 'trialing' }])).toEqual(['b']))
})
